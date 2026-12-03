import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'src/prisma/prisma.service';
import { HealthController } from './health.controller';

describe('HealthController (unidade)', () => {
  const config = {
    get: jest.fn().mockReturnValue('abc1234'),
  } as unknown as ConfigService;

  it('retorna status ok e o commit quando o banco responde', async () => {
    const prisma = {
      $queryRaw: jest.fn().mockResolvedValue([{ 1: 1 }]),
    } as unknown as PrismaService;
    const controller = new HealthController(prisma, config);

    const resultado = await controller.check();

    expect(resultado.status).toBe('ok');
    expect(resultado.database).toBe('up');
    expect(resultado.commit).toBe('abc1234');
  });

  it('responde 503 quando o banco está fora do ar', async () => {
    const prisma = {
      $queryRaw: jest.fn().mockRejectedValue(new Error('conexão recusada')),
    } as unknown as PrismaService;
    const controller = new HealthController(prisma, config);

    await expect(controller.check()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
