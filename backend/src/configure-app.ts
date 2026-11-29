import { INestApplication, ValidationPipe } from '@nestjs/common';
import { QueryFailedFilter } from './common/query-failed.filter.js';

// Configuración común para main.ts y las pruebas e2e.
export function configureApp(app: INestApplication) {
  // CORS: permite que el frontend (otro puerto) consuma la API
  app.enableCors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173' });
  // whitelist: descarta campos no declarados en el DTO; forbidNonWhitelisted: responde 400 si llegan
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new QueryFailedFilter());
}
