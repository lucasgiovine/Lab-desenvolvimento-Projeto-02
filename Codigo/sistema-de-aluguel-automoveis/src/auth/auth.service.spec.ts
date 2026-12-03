import { ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import * as argon from 'argon2';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService (unidade)', () => {
  const dto = {
    email: 'atendente@locadora.com',
    senha: 'senha-forte',
    categoria: 'atendente',
  };

  let prisma: { usuario: { create: jest.Mock; findUnique: jest.Mock } };
  let jwt: JwtService;
  let service: AuthService;

  beforeEach(() => {
    prisma = {
      usuario: { create: jest.fn(), findUnique: jest.fn() },
    };
    jwt = new JwtService({});
    const config = {
      get: jest.fn().mockReturnValue('segredo-de-teste'),
    } as unknown as ConfigService;
    service = new AuthService(
      prisma as unknown as PrismaService,
      jwt,
      config,
    );
  });

  it('salva a senha como hash, nunca em texto puro', async () => {
    prisma.usuario.create.mockImplementation(({ data }) => ({ id: 1, ...data }));

    await service.register(dto);

    const senhaSalva = prisma.usuario.create.mock.calls[0][0].data.senha;
    expect(senhaSalva).not.toBe(dto.senha);
    expect(await argon.verify(senhaSalva, dto.senha)).toBe(true);
  });

  it('recusa cadastro com email já existente', async () => {
    prisma.usuario.create.mockRejectedValue(
      new PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '6.5.0',
      }),
    );

    await expect(service.register(dto)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('gera um token JWT com o id e o email do usuário ao logar', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      id: 7,
      email: dto.email,
      senha: await argon.hash(dto.senha),
      categoria: dto.categoria,
    });

    const { access_token } = await service.login(dto);
    const payload = jwt.verify(access_token, { secret: 'segredo-de-teste' });

    expect(payload.sub).toBe(7);
    expect(payload.email).toBe(dto.email);
  });

  it('recusa login com senha errada', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      id: 7,
      email: dto.email,
      senha: await argon.hash(dto.senha),
      categoria: dto.categoria,
    });

    await expect(
      service.login({ ...dto, senha: 'senha-errada' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('recusa login de email não cadastrado', async () => {
    prisma.usuario.findUnique.mockResolvedValue(null);

    await expect(service.login(dto)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
