import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DocumentKind } from '../documents/document-kind.enum';
import { DocumentsService } from '../documents/documents.service';

interface StoredTokens {
  access_token: string;
  refresh_token?: string;
  expires_at: number;
}

interface GoogleTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
}

interface DriveFileList {
  files?: DriveFile[];
  nextPageToken?: string;
}

interface UnsupportedFile {
  name: string;
  reason: string;
}

export interface GoogleDriveStatus {
  configured: boolean;
  authenticated: boolean;
  folderId: string;
}

export interface GoogleDriveProcessSummary {
  imported: number;
  duplicates: number;
  unsupported: UnsupportedFile[];
  filesScanned: number;
}

function isStoredTokens(value: unknown): value is StoredTokens {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return (
    typeof record.access_token === 'string' &&
    typeof record.expires_at === 'number'
  );
}

function isGoogleTokenResponse(
  value: unknown,
): value is GoogleTokenResponse {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return (
    typeof record.access_token === 'string' &&
    typeof record.expires_in === 'number'
  );
}

@Injectable()
export class GoogleDriveService {
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly redirectUri: string;
  private readonly folderId: string;
  private readonly tokenFile: string;

  constructor(
    private readonly config: ConfigService,
    private readonly documentsService: DocumentsService,
  ) {
    this.clientId = config.get<string>('GOOGLE_CLIENT_ID', '');
    this.clientSecret =
      config.get<string>('GOOGLE_CLIENT_SECRET', '');
    this.redirectUri =
      config.get<string>(
        'GOOGLE_REDIRECT_URI',
        'http://localhost:3000/api/google-drive/oauth2callback',
      );
    this.folderId =
      config.get<string>('GOOGLE_DRIVE_FOLDER_ID', '');
    this.tokenFile = resolve(
      config.get<string>(
        'GOOGLE_TOKENS_FILE',
        'google-drive-token.json',
      ),
    );
  }

  getAuthorizationUrl(): string {
    this.requireOAuthConfiguration();

    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.searchParams.set('client_id', this.clientId);
    url.searchParams.set('redirect_uri', this.redirectUri);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set(
      'scope',
      'https://www.googleapis.com/auth/drive.readonly',
    );
    url.searchParams.set('access_type', 'offline');
    url.searchParams.set('prompt', 'consent');
    return url.toString();
  }

  async handleCallback(code: string): Promise<void> {
    this.requireOAuthConfiguration();

    const body = new URLSearchParams({
      code,
      client_id: this.clientId,
      client_secret: this.clientSecret,
      redirect_uri: this.redirectUri,
      grant_type: 'authorization_code',
    });

    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });

    if (!response.ok) {
      throw await this.googleError(response);
    }

    const value: unknown = await response.json();
    if (!isGoogleTokenResponse(value)) {
      throw new BadRequestException(
        'A resposta OAuth do Google não contém um token válido.',
      );
    }

    this.writeTokens({
      access_token: value.access_token,
      refresh_token: value.refresh_token,
      expires_at: Date.now() + value.expires_in * 1000,
    });
  }

  getStatus(): GoogleDriveStatus {
    return {
      configured:
        Boolean(this.clientId) &&
        Boolean(this.clientSecret) &&
        Boolean(this.redirectUri),
      authenticated: this.readTokens() !== undefined,
      folderId: this.folderId,
    };
  }

  async processFolder(): Promise<GoogleDriveProcessSummary> {
    if (!this.folderId) {
      throw new BadRequestException(
        'Configure GOOGLE_DRIVE_FOLDER_ID no arquivo .env.',
      );
    }

    const accessToken = await this.ensureAccessToken();
    const files = await this.listAllFiles(this.folderId, accessToken);
    const summary: GoogleDriveProcessSummary = {
      imported: 0,
      duplicates: 0,
      unsupported: [],
      filesScanned: files.length,
    };

    for (const file of files) {
      try {
        const buffer = await this.downloadFile(file.id, accessToken);
        const kind = this.detectKind(file, buffer);

        if (!kind) {
          summary.unsupported.push({
            name: file.name,
            reason:
              'Arquivo não é XML de CTe/NF-e ou ainda não possui parser.',
          });
          continue;
        }

        const xml = buffer.toString('utf8');
        const result = await this.documentsService.importWithStatus(
          kind,
          xml,
        );
        if (result.created) {
          summary.imported += 1;
        } else {
          summary.duplicates += 1;
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Erro desconhecido.';
        summary.unsupported.push({
          name: file.name,
          reason: message,
        });
      }
    }

    return summary;
  }

  private requireOAuthConfiguration(): void {
    if (!this.clientId || !this.clientSecret || !this.redirectUri) {
      throw new BadRequestException(
        'Configure GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET e GOOGLE_REDIRECT_URI no arquivo .env.',
      );
    }
  }

  private readTokens(): StoredTokens | undefined {
    if (!existsSync(this.tokenFile)) {
      return undefined;
    }

    const value: unknown = JSON.parse(
      readFileSync(this.tokenFile, 'utf8'),
    );
    if (!isStoredTokens(value)) {
      throw new BadRequestException(
        'O arquivo de autenticação do Google Drive é inválido.',
      );
    }

    return value;
  }

  private writeTokens(tokens: StoredTokens): void {
    mkdirSync(dirname(this.tokenFile), { recursive: true });
    writeFileSync(this.tokenFile, JSON.stringify(tokens, null, 2), 'utf8');
  }

  private async ensureAccessToken(): Promise<string> {
    const tokens = this.readTokens();
    if (!tokens) {
      throw new BadRequestException(
        'Autorize a conta Gmail antes de processar o Google Drive.',
      );
    }

    if (tokens.expires_at > Date.now() + 60_000) {
      return tokens.access_token;
    }

    if (!tokens.refresh_token) {
      throw new BadRequestException(
        'A autorização expirou. Autorize a conta Gmail novamente.',
      );
    }

    this.requireOAuthConfiguration();
    const body = new URLSearchParams({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      refresh_token: tokens.refresh_token,
      grant_type: 'refresh_token',
    });

    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });

    if (!response.ok) {
      throw await this.googleError(response);
    }

    const value: unknown = await response.json();
    if (!isGoogleTokenResponse(value)) {
      throw new BadRequestException(
        'A resposta de atualização do Google não contém um token válido.',
      );
    }

    const refreshed: StoredTokens = {
      access_token: value.access_token,
      refresh_token: value.refresh_token ?? tokens.refresh_token,
      expires_at: Date.now() + value.expires_in * 1000,
    };
    this.writeTokens(refreshed);
    return refreshed.access_token;
  }

  private async listAllFiles(
    folderId: string,
    accessToken: string,
  ): Promise<DriveFile[]> {
    const folders = [folderId];
    const files: DriveFile[] = [];

    while (folders.length > 0) {
      const currentFolder = folders.shift();
      if (!currentFolder) {
        break;
      }

      const entries = await this.listFolder(currentFolder, accessToken);
      for (const entry of entries) {
        if (entry.mimeType === 'application/vnd.google-apps.folder') {
          folders.push(entry.id);
        } else {
          files.push(entry);
        }
      }
    }

    return files;
  }

  private async listFolder(
    folderId: string,
    accessToken: string,
  ): Promise<DriveFile[]> {
    const files: DriveFile[] = [];
    let pageToken: string | undefined;

    do {
      const params = new URLSearchParams({
        q: `'${folderId}' in parents and trashed=false`,
        fields: 'nextPageToken,files(id,name,mimeType)',
        pageSize: '1000',
        supportsAllDrives: 'true',
        includeItemsFromAllDrives: 'true',
      });
      if (pageToken) {
        params.set('pageToken', pageToken);
      }

      const response = await fetch(
        `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
      );

      if (!response.ok) {
        throw await this.googleError(response);
      }

      const value: unknown = await response.json();
      const data = value as DriveFileList;
      files.push(...(data.files ?? []));
      pageToken = data.nextPageToken;
    } while (pageToken);

    return files;
  }

  private async downloadFile(
    fileId: string,
    accessToken: string,
  ): Promise<Buffer> {
    const params = new URLSearchParams({
      alt: 'media',
      supportsAllDrives: 'true',
    });
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    if (!response.ok) {
      throw await this.googleError(response);
    }

    return Buffer.from(await response.arrayBuffer());
  }

  private detectKind(file: DriveFile, buffer: Buffer): DocumentKind | undefined {
    const name = file.name.toLowerCase();
    const isXml =
      file.mimeType === 'application/xml' ||
      file.mimeType === 'text/xml' ||
      name.endsWith('.xml');

    if (!isXml) {
      return undefined;
    }

    const xml = buffer.toString('utf8');
    if (xml.includes('<CTe') || xml.includes('<cteProc')) {
      return DocumentKind.CTE;
    }
    if (xml.includes('<NFe') || xml.includes('<nfeProc')) {
      return DocumentKind.DANFE;
    }

    return undefined;
  }

  private async googleError(response: Response): Promise<BadRequestException> {
    const detail = await response.text();
    return new BadRequestException(
      `Google API retornou ${response.status}: ${detail}`,
    );
  }
}
