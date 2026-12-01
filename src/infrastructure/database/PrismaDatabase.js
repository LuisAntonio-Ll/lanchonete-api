const { PrismaClient } = require('@prisma/client');

/**
 * PADRÃO GoF: Singleton.
 * Garante uma única conexão (PrismaClient) com o banco SQLite em toda a aplicação.
 * Criar vários PrismaClient abriria várias conexões e desperdiçaria recursos,
 * então todos os repositórios compartilham esta mesma instância.
 */
class PrismaDatabase {
  static getInstance() {
    if (!PrismaDatabase.instance) {
      PrismaDatabase.instance = new PrismaClient();
    }
    return PrismaDatabase.instance;
  }

  /** Fecha a conexão. Usado ao final dos testes. */
  static async desconectar() {
    if (PrismaDatabase.instance) {
      await PrismaDatabase.instance.$disconnect();
      PrismaDatabase.instance = null;
    }
  }
}

module.exports = PrismaDatabase;