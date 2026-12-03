import { execSync } from 'child_process';
import { config } from 'dotenv';
import { resolve } from 'path';

// Roda uma vez antes de todos os testes de integração: garante que o banco de
// testes está com todas as migrations aplicadas.
export default function globalSetup() {
  const raizDoProjeto = resolve(__dirname, '..', '..');
  config({ path: resolve(raizDoProjeto, '.env.test'), quiet: true });

  execSync('npx prisma migrate deploy', {
    cwd: raizDoProjeto,
    stdio: 'inherit',
    env: process.env,
  });
}
