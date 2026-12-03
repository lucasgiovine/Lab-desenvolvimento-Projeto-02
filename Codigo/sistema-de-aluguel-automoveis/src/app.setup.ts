import { INestApplication, ValidationPipe } from '@nestjs/common';

// Configuração global da aplicação, compartilhada entre o main.ts e os testes
// de integração, para que os testes exercitem a API exatamente como em produção.
export function configureApp(app: INestApplication): INestApplication {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
    }),
  );
  return app;
}
