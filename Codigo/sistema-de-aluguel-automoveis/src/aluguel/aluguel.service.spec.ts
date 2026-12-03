import { PrismaService } from 'src/prisma/prisma.service';
import { AluguelService } from './aluguel.service';

describe('AluguelService (unidade)', () => {
  let prisma: { aluguel: { create: jest.Mock; findMany: jest.Mock } };
  let service: AluguelService;

  beforeEach(() => {
    prisma = { aluguel: { create: jest.fn(), findMany: jest.fn() } };
    service = new AluguelService(prisma as unknown as PrismaService);
  });

  it('converte as datas recebidas em texto para objetos Date', async () => {
    prisma.aluguel.create.mockResolvedValue({ id: 1 });

    await service.createAluguel({
      numeroRegistro: 'REG-001',
      dataInicio: '2026-01-10' as unknown as Date,
      dataFim: '2026-01-20' as unknown as Date,
      automovelId: 1,
      contratanteId: 2,
    });

    const { data } = prisma.aluguel.create.mock.calls[0][0];
    expect(data.dataInicio instanceof Date).toBe(true);
    expect(data.dataFim instanceof Date).toBe(true);
    expect(data.dataInicio.toISOString()).toBe('2026-01-10T00:00:00.000Z');
  });

  it('lista os aluguéis com automóvel e contratante incluídos', async () => {
    prisma.aluguel.findMany.mockResolvedValue([]);

    await service.findAlugueis();

    expect(prisma.aluguel.findMany).toHaveBeenCalledWith({
      include: { automovel: true, contratante: true },
    });
  });
});
