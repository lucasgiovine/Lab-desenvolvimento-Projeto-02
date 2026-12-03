import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import { PrismaService } from 'src/prisma/prisma.service';
import { AutomovelService } from './automovel.service';

const erroPrisma = (code: string) =>
  new PrismaClientKnownRequestError('erro simulado', {
    code,
    clientVersion: '6.5.0',
  });

describe('AutomovelService (unidade)', () => {
  const dto = {
    matricula: 'MAT-001',
    marca: 'Fiat',
    modelo: 'Uno',
    ano: 2020,
    placa: 'ABC1D23',
  };

  let prisma: {
    automovel: {
      create: jest.Mock;
      findMany: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };
  let service: AutomovelService;

  beforeEach(() => {
    prisma = {
      automovel: {
        create: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    service = new AutomovelService(prisma as unknown as PrismaService);
  });

  it('cadastra o automóvel com todos os campos do DTO', async () => {
    prisma.automovel.create.mockResolvedValue({ id: 1, ...dto });

    const automovel = await service.createAutomovel(dto);

    expect(prisma.automovel.create).toHaveBeenCalledWith({ data: dto });
    expect(automovel.id).toBe(1);
  });

  it('recusa placa ou matrícula duplicada', async () => {
    prisma.automovel.create.mockRejectedValue(erroPrisma('P2002'));

    await expect(service.createAutomovel(dto)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('lista os automóveis com os aluguéis incluídos', async () => {
    prisma.automovel.findMany.mockResolvedValue([]);

    await service.findAutomoveisComAluguel();

    expect(prisma.automovel.findMany).toHaveBeenCalledWith({
      include: { alugueis: true },
    });
  });

  it('a edição altera apenas marca, modelo e ano', async () => {
    prisma.automovel.update.mockResolvedValue({ id: 1, ...dto });

    await service.updateAutomovel(1, { ...dto, placa: 'OUTRA99' });

    const { data } = prisma.automovel.update.mock.calls[0][0];
    expect(data).toEqual({ marca: 'Fiat', modelo: 'Uno', ano: 2020 });
    expect('placa' in data).toBe(false);
  });

  it('retorna 404 ao editar um automóvel inexistente', async () => {
    prisma.automovel.update.mockRejectedValue(erroPrisma('P2025'));

    await expect(service.updateAutomovel(99, dto)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('retorna 404 ao excluir um automóvel inexistente', async () => {
    prisma.automovel.delete.mockRejectedValue(erroPrisma('P2025'));

    await expect(service.deleteAutomovel(99)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
