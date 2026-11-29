// URL del backend; en otro entorno se cambia con VITE_API_URL
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export type Registro = Record<string, unknown>;

export async function api<T = Registro>(
  ruta: string,
  metodo = 'GET',
  cuerpo?: Registro,
): Promise<T> {
  const res = await fetch(`${API_URL}${ruta}`, {
    method: metodo,
    headers: cuerpo ? { 'Content-Type': 'application/json' } : undefined,
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const datos = await res.json().catch(() => ({}));
  if (!res.ok) {
    // NestJS devuelve message como texto o como lista de errores de validación
    const msg = datos.message ?? res.statusText;
    throw new Error(Array.isArray(msg) ? msg.join(' · ') : String(msg));
  }
  return datos as T;
}
