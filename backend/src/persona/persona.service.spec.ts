import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PersonaService } from './persona.service.js';
import { Persona } from './entities/persona.entity.js';
import { CreatePersonaDto } from './dto/create-persona.dto.js';

// create devuelve un valor directo; save, find... devuelven Promises
type MockFn = jest.Mock<(...args: unknown[]) => Promise<unknown>>;
type MockSyncFn = jest.Mock<(...args: unknown[]) => unknown>;

describe('PersonaService', () => {
  let service: PersonaService;
  let repo: {
    create: MockSyncFn;
    save: MockFn;
    find: MockFn;
    findOneBy: MockFn;
    merge: MockSyncFn;
    remove: MockFn;
  };

  const ID = '550e8400-e29b-41d4-a716-446655440000';
  const ID_INEXISTENTE = '00000000-0000-0000-0000-000000000000';

  const dto: CreatePersonaDto = {
    nombres: 'Juan',
    apellidos: 'Pérez',
    identificacion: '1712345678',
    correo: 'juan.perez@espe.edu.ec',
    telefono: '0991234567',
  };

  const persona: Persona = {
    id_persona: ID,
    nombres: 'Juan',
    apellidos: 'Pérez',
    identificacion: '1712345678',
    correo: 'juan.perez@espe.edu.ec',
    telefono: '0991234567',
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
      providers: [
        PersonaService,
        { provide: getRepositoryToken(Persona), useValue: repo },
      ],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  it('C01: crea y guarda una persona', async () => {
    // ARRANGE
    repo.create.mockReturnValue(persona);
    repo.save.mockResolvedValue(persona);

    // ACT
    const resultado = await service.create(dto);

    // ASSERT
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(persona);
    expect(resultado).toEqual(persona);
  });

  it('C02: propaga el error cuando save falla (identificación duplicada)', async () => {
    // ARRANGE
    repo.create.mockReturnValue(persona);
    repo.save.mockRejectedValue(new Error('duplicate key value violates unique constraint'));

    // ACT
    const accion = service.create(dto);

    // ASSERT
    await expect(accion).rejects.toThrow('duplicate key');
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledTimes(1);
  });

  it('C03: lista todas las personas', async () => {
    // ARRANGE
    const otra: Persona = { ...persona, id_persona: 'otro-uuid', identificacion: '1798765432' };
    repo.find.mockResolvedValue([persona, otra]);

    // ACT
    const resultado = await service.findAll();

    // ASSERT
    expect(repo.find).toHaveBeenCalledTimes(1);
    expect(resultado).toHaveLength(2);
    expect(resultado).toEqual([persona, otra]);
  });

  it('C04: devuelve una lista vacía cuando no hay personas', async () => {
    // ARRANGE
    repo.find.mockResolvedValue([]);

    // ACT
    const resultado = await service.findAll();

    // ASSERT
    expect(repo.find).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual([]);
  });

  it('C05: encuentra una persona por su ID', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(persona);

    // ACT
    const resultado = await service.findOne(ID);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: ID });
    expect(resultado).toEqual({ ...persona, nombres: 'Pedro' }); // FALLO CONTROLADO (temporal)
  });

  it('C06: rechaza un ID que no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const accion = service.findOne(ID_INEXISTENTE);

    // ASSERT
    await expect(accion).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: ID_INEXISTENTE });
  });

  it('C07: actualiza una persona existente', async () => {
    // ARRANGE
    const cambios = { correo: 'nuevo@espe.edu.ec' };
    const actualizada: Persona = { ...persona, ...cambios };
    repo.findOneBy.mockResolvedValue({ ...persona });
    repo.save.mockResolvedValue(actualizada);

    // ACT
    const resultado = await service.update(ID, cambios);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: ID });
    expect(repo.merge).toHaveBeenCalledWith(expect.objectContaining({ id_persona: ID }), cambios);
    expect(repo.save).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual(actualizada);
  });

  it('C08: no actualiza si la persona no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const accion = service.update(ID_INEXISTENTE, { nombres: 'X' });

    // ASSERT
    await expect(accion).rejects.toThrow(NotFoundException);
    expect(repo.merge).not.toHaveBeenCalled();
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('C09: elimina una persona existente', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(persona);
    repo.remove.mockResolvedValue(persona);

    // ACT
    const resultado = await service.remove(ID);

    // ASSERT
    expect(repo.remove).toHaveBeenCalledWith(persona);
    expect(resultado).toEqual({ mensaje: `Persona con id ${ID} eliminada` });
  });

  it('C10: no elimina si la persona no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const accion = service.remove(ID_INEXISTENTE);

    // ASSERT
    await expect(accion).rejects.toThrow(NotFoundException);
    expect(repo.remove).not.toHaveBeenCalled();
  });
});
