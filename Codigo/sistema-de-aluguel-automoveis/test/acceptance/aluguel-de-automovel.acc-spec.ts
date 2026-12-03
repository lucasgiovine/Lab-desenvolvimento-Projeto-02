// Testes de aceitação: tratam a API como caixa-preta e falam com ela apenas por
// HTTP, como um cliente real faria. Rodam contra o build já empacotado e em
// execução (no pipeline, depois da etapa de commit).
//
//   ACCEPTANCE_BASE_URL=http://localhost:3001 npm run test:acceptance

const BASE_URL = process.env.ACCEPTANCE_BASE_URL ?? 'http://localhost:3001';

// Sufixo único para que o teste possa rodar várias vezes no mesmo banco.
const sufixo = Date.now().toString().slice(-7);

async function chamarApi(metodo: string, caminho: string, corpo?: unknown) {
  const resposta = await fetch(`${BASE_URL}${caminho}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await resposta.text();
  return { status: resposta.status, corpo: texto ? JSON.parse(texto) : null };
}

describe('Aceitação (funcional): um atendente aluga um automóvel para um cliente', () => {
  const atendente = {
    email: `atendente${sufixo}@locadora.com`,
    senha: 'senha-forte',
    categoria: 'atendente',
  };
  let automovelId: number;
  let contratanteId: number;
  let aluguelId: number;

  it('1. o atendente cria sua conta', async () => {
    const { status } = await chamarApi('POST', '/auth/register', atendente);
    expect(status).toBe(201);
  });

  it('2. o atendente faz login e recebe um token de acesso', async () => {
    const { status, corpo } = await chamarApi('POST', '/auth/login', atendente);
    expect(status).toBe(201);
    expect(corpo.access_token).toEqual(expect.any(String));
  });

  it('3. o atendente cadastra um automóvel da frota', async () => {
    const { status, corpo } = await chamarApi(
      'POST',
      '/automovel/cadastrarAutomovel',
      {
        matricula: `MAT-${sufixo}`,
        marca: 'Toyota',
        modelo: 'Corolla',
        ano: 2024,
        placa: `P${sufixo}`,
      },
    );
    expect(status).toBe(201);
    automovelId = corpo.id;
  });

  it('4. o atendente cadastra o cliente (contratante)', async () => {
    const { status, corpo } = await chamarApi(
      'POST',
      '/contratante/cadastrarContratante',
      {
        nome: 'Ana Pereira',
        rg: `RG-${sufixo}`,
        cpf: `CPF-${sufixo}`,
        profissao: 'Arquiteta',
        entidadeEmpregadora: 'Escritório Z',
      },
    );
    expect(status).toBe(201);
    contratanteId = corpo.id;
  });

  it('5. o atendente registra o aluguel do automóvel para o cliente', async () => {
    const { status, corpo } = await chamarApi(
      'POST',
      '/aluguel/cadastrarAluguel',
      {
        numeroRegistro: `REG-${sufixo}`,
        dataInicio: '2026-12-10',
        dataFim: '2026-12-17',
        automovelId,
        contratanteId,
      },
    );
    expect(status).toBe(201);
    aluguelId = corpo.id;
  });

  it('6. ao consultar o aluguel, o automóvel e o cliente corretos aparecem vinculados', async () => {
    const { status, corpo } = await chamarApi(
      'GET',
      `/aluguel/buscarAluguel/${aluguelId}`,
    );
    expect(status).toBe(200);
    expect(corpo.automovel.placa).toBe(`P${sufixo}`);
    expect(corpo.contratante.name).toBe('Ana Pereira');
  });

  it('7. o aluguel aparece no histórico do cliente', async () => {
    const { corpo } = await chamarApi(
      'GET',
      `/contratante/buscarContratanteESeusAlugueis/${contratanteId}`,
    );
    expect(corpo.alugueis.some((a) => a.id === aluguelId)).toBe(true);
  });
});

describe('Aceitação (não funcional): disponibilidade e desempenho', () => {
  it('a API está no ar e conectada ao banco', async () => {
    const { status, corpo } = await chamarApi('GET', '/health');
    expect(status).toBe(200);
    expect(corpo.database).toBe('up');
  });

  it('a listagem de automóveis responde em menos de 1 segundo', async () => {
    const inicio = performance.now();
    const { status } = await chamarApi(
      'GET',
      '/automovel/buscarAutomoveisSemAlugueis',
    );
    const duracaoMs = performance.now() - inicio;

    expect(status).toBe(200);
    expect(duracaoMs).toBeLessThan(1000);
  });
});
