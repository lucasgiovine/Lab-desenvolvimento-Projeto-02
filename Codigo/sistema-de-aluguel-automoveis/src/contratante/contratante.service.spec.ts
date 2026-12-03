import { ForbiddenException } from '@nestjs/common';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import { PrismaService } from 'src/prisma/prisma.service';
import { ContratanteService } from './contratante.service';

describe('ContratanteService (unidade)', () => {
  const dto = {
    nome: 'Maria Souza',
    rg: 'MG-12.345.678',
    cpf: '123.456.789-00',
    profissao: 'Engenheira',
    entidadeEmpregadora: 'Empresa X',
  };

  let prisma: { contratante: { create: jest.Mock } };
  let service: ContratanteService;

  beforeEach(() => {
    prisma = { contratante: { create: jest.fn() } };
    service = new ContratanteService(prisma as unknown as PrismaService);
  });

  it('converte o campo "nome" do DTO para a coluna "name" do banco', async () => {
    prisma.contratante.create.mockResolvedValue({ id: 1 });

    await service.createContratante(dto);

    const { data } = prisma.contratante.create.mock.calls[0][0];
    expect(data.name).toBe('Maria Souza');
    expect('nome' in data).toBe(false);
  });

  it('recusa contratante com RG ou CPF já cadastrado', async () => {
    prisma.contratante.create.mockRejectedValue(
      new PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '6.5.0',
      }),
    );

    await expect(service.createContratante(dto)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
