import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from 'src/app.module';
import { configureApp } from 'src/app.setup';
import { PrismaService } from 'src/prisma/prisma.service';

// Sobe a aplicação inteira (todos os módulos + banco real), com a mesma
// configuração usada em produção.
export async function criarApp() {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();

  return { app, prisma: app.get(PrismaService) };
}

export async function fecharApp(app: INestApplication, prisma: PrismaService) {
  await prisma.$disconnect();
  await app.close();
}

// Apaga os dados respeitando as chaves estrangeiras (aluguel depende dos outros).
export async function limparBanco(prisma: PrismaService) {
  await prisma.aluguel.deleteMany();
  await prisma.automovel.deleteMany();
  await prisma.contratante.deleteMany();
  await prisma.usuario.deleteMany();
}
