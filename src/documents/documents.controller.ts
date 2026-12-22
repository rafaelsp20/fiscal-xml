import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { extname } from 'node:path';
import { DocumentKind } from './document-kind.enum';
import { DocumentsService } from './documents.service';

function parseKind(rawKind: string): DocumentKind {
  const normalized = rawKind.toUpperCase();
  const kind = Object.values(DocumentKind).find(
    (candidate) => candidate === normalized,
  );

  if (!kind) {
    throw new BadRequestException('Tipo de documento não suportado.');
  }

  return kind;
}

@Controller('api/documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('import/:kind')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async import(
    @Param('kind') rawKind: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const kind = parseKind(rawKind);

    if (!file) {
      throw new BadRequestException('Selecione um arquivo XML.');
    }

    if (extname(file.originalname).toLowerCase() !== '.xml') {
      throw new BadRequestException('O arquivo deve ter extensão .xml.');
    }

    const xml = file.buffer.toString('utf8');
    return this.documentsService.import(kind, xml);
  }

  @Get()
  findAll() {
    return this.documentsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.documentsService.findOne(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteCte(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.documentsService.deleteCte(id);
  }
}
