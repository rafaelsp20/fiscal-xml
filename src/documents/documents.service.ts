import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DocumentKind } from './document-kind.enum';
import { DocumentEntity } from './entities/document.entity';
import { DocumentParserRegistry } from './parsers/document-parser.registry';
import { ParsedDocument } from './parsers/document-parser.interface';

const responseColumns: (keyof DocumentEntity)[] = [
  'id',
  'kind',
  'key',
  'number',
  'series',
  'issueDate',
  'issuerDocument',
  'issuerName',
  'recipientDocument',
  'recipientName',
  'totalValue',
  'parsedJson',
  'createdAt',
  'updatedAt',
];

export interface ImportResult {
  document: DocumentEntity;
  created: boolean;
}

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(DocumentEntity)
    private readonly repository: Repository<DocumentEntity>,
    private readonly parserRegistry: DocumentParserRegistry,
  ) {}

  async import(kind: DocumentKind, xml: string): Promise<DocumentEntity> {
    const result = await this.importWithStatus(kind, xml);
    return result.document;
  }

  async importWithStatus(
    kind: DocumentKind,
    xml: string,
  ): Promise<ImportResult> {
    const parsed = this.parserRegistry.parse(kind, xml);
    return this.saveParsed(parsed, xml);
  }

  async importParsed(
    parsed: ParsedDocument,
    sourceText: string,
  ): Promise<ImportResult> {
    return this.saveParsed(parsed, sourceText);
  }

  private async saveParsed(
    parsed: ParsedDocument,
    sourceText: string,
  ): Promise<ImportResult> {
    const existing = await this.repository.findOne({
      where: { kind: parsed.kind, key: parsed.key },
    });

    if (existing) {
      return {
        document: await this.findOne(existing.id),
        created: false,
      };
    }

    const entity = this.repository.create({
      kind: parsed.kind,
      key: parsed.key,
      number: parsed.number,
      series: parsed.series,
      issueDate: parsed.issueDate,
      issuerDocument: parsed.issuerDocument,
      issuerName: parsed.issuerName,
      recipientDocument: parsed.recipientDocument,
      recipientName: parsed.recipientName,
      totalValue: parsed.totalValue?.toFixed(2),
      rawXml: sourceText,
      parsedJson: parsed.parsedData,
    });

    const saved = await this.repository.save(entity);
    return {
      document: await this.findOne(saved.id),
      created: true,
    };
  }

  async findAll(): Promise<DocumentEntity[]> {
    return this.repository.find({
      select: responseColumns,
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<DocumentEntity> {
    const document = await this.repository.findOne({
      where: { id },
      select: responseColumns,
    });

    if (!document) {
      throw new NotFoundException('Documento não encontrado.');
    }

    return document;
  }

  async deleteCte(id: string): Promise<void> {
    const document = await this.repository.findOne({
      where: { id },
      select: ['id', 'kind'],
    });

    if (!document) {
      throw new NotFoundException('Documento não encontrado.');
    }

    if (document.kind !== DocumentKind.CTE) {
      throw new BadRequestException(
        'A exclusão está disponível apenas para documentos CTe.',
      );
    }

    await this.repository.delete({ id });
  }
}
