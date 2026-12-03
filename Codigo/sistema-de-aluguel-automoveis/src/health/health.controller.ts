import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'src/prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  // Usado pelo pipeline para confirmar que o deploy subiu e qual commit está
  // rodando em produção. Responde 503 se o banco de dados estiver inacessível.
  @Get()
  async check() {
    let database = 'up';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      database = 'down';
    }

    const body = {
      status: database === 'up' ? 'ok' : 'error',
      database,
      commit: this.config.get<string>('COMMIT_SHA') ?? 'local',
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };

    if (database !== 'up') {
      throw new ServiceUnavailableException(body);
    }
    return body;
  }
}
