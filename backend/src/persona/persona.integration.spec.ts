import { describe, beforeAll, beforeEach, afterAll, it, expect } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { PersonaService } from './persona.service.js';
import { Persona } from './entities/persona.entity.js';
import { CreatePersonaDto } from './dto/create-persona.dto.js';

// Pruebas de integración: PersonaService + TypeORM + PostgreSQL real (biblioteca_test_db).
// Local: contenedor biblioteca-postgres-test (127.0.0.1:5435). CI: servicio postgres del job.
const password = process.env.DB_TEST_PASSWORD;
if (!password) {
  throw new Error('Falta la variable de entorno DB_TEST_PASSWORD');
}

describe('PersonaService (integración con PostgreSQL)', () => {
  let module: TestingModule;
  let service: PersonaService;
  let repo: Repository<Persona>;

  const ID_INEXISTENTE = '00000000-0000-0000-0000-000000000000';

  const dto: CreatePersonaDto = {
    nombres: 'Juan',
    apellidos: 'Pérez',
    identificacion: '1712345678',
    correo: 'juan.perez@espe.edu.ec',
    telefono: '0991234567',
  };

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: process.env.DB_TEST_HOST ?? 'localhost',
          port: Number(process.env.DB_TEST_PORT ?? 5435),
          username: 'biblioteca_test',
          password,
          database: 'biblioteca_test_db',
          entities: [Persona],
          // BD exclusiva de pruebas: se recrea el esquema en cada ejecución
          dropSchema: true,
          synchronize: true,
        }),
        TypeOrmModule.forFeature([Persona]),
      ],
      providers: [PersonaService],
    }).compile();

    service = module.get(PersonaService);
    repo = module.get(getRepositoryToken(Persona));
  });

  beforeEach(async () => {
    // Tabla vacía en cada caso para que las pruebas sean independientes
    await repo.clear();
  });

  afterAll(async () => {
    await module?.close();
  });

  it('I01: crea una persona y la guarda en la base de datos', async () => {
    const creada = await service.create(dto);

    expect(creada.id_persona).toMatch(/^[0-9a-f-]{36}$/);
    const enBd = await repo.findOneBy({ id_persona: creada.id_persona });
    expect(enBd).toMatchObject({ ...dto, estado: true });
  });

  it('I02: rechaza una identificación duplicada (restricción UNIQUE)', async () => {
    await service.create(dto);

    await expect(
      service.create({ ...dto, correo: 'otro@espe.edu.ec' }),
    ).rejects.toBeInstanceOf(QueryFailedError);
    expect(await repo.count()).toBe(1);
  });

  it('I03: guarda telefono como NULL cuando no se envía', async () => {
    const sinTelefono: CreatePersonaDto = { ...dto, telefono: undefined };

    const creada = await service.create(sinTelefono);

    const enBd = await repo.findOneBy({ id_persona: creada.id_persona });
    expect(enBd?.telefono).toBeNull();
  });

  it('I04: lista todas las personas almacenadas', async () => {
    await service.create(dto);
    await service.create({ ...dto, identificacion: '1798765432', nombres: 'Ana' });

    const personas = await service.findAll();

    expect(personas).toHaveLength(2);
    expect(personas.map((p) => p.nombres).sort()).toEqual(['Ana', 'Juan']);
  });

  it('I05: devuelve una lista vacía cuando la tabla no tiene registros', async () => {
    await expect(service.findAll()).resolves.toEqual([]);
  });

  it('I06: encuentra una persona existente por su ID', async () => {
    const creada = await service.create(dto);

    const encontrada = await service.findOne(creada.id_persona);

    expect(encontrada).toMatchObject({ id_persona: creada.id_persona, ...dto });
  });

  it('I07: lanza NotFoundException para un ID que no existe', async () => {
    await expect(service.findOne(ID_INEXISTENTE)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('I08: actualiza una persona y persiste el cambio', async () => {
    const creada = await service.create(dto);

    await service.update(creada.id_persona, { correo: 'nuevo@espe.edu.ec', estado: false });

    const enBd = await repo.findOneBy({ id_persona: creada.id_persona });
    expect(enBd).toMatchObject({ correo: 'nuevo@espe.edu.ec', estado: false, nombres: 'Juan' });
  });

  it('I09: elimina una persona existente de la base de datos', async () => {
    const creada = await service.create(dto);

    const respuesta = await service.remove(creada.id_persona);

    expect(respuesta.mensaje).toContain(creada.id_persona);
    expect(await repo.count()).toBe(0);
  });

  it('I10: no elimina nada si el ID no existe', async () => {
    await service.create(dto);

    await expect(service.remove(ID_INEXISTENTE)).rejects.toBeInstanceOf(NotFoundException);
    expect(await repo.count()).toBe(1);
  });
});
