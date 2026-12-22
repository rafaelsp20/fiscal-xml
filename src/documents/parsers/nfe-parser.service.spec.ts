import { BadRequestException } from '@nestjs/common';
import { NfeParserService } from './nfe-parser.service';

describe('NfeParserService', () => {
  const parser = new NfeParserService();

  it('lê os dados principais de uma NF-e', () => {
    const xml = `
      <nfeProc>
        <NFe>
          <infNFe Id="NFe35260123456789012345678901234567890123456789">
            <ide>
              <nNF>456</nNF>
              <serie>2</serie>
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
            <total>
              <ICMSTot>
                <vNF>250.90</vNF>
              </ICMSTot>
            </total>
          </infNFe>
        </NFe>
      </nfeProc>
    `;

    const parsed = parser.parse(xml);

    expect(parsed.key).toBe('35260123456789012345678901234567890123456789');
    expect(parsed.number).toBe('456');
    expect(parsed.series).toBe('2');
    expect(parsed.issuerDocument).toBe('12345678000190');
    expect(parsed.recipientName).toBe('Empresa Destinatária');
    expect(parsed.totalValue).toBe(250.9);
  });

  it('rejeita XML que não contém NF-e', () => {
    expect(() => parser.parse('<nota><valor>10</valor></nota>')).toThrow(
      BadRequestException,
    );
  });
});
