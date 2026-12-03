import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { PrismaService } from 'src/prisma/prisma.service';
import { criarApp, fecharApp, limparBanco } from './utils';

describe('/contratante (integração)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let idCadastrado: number;

  const contratante = {
    nome: 'Maria Souza',
    rg: 'MG-12.345.678',
    cpf: '123.456.789-00',
    profissao: 'Engenheira',
    entidadeEmpregadora: 'Empresa X',
  };

  beforeAll(async () => {
    ({ app, prisma } = await criarApp());
    await limparBanco(prisma);
  });

  afterAll(async () => {
    await fecharApp(app, prisma);
  });

  it('POST /contratante/cadastrarContratante cadastra um contratante', async () => {
    const res = await request(app.getHttpServer())
      .post('/contratante/cadastrarContratante')
      .send(contratante)
      .expect(201);

    expect(res.body.name).toBe(contratante.nome);
    expect(res.body.cpf).toBe(contratante.cpf);
    idCadastrado = res.body.id;
  });

  it('recusa CPF já cadastrado (403)', async () => {
    await request(app.getHttpServer())
      .post('/contratante/cadastrarContratante')
      .send({ ...contratante, rg: 'SP-98.765.432' })
      .expect(403);
  });

  it('exige todos os campos obrigatórios (400)', async () => {
    // profissao undefined some do JSON enviado, simulando o campo ausente
    const semProfissao = { ...contratante, profissao: undefined };

    await request(app.getHttpServer())
      .post('/contratante/cadastrarContratante')
      .send({ ...semProfissao, cpf: '999.999.999-99', rg: 'RJ-1' })
      .expect(400);
  });

  it('GET /contratante/buscarContratantesSemAlugueis lista os contratantes', async () => {
    const res = await request(app.getHttpServer())
      .get('/contratante/buscarContratantesSemAlugueis')
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(1);
  });

  it('GET /contratante/buscarContratanteESeusAlugueis/:id inclui a lista de aluguéis', async () => {
    const res = await request(app.getHttpServer())
      .get(`/contratante/buscarContratanteESeusAlugueis/${idCadastrado}`)
      .expect(200);

    expect(res.body.name).toBe(contratante.nome);
    expect(Array.isArray(res.body.alugueis)).toBe(true);
  });
});
