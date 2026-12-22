import {
  BadRequestException,
  Controller,
  Get,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import {
  GoogleDriveProcessSummary,
  GoogleDriveService,
  GoogleDriveStatus,
} from './google-drive.service';

@Controller('api/google-drive')
export class GoogleDriveController {
  constructor(private readonly googleDriveService: GoogleDriveService) {}

  @Get('auth-url')
  authUrl(): { url: string } {
    return {
      url: this.googleDriveService.getAuthorizationUrl(),
    };
  }

  @Get('oauth2callback')
  async callback(
    @Query('code') code: string | undefined,
    @Query('error') error: string | undefined,
    @Res() response: Response,
  ): Promise<void> {
    if (error) {
      throw new BadRequestException(
        `A autorização do Google foi negada: ${error}`,
      );
    }
    if (!code) {
      throw new BadRequestException(
        'O callback do Google não recebeu um código de autorização.',
      );
    }

    await this.googleDriveService.handleCallback(code);
    response.redirect('/?drive=authorized');
  }

  @Get('status')
  status(): GoogleDriveStatus {
    return this.googleDriveService.getStatus();
  }

  @Post('process')
  process(): Promise<GoogleDriveProcessSummary> {
    return this.googleDriveService.processFolder();
  }
}
