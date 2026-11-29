import { describe, expect, it } from 'vitest';
import { HttpStatus } from '@nestjs/common';
import { mapPgError } from './query-failed.filter.js';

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
