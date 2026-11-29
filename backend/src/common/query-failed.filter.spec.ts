import { describe, expect, it } from 'vitest';
import { HttpStatus } from '@nestjs/common';
import { mapPgError, mensajePg } from './query-failed.filter.js';

describe('mensajePg', () => {
  it('traduce los mensajes de PostgreSQL', () => {
    expect(mensajePg('23505', 'Key (id_usuario, id_rol)=(a, b) already exists.')).toBe(
      'Ya existe un registro con el mismo valor en: id_usuario, id_rol',
    );
    expect(
      mensajePg('23503', 'Key (id_persona)=(x) is not present in table "persona".'),
    ).toBe('El registro referenciado en id_persona no existe');
    expect(
      mensajePg('23503', 'Key (id_rol)=(x) is still referenced from table "usuario_rol".'),
    ).toBe('No se puede eliminar: está siendo usado en usuario_rol');
  });
});

describe('mapPgError', () => {
  it('duplicado → 409', () => {
    expect(mapPgError('23505')).toBe(HttpStatus.CONFLICT);
  });
  it('FK inexistente al insertar → 400', () => {
    expect(
      mapPgError('23503', 'Key (id_persona)=(x) is not present in table "persona".'),
    ).toBe(HttpStatus.BAD_REQUEST);
  });
  it('borrar registro referenciado → 409', () => {
    expect(
      mapPgError('23503', 'Key (id_persona)=(x) is still referenced from table "usuario".'),
    ).toBe(HttpStatus.CONFLICT);
  });
  it('otro error → 500', () => {
    expect(mapPgError('99999')).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
  });
});
