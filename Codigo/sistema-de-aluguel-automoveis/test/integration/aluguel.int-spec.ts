import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { PrismaService } from 'src/prisma/prisma.service';
import { criarApp, fecharApp, limparBanco } from './utils';

describe('/aluguel (integração)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let automovelId: number;
  let contratanteId: number;
  let aluguelId: number;

  beforeAll(async () => {
    ({ app, prisma } = await criarApp());
    await limparBanco(prisma);

    const automovel = await prisma.automovel.create({
      data: {
        matricula: 'MAT-100',
        marca: 'VW',
        modelo: 'Gol',
        ano: 2022,
        placa: 'GOL2A22',
      },
    });
    const contratante = await prisma.contratante.create({
      data: {
        name: 'João Lima',
        rg: 'MG-1',
        cpf: '111.111.111-11',
        profissao: 'Professor',
        entidadeEmpregadora: 'Escola Y',
      },
    });
    automovelId = automovel.id;
    contratanteId = contratante.id;
  });

  afterAll(async () => {
    await fecharApp(app, prisma);
  });

  it('POST /aluguel/cadastrarAluguel registra um aluguel', async () => {
    const res = await request(app.getHttpServer())
      .post('/aluguel/cadastrarAluguel')
      .send({
        numeroRegistro: 'REG-2026-001',
        dataInicio: '2026-12-10',
        dataFim: '2026-12-20',
        automovelId,
        contratanteId,
      })
      .expect(201);

    expect(res.body.numeroRegistro).toBe('REG-2026-001');
    aluguelId = res.body.id;
  });

  it('GET /aluguel/buscarAlugueis traz automóvel e contratante de cada aluguel', async () => {
    const res = await request(app.getHttpServer())
      .get('/aluguel/buscarAlugueis')
      .expect(200);

    expect(res.body).toHaveLength(1);
    expect(res.body[0].automovel.placa).toBe('GOL2A22');
    expect(res.body[0].contratante.name).toBe('João Lima');
  });

  it('GET /aluguel/buscarAluguel/:id busca pelo id', async () => {
    const res = await request(app.getHttpServer())
      .get(`/aluguel/buscarAluguel/${aluguelId}`)
      .expect(200);

    expect(res.body.numeroRegistro).toBe('REG-2026-001');
  });

  it('o aluguel aparece no histórico do automóvel', async () => {
    const res = await request(app.getHttpServer())
      .get(`/automovel/buscarAutomovelComAluguel/${automovelId}`)
      .expect(200);

    expect(res.body.alugueis).toHaveLength(1);
  });

  it('DELETE /aluguel/excluirAluguel/:id remove o aluguel', async () => {
    await request(app.getHttpServer())
      .delete(`/aluguel/excluirAluguel/${aluguelId}`)
      .expect(200);

    const res = await request(app.getHttpServer())
      .get('/aluguel/buscarAlugueis')
      .expect(200);
    expect(res.body).toHaveLength(0);
  });
});
