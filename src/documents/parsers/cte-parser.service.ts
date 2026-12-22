import { BadRequestException, Injectable } from '@nestjs/common';
import { XMLParser } from 'fast-xml-parser';
import { DocumentKind } from '../document-kind.enum';
import {
  DocumentParser,
  ParsedDocument,
} from './document-parser.interface';
import {
  isRecord,
  readDate,
  readNumber,
  readRecord,
  readString,
} from './xml-helpers';

@Injectable()
export class CteParserService implements DocumentParser {
  readonly kind = DocumentKind.CTE;

  private readonly xmlParser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    removeNSPrefix: true,
    parseTagValue: true,
    parseAttributeValue: false,
    trimValues: true,
  });

  parse(xml: string): ParsedDocument {
    if (!xml.trim()) {
      throw new BadRequestException('O arquivo XML está vazio.');
    }

    let parsed: unknown;
    try {
      parsed = this.xmlParser.parse(xml);
    } catch {
      throw new BadRequestException('O conteúdo não é um XML válido.');
    }

    if (!isRecord(parsed)) {
      throw new BadRequestException('O XML não contém uma estrutura válida.');
    }

    const cteProc = readRecord(parsed, 'cteProc');
    const cte =
      readRecord(cteProc, 'CTe') ?? readRecord(parsed, 'CTe');
    const infCte = readRecord(cte, 'infCte');

    if (!infCte) {
      throw new BadRequestException(
        'O XML informado não contém um documento CTe.',
      );
    }

    const rawKey =
      readString(infCte, '@_Id') ?? readString(infCte, 'Id');
    const key = rawKey?.replace(/^CTe/i, '') ?? '';
    if (!/^\d{44}$/.test(key)) {
      throw new BadRequestException(
        'A chave de acesso do CTe deve conter 44 dígitos.',
      );
    }

    const ide = readRecord(infCte, 'ide');
    const emit = readRecord(infCte, 'emit');
    const dest = readRecord(infCte, 'dest');
    const vPrest = readRecord(infCte, 'vPrest');

    return {
      kind: this.kind,
      key,
      number: readString(ide, 'nCT'),
      series: readString(ide, 'serie'),
      issueDate: readDate(ide, 'dhEmi'),
      issuerDocument:
        readString(emit, 'CNPJ') ?? readString(emit, 'CPF'),
      issuerName: readString(emit, 'xNome'),
      recipientDocument:
        readString(dest, 'CNPJ') ?? readString(dest, 'CPF'),
      recipientName: readString(dest, 'xNome'),
      totalValue: readNumber(vPrest, 'vTPrest'),
      parsedData: infCte,
    };
  }
}
