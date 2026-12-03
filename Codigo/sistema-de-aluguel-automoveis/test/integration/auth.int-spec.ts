import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { PrismaService } from 'src/prisma/prisma.service';
import { criarApp, fecharApp, limparBanco } from './utils';

describe('/auth (integração)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const usuario = {
    email: 'atendente@locadora.com',
    senha: 'senha-forte',
    categoria: 'atendente',
  };

  beforeAll(async () => {
    ({ app, prisma } = await criarApp());
    await limparBanco(prisma);
  });

  afterAll(async () => {
    await fecharApp(app, prisma);
  });

  it('POST /auth/register cadastra um usuário', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send(usuario)
      .expect(201);

    expect(res.body.id).toBeDefined();
    expect(res.body.email).toBe(usuario.email);
  });

  it('POST /auth/register recusa email já cadastrado (403)', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send(usuario)
      .expect(403);
  });

  it('POST /auth/register valida o formato do email (400)', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ ...usuario, email: 'isso-nao-e-um-email' })
      .expect(400);
  });

  it('POST /auth/login devolve um token JWT', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send(usuario)
      .expect(201);

    expect(res.body.access_token).toEqual(expect.any(String));
  });

  it('POST /auth/login recusa senha errada (403)', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ ...usuario, senha: 'senha-errada' })
      .expect(403);
  });
});
