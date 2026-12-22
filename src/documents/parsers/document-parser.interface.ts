import { DocumentKind } from '../document-kind.enum';

export interface ParsedDocument {
  kind: DocumentKind;
  key: string;
  number?: string;
  series?: string;
  issueDate?: Date;
  issuerDocument?: string;
  issuerName?: string;
  recipientDocument?: string;
  recipientName?: string;
  totalValue?: number;
  parsedData: Record<string, unknown>;
}

export interface DocumentParser {
  readonly kind: DocumentKind;
  parse(xml: string): ParsedDocument;
}
