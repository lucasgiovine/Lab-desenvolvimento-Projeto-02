import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { PrismaService } from 'src/prisma/prisma.service';
import { criarApp, fecharApp, limparBanco } from './utils';

describe('/automovel (integração)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let idCadastrado: number;

  const automovel = {
    matricula: 'MAT-001',
    marca: 'Fiat',
    modelo: 'Uno',
    ano: 2020,
    placa: 'ABC1D23',
  };

  beforeAll(async () => {
    ({ app, prisma } = await criarApp());
    await limparBanco(prisma);
  });

  afterAll(async () => {
    await fecharApp(app, prisma);
  });

  it('POST /automovel/cadastrarAutomovel cadastra um automóvel', async () => {
    const res = await request(app.getHttpServer())
      .post('/automovel/cadastrarAutomovel')
      .send(automovel)
      .expect(201);

    expect(res.body).toMatchObject(automovel);
    idCadastrado = res.body.id;
  });

  it('recusa placa repetida (403)', async () => {
    await request(app.getHttpServer())
      .post('/automovel/cadastrarAutomovel')
      .send({ ...automovel, matricula: 'MAT-002' })
      .expect(403);
  });

  it('valida o corpo da requisição: ano precisa ser número (400)', async () => {
    await request(app.getHttpServer())
      .post('/automovel/cadastrarAutomovel')
      .send({ ...automovel, placa: 'XYZ9W87', ano: 'dois mil' })
      .expect(400);
  });

  it('GET /automovel/buscarAutomoveisSemAlugueis lista os automóveis', async () => {
    const res = await request(app.getHttpServer())
      .get('/automovel/buscarAutomoveisSemAlugueis')
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.some((a) => a.placa === automovel.placa)).toBe(true);
  });

  it('GET /automovel/buscarAutomovelSemAluguel/:id busca pelo id', async () => {
    const res = await request(app.getHttpServer())
      .get(`/automovel/buscarAutomovelSemAluguel/${idCadastrado}`)
      .expect(200);

    expect(res.body.placa).toBe(automovel.placa);
  });

  it('GET com id que não é número responde 400', async () => {
    await request(app.getHttpServer())
      .get('/automovel/buscarAutomovelSemAluguel/abc')
      .expect(400);
  });

  it('PUT /automovel/editarAutomovel/:id altera o modelo', async () => {
    const res = await request(app.getHttpServer())
      .put(`/automovel/editarAutomovel/${idCadastrado}`)
      .send({ ...automovel, modelo: 'Mobi' })
      .expect(200);

    expect(res.body.modelo).toBe('Mobi');
  });

  it('DELETE /automovel/excluirAutomovel/:id remove o automóvel', async () => {
    await request(app.getHttpServer())
      .delete(`/automovel/excluirAutomovel/${idCadastrado}`)
      .expect(200);

    const res = await request(app.getHttpServer())
      .get('/automovel/buscarAutomoveisSemAlugueis')
      .expect(200);
    expect(res.body).toHaveLength(0);
  });

  it('DELETE de um automóvel inexistente responde 404', async () => {
    await request(app.getHttpServer())
      .delete('/automovel/excluirAutomovel/999999')
      .expect(404);
  });
});
