import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { DocumentKind } from './document-kind.enum';
import { DocumentsService } from './documents.service';
import { DocumentEntity } from './entities/document.entity';
import { DocumentParserRegistry } from './parsers/document-parser.registry';

describe('DocumentsService.deleteCte', () => {
  const parserRegistry = {} as DocumentParserRegistry;

  it('exclui apenas um documento CTe', async () => {
    const repository = {
      findOne: jest.fn().mockResolvedValue({
        id: '123',
        kind: DocumentKind.CTE,
      }),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    } as unknown as Repository<DocumentEntity>;
    const service = new DocumentsService(repository, parserRegistry);

    await service.deleteCte('123');

    expect(repository.delete).toHaveBeenCalledWith({ id: '123' });
  });

  it('rejeita a exclusão de outro tipo de documento', async () => {
    const repository = {
      findOne: jest.fn().mockResolvedValue({
        id: '123',
        kind: DocumentKind.DANFE,
      }),
      delete: jest.fn(),
    } as unknown as Repository<DocumentEntity>;
    const service = new DocumentsService(repository, parserRegistry);

    await expect(service.deleteCte('123')).rejects.toThrow(
      BadRequestException,
    );
    expect(repository.delete).not.toHaveBeenCalled();
  });

  it('rejeita um documento inexistente', async () => {
    const repository = {
      findOne: jest.fn().mockResolvedValue(undefined),
      delete: jest.fn(),
    } as unknown as Repository<DocumentEntity>;
    const service = new DocumentsService(repository, parserRegistry);

    await expect(service.deleteCte('123')).rejects.toThrow(
      NotFoundException,
    );
  });
});
