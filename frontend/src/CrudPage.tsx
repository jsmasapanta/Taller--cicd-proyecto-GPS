import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, type Registro } from './api';
import type { Campo, Recurso } from './recursos';

type Opciones = Record<string, { valor: string; texto: string }[]>;

function formVacio(campos: Campo[]): Registro {
  return Object.fromEntries(
    campos.map((c) => [c.nombre, c.tipo === 'checkbox' ? true : '']),
  );
}

export function CrudPage({ recurso }: { recurso: Recurso }) {
  const { campos, ruta, id } = recurso;
  const [filas, setFilas] = useState<Registro[]>([]);
  const [opciones, setOpciones] = useState<Opciones>({});
  const [form, setForm] = useState<Registro>(() => formVacio(campos));
  const [editando, setEditando] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(async () => {
    try {
      setFilas(await api<Registro[]>(ruta));
      const conOpciones = campos.filter((c) => c.opciones);
      const listas = await Promise.all(
        conOpciones.map((c) => api<Registro[]>(c.opciones!.ruta)),
      );
      setOpciones(
        Object.fromEntries(
          conOpciones.map((c, i) => [
            c.nombre,
            listas[i].map((r) => ({
              valor: String(r[c.opciones!.id]),
              texto: c.opciones!.texto(r),
            })),
          ]),
        ),
      );
      setError('');
    } catch (e) {
      setError(`No se pudo conectar con la API: ${(e as Error).message}`);
    }
  }, [ruta, campos]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  function limpiar() {
    setForm(formVacio(campos));
    setEditando(null);
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    // no se envían textos vacíos opcionales (ej. teléfono, contraseña al editar)
    const cuerpo = Object.fromEntries(
      Object.entries(form).filter(([, v]) => v !== ''),
    );
    try {
      if (editando) {
        await api(`${ruta}/${editando}`, 'PATCH', cuerpo);
        setAviso('Registro actualizado');
      } else {
        await api(ruta, 'POST', cuerpo);
        setAviso('Registro creado');
      }
      limpiar();
      await cargar();
    } catch (err) {
      setAviso('');
      setError((err as Error).message);
    }
  }

  function editar(fila: Registro) {
    setEditando(String(fila[id]));
    setForm(
      Object.fromEntries(
        campos.map((c) => [c.nombre, c.soloAlCrear ? '' : (fila[c.nombre] ?? '')]),
      ),
    );
    setError('');
    setAviso('');
  }

  async function eliminar(fila: Registro) {
    if (!confirm('¿Eliminar este registro?')) return;
    try {
      await api(`${ruta}/${fila[id]}`, 'DELETE');
      setAviso('Registro eliminado');
      if (editando === fila[id]) limpiar();
      await cargar();
    } catch (err) {
      setAviso('');
      setError((err as Error).message);
    }
  }

  function mostrar(c: Campo, valor: unknown) {
    if (c.tipo === 'checkbox') return valor ? 'Sí' : 'No';
    if (c.tipo === 'select') {
      return opciones[c.nombre]?.find((o) => o.valor === valor)?.texto ?? String(valor);
    }
    return valor == null || valor === '' ? '—' : String(valor);
  }

  const visibles = campos.filter((c) => c.tipo !== 'password');

  return (
    <section>
      <form className="tarjeta" onSubmit={guardar}>
        <h2>{editando ? 'Editar' : 'Nuevo'} registro</h2>
        <div className="campos">
          {campos.map((c) => {
            const requerido = c.requerido && !(c.soloAlCrear && editando);
            const idInput = `${ruta}-${c.nombre}`;
            if (c.tipo === 'checkbox') {
              return (
                <label key={c.nombre} className="check" htmlFor={idInput}>
                  <input
                    id={idInput}
                    type="checkbox"
                    checked={Boolean(form[c.nombre])}
                    onChange={(e) => setForm({ ...form, [c.nombre]: e.target.checked })}
                  />
                  {c.etiqueta}
                </label>
              );
            }
            return (
              <label key={c.nombre} htmlFor={idInput}>
                {c.etiqueta}
                {requerido && ' *'}
                {c.tipo === 'select' ? (
                  <select
                    id={idInput}
                    required={requerido}
                    value={String(form[c.nombre] ?? '')}
                    onChange={(e) => setForm({ ...form, [c.nombre]: e.target.value })}
                  >
                    <option value="">Seleccione…</option>
                    {opciones[c.nombre]?.map((o) => (
                      <option key={o.valor} value={o.valor}>
                        {o.texto}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={idInput}
                    type={c.tipo}
                    required={requerido}
                    maxLength={c.max}
                    minLength={c.tipo === 'password' ? 8 : undefined}
                    placeholder={c.soloAlCrear && editando ? 'Dejar vacío para no cambiar' : ''}
                    value={String(form[c.nombre] ?? '')}
                    onChange={(e) => setForm({ ...form, [c.nombre]: e.target.value })}
                  />
                )}
              </label>
            );
          })}
        </div>
        <div className="acciones">
          <button type="submit">{editando ? 'Guardar cambios' : 'Crear'}</button>
          {editando && (
            <button type="button" className="secundario" onClick={limpiar}>
              Cancelar
            </button>
          )}
        </div>
        <p role="status" className="aviso">{aviso}</p>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </form>

      <div className="tabla">
        <table>
          <thead>
            <tr>
              {visibles.map((c) => (
                <th key={c.nombre}>{c.etiqueta}</th>
              ))}
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 && (
              <tr>
                <td colSpan={visibles.length + 1}>Sin registros</td>
              </tr>
            )}
            {filas.map((f) => (
              <tr key={String(f[id])}>
                {visibles.map((c) => (
                  <td key={c.nombre}>{mostrar(c, f[c.nombre])}</td>
                ))}
                <td>
                  <div className="acciones fila">
                    <button className="secundario" onClick={() => editar(f)}>
                      Editar
                    </button>
                    <button className="peligro" onClick={() => eliminar(f)}>
                      Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
