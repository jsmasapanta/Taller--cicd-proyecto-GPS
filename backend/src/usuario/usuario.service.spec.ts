import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UsuarioService } from './usuario.service.js';
import { Usuario } from './entities/usuario.entity.js';

describe('UsuarioService', () => {
  let service: UsuarioService;
  const repo = {
    create: vi.fn((d: Partial<Usuario>) => d),
    save: vi.fn(async () => ({ id_usuario: 'u1' })),
    findOneBy: vi.fn(async () => ({ id_usuario: 'u1', username: 'admin' })),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsuarioService,
        { provide: getRepositoryToken(Usuario), useValue: repo },
      ],
    }).compile();
    service = module.get<UsuarioService>(UsuarioService);
  });

  it('guarda el hash y no la contraseña en claro', async () => {
    await service.create({
      id_persona: 'p1',
      username: 'admin',
      password: 'Admin12345',
    });
    const guardado = repo.create.mock.calls[0][0];
    expect(guardado).not.toHaveProperty('password');
    expect(guardado.password_hash).toMatch(/^[0-9a-f]+:[0-9a-f]+$/);
  });
});
