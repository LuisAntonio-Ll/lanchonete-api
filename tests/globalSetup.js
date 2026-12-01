const { execSync } = require('child_process');

/**
 * Roda uma vez antes de todos os testes: recria o banco de testes do zero
 * aplicando as migrations, para cada execução começar com o banco limpo.
 */
module.exports = async () => {
  execSync('npx prisma migrate reset --force --skip-generate --skip-seed', {
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    stdio: 'inherit',
  });
};