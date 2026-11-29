import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/configure-app.js';

describe('Persona (e2e)', () => {
  let app: INestApplication<App>;
  const identificacion = `E2E-${Date.now()}`;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app); // misma configuración que main.ts
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('crea, consulta, actualiza y elimina una persona', async () => {
    const creada = await request(app.getHttpServer())
      .post('/persona')
      .send({
        nombres: 'Ana',
        apellidos: 'Perez',
        identificacion,
        correo: 'ana.e2e@example.com',
      })
      .expect(201);
    const id = creada.body.id_persona;

    await request(app.getHttpServer()).get(`/persona/${id}`).expect(200);

    const actualizada = await request(app.getHttpServer())
      .patch(`/persona/${id}`)
      .send({ telefono: '0989898980' })
      .expect(200);
    expect(actualizada.body.telefono).toBe('0989898980');

    await request(app.getHttpServer())
      .post('/persona')
      .send({ nombres: 'X', apellidos: 'Y', identificacion, correo: 'x@y.com' })
      .expect(409);

    await request(app.getHttpServer()).delete(`/persona/${id}`).expect(200);
    await request(app.getHttpServer()).get(`/persona/${id}`).expect(404);
  });

  it('rechaza un correo inválido con 400', () => {
    return request(app.getHttpServer())
      .post('/persona')
      .send({
        nombres: 'Carlos',
        apellidos: 'Lopez',
        identificacion: 'PRUEBA-002',
        correo: 'correo-invalido',
      })
      .expect(400);
  });
});
