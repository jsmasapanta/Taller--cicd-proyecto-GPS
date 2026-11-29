import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { QueryFailedFilter } from './common/query-failed.filter.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // whitelist: descarta campos no declarados en el DTO; forbidNonWhitelisted: responde 400 si llegan
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new QueryFailedFilter());
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
