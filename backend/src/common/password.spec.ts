import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password.js';

describe('password', () => {
  it('no guarda texto plano y verifica correctamente', async () => {
    const stored = await hashPassword('Admin12345');
    expect(stored).not.toContain('Admin12345');
    expect(stored.length).toBeLessThanOrEqual(255);
    expect(await verifyPassword('Admin12345', stored)).toBe(true);
    expect(await verifyPassword('otra', stored)).toBe(false);
  });
});
