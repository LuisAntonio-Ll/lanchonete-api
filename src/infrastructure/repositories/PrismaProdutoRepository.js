const IProdutoRepository = require('../../domain/repositories/IProdutoRepository');
const Produto = require('../../domain/entities/Produto');
const PrismaDatabase = require('../database/PrismaDatabase');

/**
 * Implementação do Repository (GRASP) usando Prisma + SQLite.
 * Cumpre o mesmo contrato de IProdutoRepository que a versão em memória,
 * por isso use cases e controllers não precisam mudar (Dependency Inversion).
 */
class PrismaProdutoRepository extends IProdutoRepository {
  constructor(prisma = PrismaDatabase.getInstance()) {
    super();
    this.prisma = prisma;
  }

  /** Converte o registro do banco em entidade de domínio. */
  _paraEntidade(registro) {
    return registro ? new Produto(registro) : null;
  }

  _dados(produto) {
    return {
      nome: produto.nome,
      categoria: produto.categoria,
      preco: produto.preco,
      tempoPreparoMinutos: produto.tempoPreparoMinutos,
      ativo: produto.ativo,
    };
  }

  async salvar(produto) {
    const registro = await this.prisma.produto.create({ data: this._dados(produto) });
    return this._paraEntidade(registro);
  }

  async buscarPorId(id) {
    const idNumero = Number(id);
    if (!Number.isInteger(idNumero)) return null;

    const registro = await this.prisma.produto.findUnique({ where: { id: idNumero } });
    return this._paraEntidade(registro);
  }

  async listarTodos() {
    const registros = await this.prisma.produto.findMany({ orderBy: { id: 'asc' } });
    return registros.map((registro) => this._paraEntidade(registro));
  }

  async atualizar(produto) {
    const registro = await this.prisma.produto.update({
      where: { id: produto.id },
      data: this._dados(produto),
    });
    return this._paraEntidade(registro);
  }

  async deletar(id) {
    await this.prisma.produto.delete({ where: { id: Number(id) } });
    return true;
  }
}

module.exports = PrismaProdutoRepository;