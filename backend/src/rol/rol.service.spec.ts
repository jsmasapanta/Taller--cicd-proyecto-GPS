import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RolService } from './rol.service.js';
import { Rol } from './entities/rol.entity.js';
import { CreateRolDto } from './dto/create-rol.dto.js';

// create y merge devuelven un valor directo; save, find... devuelven Promises
type MockFn = jest.Mock<(...args: unknown[]) => Promise<unknown>>;
type MockSyncFn = jest.Mock<(...args: unknown[]) => unknown>;

describe('RolService', () => {
  let service: RolService;
  let repo: {
    create: MockSyncFn;
    save: MockFn;
    find: MockFn;
    findOneBy: MockFn;
    merge: MockSyncFn;
    remove: MockFn;
  };

  const ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
  const ID_INEXISTENTE = '00000000-0000-0000-0000-000000000000';

  const dto: CreateRolDto = {
    nombre: 'ADMINISTRADOR',
    descripcion: 'Acceso total al sistema',
  };

  const rol: Rol = {
    id_rol: ID,
    nombre: 'ADMINISTRADOR',
    descripcion: 'Acceso total al sistema',
    estado: true,
  };

  beforeEach(async () => {
    // Mocks nuevos en cada caso para evitar contaminación entre pruebas
    repo = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOneBy: jest.fn(),
      merge: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [RolService, { provide: getRepositoryToken(Rol), useValue: repo }],
    }).compile();

    service = module.get<RolService>(RolService);
  });

  it('R01: crea y guarda un rol', async () => {
    // ARRANGE
    repo.create.mockReturnValue(rol);
    repo.save.mockResolvedValue(rol);

    // ACT
    const resultado = await service.create(dto);

    // ASSERT
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(rol);
    expect(resultado).toEqual(rol);
  });

  it('R02: propaga el error cuando save falla (nombre duplicado)', async () => {
    // ARRANGE
    repo.create.mockReturnValue(rol);
    repo.save.mockRejectedValue(new Error('duplicate key value violates unique constraint'));

    // ACT + ASSERT
    await expect(service.create(dto)).rejects.toThrow('duplicate key');
  });

  it('R03: lista todos los roles', async () => {
    // ARRANGE
    const otro: Rol = { ...rol, id_rol: ID_INEXISTENTE, nombre: 'OPERADOR' };
    repo.find.mockResolvedValue([rol, otro]);

    // ACT
    const resultado = await service.findAll();

    // ASSERT
    expect(repo.find).toHaveBeenCalledTimes(1);
    expect(resultado).toHaveLength(2);
  });

  it('R04: devuelve una lista vacía cuando no hay roles', async () => {
    // ARRANGE
    repo.find.mockResolvedValue([]);

    // ACT + ASSERT
    await expect(service.findAll()).resolves.toEqual([]);
  });

  it('R05: encuentra un rol por su ID', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(rol);

    // ACT
    const resultado = await service.findOne(ID);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: ID });
    expect(resultado).toEqual({ ...rol, nombre: 'INVITADO' }); // FALLO CONTROLADO (temporal)
  });

  it('R06: rechaza un ID que no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);

    // ACT + ASSERT
    await expect(service.findOne(ID_INEXISTENTE)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('R07: actualiza un rol existente', async () => {
    // ARRANGE
    const cambios = { descripcion: 'Gestiona usuarios', estado: false };
    const actualizado: Rol = { ...rol, ...cambios };
    repo.findOneBy.mockResolvedValue({ ...rol });
    repo.save.mockResolvedValue(actualizado);

    // ACT
    const resultado = await service.update(ID, cambios);

    // ASSERT
    expect(repo.merge).toHaveBeenCalledWith(expect.objectContaining({ id_rol: ID }), cambios);
    expect(resultado).toEqual(actualizado);
  });

  it('R08: no actualiza si el rol no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);

    // ACT + ASSERT
    await expect(service.update(ID_INEXISTENTE, { nombre: 'X' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('R09: elimina un rol existente', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(rol);
    repo.remove.mockResolvedValue(rol);

    // ACT
    const resultado = await service.remove(ID);

    // ASSERT
    expect(repo.remove).toHaveBeenCalledWith(rol);
    expect(resultado).toEqual({ mensaje: `Rol con id ${ID} eliminado` });
  });

  it('R10: no elimina si el rol no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);

    // ACT + ASSERT
    await expect(service.remove(ID_INEXISTENTE)).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.remove).not.toHaveBeenCalled();
  });
});
