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

// Mensaje legible en español a partir del "detail" de PostgreSQL.
export function mensajePg(code?: string, detail = ''): string {
  const campos = /Key \(([^)]+)\)/.exec(detail)?.[1] ?? 'campo';
  if (code === '23505') {
    return `Ya existe un registro con el mismo valor en: ${campos}`;
  }
  if (code === '23503') {
    if (detail.includes('is not present')) {
      return `El registro referenciado en ${campos} no existe`;
    }
    const tabla = /from table "([^"]+)"/.exec(detail)?.[1] ?? 'otra tabla';
    return `No se puede eliminar: está siendo usado en ${tabla}`;
  }
  return 'Error interno de base de datos';
}

@Catch(QueryFailedError)
export class QueryFailedFilter implements ExceptionFilter {
  catch(exception: QueryFailedError, host: ArgumentsHost) {
    const { code, detail } = exception.driverError as {
      code?: string;
      detail?: string;
    };
    const statusCode = mapPgError(code, detail);
    const message = mensajePg(code, detail);
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(statusCode)
      .json({ statusCode, message });
  }
}
