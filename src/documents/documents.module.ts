import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { DocumentEntity } from './entities/document.entity';
import { CteParserService } from './parsers/cte-parser.service';
import { DocumentParserRegistry } from './parsers/document-parser.registry';
import { NfeParserService } from './parsers/nfe-parser.service';

@Module({
  imports: [TypeOrmModule.forFeature([DocumentEntity])],
  controllers: [DocumentsController],
  providers: [
    CteParserService,
    NfeParserService,
    DocumentParserRegistry,
    DocumentsService,
  ],
  exports: [DocumentsService],
})
export class DocumentsModule {}
