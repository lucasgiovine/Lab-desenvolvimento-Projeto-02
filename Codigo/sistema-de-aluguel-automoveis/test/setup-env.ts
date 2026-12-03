import { config } from 'dotenv';
import { resolve } from 'path';

// Localmente, aponta os testes para o banco de testes definido em .env.test.
// Variáveis que já existem no ambiente (ex.: definidas pelo GitHub Actions)
// não são sobrescritas.
config({ path: resolve(__dirname, '..', '.env.test'), quiet: true });
