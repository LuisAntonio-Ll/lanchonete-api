// Faz os testes usarem um banco próprio, separado do banco de desenvolvimento.
process.env.DATABASE_URL = 'file:./test.db';