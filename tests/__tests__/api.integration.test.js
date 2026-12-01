const request = require('supertest');
const createApp = require('../../src/app');
const PrismaDatabase = require('../../src/infrastructure/database/PrismaDatabase');

describe('API - fluxo de integração (SQLite)', () => {
  const prisma = PrismaDatabase.getInstance();
  let app;

  beforeEach(async () => {
    // Limpa as tabelas antes de cada teste (itens primeiro, por causa da relação)
    await prisma.itemPedido.deleteMany();
    await prisma.pedido.deleteMany();
    await prisma.produto.deleteMany();
    app = createApp();
  });

  afterAll(async () => {
    await PrismaDatabase.desconectar();
  });

  async function criarProduto(dados) {
    const resposta = await request(app).post('/produtos').send(dados);
    return resposta.body;
  }

  it('cria produto, cria pedido e avança o status', async () => {
    const respostaProduto = await request(app).post('/produtos').send({
      nome: 'X-Burger',
      categoria: 'LANCHE',
      preco: 25,
      tempoPreparoMinutos: 12,
    });
    expect(respostaProduto.status).toBe(201);

    const respostaPedido = await request(app)
      .post('/pedidos')
      .send({ clienteNome: 'Carlos', itens: [{ produtoId: respostaProduto.body.id, quantidade: 3 }] });
    expect(respostaPedido.status).toBe(201);
    expect(respostaPedido.body.valorTotal).toBe(75);
    expect(respostaPedido.body.desconto).toBe(7.5); // 75 >= 50, então 10%

    const respostaStatus = await request(app)
      .patch(`/pedidos/${respostaPedido.body.id}/status`)
      .send({ status: 'EM_PREPARO' });
    expect(respostaStatus.status).toBe(200);
    expect(respostaStatus.body.status).toBe('EM_PREPARO');
  });

  it('mantém o status salvo no banco ao buscar o pedido de novo', async () => {
    const produto = await criarProduto({ nome: 'Suco', categoria: 'BEBIDA', preco: 8, tempoPreparoMinutos: 3 });
    const pedido = await request(app)
      .post('/pedidos')
      .send({ clienteNome: 'Ana', itens: [{ produtoId: produto.id, quantidade: 1 }] });

    await request(app).patch(`/pedidos/${pedido.body.id}/status`).send({ status: 'EM_PREPARO' });

    const buscado = await request(app).get(`/pedidos/${pedido.body.id}`);
    expect(buscado.status).toBe(200);
    expect(buscado.body.status).toBe('EM_PREPARO');
    expect(buscado.body.itens).toHaveLength(1);
  });

  it('retorna 400 ao tentar pular etapa de status', async () => {
    const produto = await criarProduto({ nome: 'Suco', categoria: 'BEBIDA', preco: 8, tempoPreparoMinutos: 3 });
    const pedido = await request(app)
      .post('/pedidos')
      .send({ clienteNome: 'Ana', itens: [{ produtoId: produto.id, quantidade: 1 }] });

    const resposta = await request(app)
      .patch(`/pedidos/${pedido.body.id}/status`)
      .send({ status: 'ENTREGUE' });
    expect(resposta.status).toBe(400);
  });

  it('retorna 404 ao buscar produto inexistente', async () => {
    const resposta = await request(app).get('/produtos/999');
    expect(resposta.status).toBe(404);
  });

  it('retorna 400 ao criar produto com dados inválidos', async () => {
    const resposta = await request(app).post('/produtos').send({ nome: '' });
    expect(resposta.status).toBe(400);
  });
});