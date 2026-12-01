const IPedidoRepository = require('../../domain/repositories/IPedidoRepository');
const Pedido = require('../../domain/entities/Pedido');
const ItemPedido = require('../../domain/entities/ItemPedido');
const PrismaDatabase = require('../database/PrismaDatabase');

/**
 * Implementação do Repository (GRASP) de Pedido com Prisma + SQLite.
 * Um pedido ocupa duas tabelas (Pedido e ItemPedido), mas para o domínio
 * ele continua sendo um único objeto com sua lista de itens.
 */
class PrismaPedidoRepository extends IPedidoRepository {
  constructor(prisma = PrismaDatabase.getInstance()) {
    super();
    this.prisma = prisma;
  }

  /** Converte o registro do banco (com itens) em entidade de domínio. */
  _paraEntidade(registro) {
    if (!registro) return null;

    const itens = registro.itens.map(
      (item) =>
        new ItemPedido({
          produtoId: item.produtoId,
          nomeProduto: item.nomeProduto,
          precoUnitario: item.precoUnitario,
          quantidade: item.quantidade,
          tempoPreparoMinutos: item.tempoPreparoMinutos,
        })
    );

    return Pedido.reconstruir({
      id: registro.id,
      clienteNome: registro.clienteNome,
      itens,
      status: registro.status,
      criadoEm: registro.criadoEm.toISOString(),
      valorTotal: registro.valorTotal,
      desconto: registro.desconto,
      valorFinal: registro.valorFinal,
      tempoPreparoEstimado: registro.tempoPreparoEstimado,
    });
  }

  async salvar(pedido) {
    const registro = await this.prisma.pedido.create({
      data: {
        clienteNome: pedido.clienteNome,
        status: pedido.status,
        valorTotal: pedido.valorTotal,
        desconto: pedido.desconto,
        valorFinal: pedido.valorFinal,
        tempoPreparoEstimado: pedido.tempoPreparoEstimado,
        criadoEm: new Date(pedido.criadoEm),
        itens: {
          create: pedido.itens.map((item) => ({
            produtoId: item.produtoId,
            nomeProduto: item.nomeProduto,
            precoUnitario: item.precoUnitario,
            quantidade: item.quantidade,
            tempoPreparoMinutos: item.tempoPreparoMinutos,
            subtotal: item.subtotal,
          })),
        },
      },
      include: { itens: true },
    });
    return this._paraEntidade(registro);
  }

  async buscarPorId(id) {
    const idNumero = Number(id);
    if (!Number.isInteger(idNumero)) return null;

    const registro = await this.prisma.pedido.findUnique({
      where: { id: idNumero },
      include: { itens: true },
    });
    return this._paraEntidade(registro);
  }

  async listarTodos() {
    const registros = await this.prisma.pedido.findMany({
      include: { itens: true },
      orderBy: { id: 'asc' },
    });
    return registros.map((registro) => this._paraEntidade(registro));
  }

  async atualizar(pedido) {
    const registro = await this.prisma.pedido.update({
      where: { id: pedido.id },
      data: { status: pedido.status },
      include: { itens: true },
    });
    return this._paraEntidade(registro);
  }
}

module.exports = PrismaPedidoRepository;