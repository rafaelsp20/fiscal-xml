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
export class NfeParserService implements DocumentParser {
  readonly kind = DocumentKind.DANFE;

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

    const nfeProc = readRecord(parsed, 'nfeProc');
    const nfe =
      readRecord(nfeProc, 'NFe') ?? readRecord(parsed, 'NFe');
    const infNFe = readRecord(nfe, 'infNFe');

    if (!infNFe) {
      throw new BadRequestException(
        'O XML informado não contém uma NF-e.',
      );
    }

    const rawKey =
      readString(infNFe, '@_Id') ?? readString(infNFe, 'Id');
    const key = rawKey?.replace(/^NFe/i, '') ?? '';
    if (!/^\d{44}$/.test(key)) {
      throw new BadRequestException(
        'A chave de acesso da NF-e deve conter 44 dígitos.',
      );
    }

    const ide = readRecord(infNFe, 'ide');
    const emit = readRecord(infNFe, 'emit');
    const dest = readRecord(infNFe, 'dest');
    const total = readRecord(infNFe, 'total');
    const icmsTot = readRecord(total, 'ICMSTot');

    return {
      kind: this.kind,
      key,
      number: readString(ide, 'nNF'),
      series: readString(ide, 'serie'),
      issueDate: readDate(ide, 'dhEmi'),
      issuerDocument:
        readString(emit, 'CNPJ') ?? readString(emit, 'CPF'),
      issuerName: readString(emit, 'xNome'),
      recipientDocument:
        readString(dest, 'CNPJ') ?? readString(dest, 'CPF'),
      recipientName: readString(dest, 'xNome'),
      totalValue: readNumber(icmsTot, 'vNF'),
      parsedData: infNFe,
    };
  }
}
