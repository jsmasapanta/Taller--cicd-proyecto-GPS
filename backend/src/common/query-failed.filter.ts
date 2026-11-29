import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import { QueryFailedError } from 'typeorm';

// Traduce errores de PostgreSQL a respuestas HTTP entendibles en lugar de 500.
export function mapPgError(code?: string, detail = ''): HttpStatus {
  if (code === '23505') return HttpStatus.CONFLICT; // UNIQUE duplicado
  if (code === '23503') {
    // FK: al insertar con un id inexistente → 400; al borrar algo referenciado → 409
    return detail.includes('is not present')
      ? HttpStatus.BAD_REQUEST
      : HttpStatus.CONFLICT;
  }
  return HttpStatus.INTERNAL_SERVER_ERROR;
}

@Catch(QueryFailedError)
export class QueryFailedFilter implements ExceptionFilter {
  catch(exception: QueryFailedError, host: ArgumentsHost) {
    const { code, detail } = exception.driverError as {
      code?: string;
      detail?: string;
    };
    const statusCode = mapPgError(code, detail);
    const message =
      statusCode === HttpStatus.INTERNAL_SERVER_ERROR
        ? 'Error interno de base de datos'
        : detail;
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(statusCode)
      .json({ statusCode, message });
  }
}
