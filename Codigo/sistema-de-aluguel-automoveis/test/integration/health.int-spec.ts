import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { PrismaService } from 'src/prisma/prisma.service';
import { criarApp, fecharApp } from './utils';

describe('GET /health (integração)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    ({ app, prisma } = await criarApp());
  });

  afterAll(async () => {
    await fecharApp(app, prisma);
  });

  it('responde 200 com o banco de dados conectado', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);

    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('up');
    expect(typeof res.body.commit === 'string').toBe(true);
  });
});
