import { useState } from 'react';
import { CrudPage } from './CrudPage';
import { recursos } from './recursos';
import './App.css';

export default function App() {
  const [actual, setActual] = useState(0);

  return (
    <>
      <header>
        <h1>Sistema Bibliotecario</h1>
        <p>Microservicio 1 · Identidad y usuarios</p>
        <nav aria-label="Módulos">
          {recursos.map((r, i) => (
            <button
              key={r.ruta}
              className={i === actual ? 'activo' : ''}
              aria-current={i === actual ? 'page' : undefined}
              onClick={() => setActual(i)}
            >
              {r.titulo}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {/* key: reinicia el estado del formulario al cambiar de módulo */}
        <CrudPage key={recursos[actual].ruta} recurso={recursos[actual]} />
      </main>
    </>
  );
}
