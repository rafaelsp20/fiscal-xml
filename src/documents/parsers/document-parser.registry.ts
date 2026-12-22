import { BadRequestException, Injectable } from '@nestjs/common';
import { DocumentKind } from '../document-kind.enum';
import { CteParserService } from './cte-parser.service';
import { ParsedDocument } from './document-parser.interface';
import { NfeParserService } from './nfe-parser.service';

@Injectable()
export class DocumentParserRegistry {
  constructor(
    private readonly cteParser: CteParserService,
    private readonly nfeParser: NfeParserService,
  ) {}

  parse(kind: DocumentKind, xml: string): ParsedDocument {
    switch (kind) {
      case DocumentKind.CTE:
        return this.cteParser.parse(xml);
      case DocumentKind.DANFE:
        return this.nfeParser.parse(xml);
      case DocumentKind.NFSE:
        throw new BadRequestException(
          `O leitor de ${kind} ainda não foi implementado.`,
        );
      default:
        throw new BadRequestException('Tipo de documento não suportado.');
    }
  }
}
