import { BadRequestException } from '@nestjs/common';
import { CteParserService } from './cte-parser.service';

describe('CteParserService', () => {
  const parser = new CteParserService();

  it('lê os dados principais de um CTe', () => {
    const xml = `
      <cteProc>
        <CTe>
          <infCte Id="CTe35260123456789012345678901234567890123456789">
            <ide>
              <nCT>123</nCT>
              <serie>1</serie>
              <dhEmi>2026-12-21T10:00:00-03:00</dhEmi>
            </ide>
            <emit>
              <CNPJ>12345678000190</CNPJ>
              <xNome>Empresa Emitente</xNome>
            </emit>
            <dest>
              <CNPJ>98765432000110</CNPJ>
              <xNome>Empresa Destinatária</xNome>
            </dest>
            <vPrest>
              <vTPrest>150.75</vTPrest>
            </vPrest>
          </infCte>
        </CTe>
      </cteProc>
    `;

    const parsed = parser.parse(xml);

    expect(parsed.key).toBe('35260123456789012345678901234567890123456789');
    expect(parsed.number).toBe('123');
    expect(parsed.series).toBe('1');
    expect(parsed.issuerDocument).toBe('12345678000190');
    expect(parsed.recipientName).toBe('Empresa Destinatária');
    expect(parsed.totalValue).toBe(150.75);
  });

  it('rejeita XML que não contém CTe', () => {
    expect(() => parser.parse('<nota><valor>10</valor></nota>')).toThrow(
      BadRequestException,
    );
  });
});
