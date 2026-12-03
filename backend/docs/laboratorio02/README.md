# Laboratorio 02 — Pruebas unitarias de PersonaService

Archivo de pruebas: [`src/persona/persona.service.spec.ts`](../../src/persona/persona.service.spec.ts)
Salidas reales de consola: [`salidas/`](salidas/)

## 0. Estado inicial y decisión sobre el runner

| Verificación | Resultado |
|---|---|
| Rama | `desarrollo` |
| Runner original | **Vitest 4** (`vitest run`); Jest no estaba instalado |
| Tipo de módulos | **ESM** (`"type": "module"`, NestJS 12 solo publica ESM) |
| `docker ps` | Docker no está en ejecución → PostgreSQL apagado |

La guía pide **Jest** y advierte revisar CJS/ESM antes de instalar dependencias. Como el proyecto es ESM, se instaló Jest configurado para ESM:

```
npm install -D jest@^30 ts-jest@^29.4 @jest/globals@^30 @types/jest@^30
```

- `jest.config.js`: `ts-jest` con `useESM: true`, `extensionsToTreatAsEsm: ['.ts']` y un `moduleNameMapper` que resuelve los imports `./archivo.js` (estilo `nodenext`) al `.ts` correspondiente.
- Scripts: `test` y `test:cov` ejecutan `node --experimental-vm-modules node_modules/jest/bin/jest.js` (flag que Jest exige para módulos ESM).
- Los specs importan `jest, describe, beforeEach, it, expect` desde `@jest/globals`, igual que la guía.

```
npm test -- persona.service.spec.ts
npm run test:cov -- persona.service.spec.ts
```

## 1. Matriz de casos (C01–C10)

Repositorio simulado: `{ create, save, find, findOneBy, merge, remove }`, todos `jest.fn()` recreados en `beforeEach`.
ID de ejemplo: `550e8400-e29b-41d4-a716-446655440000`.

| Caso | Método | Escenario | Mock | Resultado esperado | Aserciones principales |
|---|---|---|---|---|---|
| C01 | create | Registro correcto | `create` devuelve entidad; `save` resuelve la entidad | Retorna la Persona guardada | `create` llamado con el DTO; `save` llamado con la entidad; retorno = Persona |
| C02 | create | Falla al guardar (identificación duplicada) | `create` devuelve entidad; `save` → `mockRejectedValue(Error)` | La Promise se rechaza con el error de BD | `rejects.toThrow('duplicate key')`; `save` llamado 1 vez |
| C03 | findAll | Existen registros | `find` resuelve `[p1, p2]` | Lista con 2 personas | `find` llamado 1 vez; longitud 2; contenido igual |
| C04 | findAll | Tabla vacía | `find` resuelve `[]` | Lista vacía | `find` llamado; retorno `[]` |
| C05 | findOne | UUID existente | `findOneBy` resuelve Persona | Retorna la Persona | `findOneBy({ id_persona: ID })`; retorno = Persona |
| C06 | findOne | UUID inexistente | `findOneBy` resuelve `null` | Lanza `NotFoundException` | `rejects.toThrow(NotFoundException)`; `findOneBy` con el ID |
| C07 | update | Persona existente | `findOneBy` resuelve Persona; `save` resuelve la actualizada | Retorna la Persona actualizada | `merge(persona, cambios)`; `save` 1 vez; retorno actualizado |
| C08 | update | UUID inexistente | `findOneBy` resuelve `null` | Lanza `NotFoundException` | `rejects.toThrow(NotFoundException)`; `merge` y `save` **no** llamados |
| C09 | remove | Persona existente | `findOneBy` resuelve Persona; `remove` resuelve | `{ mensaje: 'Persona con id … eliminada' }` | `remove(persona)`; mensaje exacto |
| C10 | remove | UUID inexistente | `findOneBy` resuelve `null` | Lanza `NotFoundException` | `rejects.toThrow(NotFoundException)`; `remove` **no** llamado |

Escenarios positivos: C01, C03, C04, C05, C07, C09. Escenarios negativos: C02, C06, C08, C10.

## 2. Ejecución de la suite

`npm test -- persona.service.spec.ts` → **Tests: 10 passed, 10 total**, sin Docker ni PostgreSQL.
Salida completa: [`salidas/02_ejecucion_10_casos.txt`](salidas/02_ejecucion_10_casos.txt).

## 3. Cobertura: inicial (C01, C06) vs final (C01–C10)

Datos de `persona.service.ts`:

| Indicador | Inicial (C01, C06) | Final (C01–C10) |
|---|---|---|
| % Stmts | 50 % | **100 %** |
| % Branch | 66.66 % | **83.33 %** (5/6) |
| % Funcs | 50 % (3/6) | **100 %** (6/6) |
| % Lines | 46.66 % | **100 %** (15/15) |
| Líneas sin cubrir | 21, 29–41 | 12 (solo rama) |

La cobertura inicial se obtuvo con el filtro `-t "C0[16]"` (equivale a C01 o C06; se evita `|` porque `cmd` lo interpreta como tubería): se ejecutan solo esos dos casos y los otros 8 quedan como *skipped*.

Salidas: [`salidas/01_cobertura_inicial_C01_C06.txt`](salidas/01_cobertura_inicial_C01_C06.txt), [`salidas/03_cobertura_final.txt`](salidas/03_cobertura_final.txt). Reporte HTML: `coverage/lcov-report/index.html` (no se versiona).

**Interpretación**
- **Inicial:** C01 recorre `create` y C06 recorre `findOne`, pero solo por la rama `if (!persona)`. No se ejecutan `findAll` (línea 21), el `return persona` de `findOne` (línea 29), ni `update` y `remove` (líneas 32–41). Por eso las sentencias y las líneas quedan por debajo de la meta del 80 %.
- **Final:** los 10 casos cubren los 5 métodos y los dos lados de `if (!persona)`: el verdadero en C06, C08 y C10, y el falso en C05, C07 y C09. Sentencias, funciones y líneas llegan al 100 %. Ramas llega al 83.33 %, que supera la meta del 80 %.
- **¿Por qué la rama no llega al 100 % (línea 12)?** No es código nuestro. Con `emitDecoratorMetadata`, TypeScript genera en el constructor `typeof Repository === "undefined" ? Object : Repository` para el parámetro `@InjectRepository`. El lado `Object` solo se ejecutaría si `Repository` no existiera, cosa que nunca ocurre. El instrumentador de Jest (Istanbul) cuenta esa rama generada; Vitest (v8) no la contaba y por eso antes mostraba 100 %. Ninguna prueba del servicio puede ni debe cubrirla.
- El 100 % de líneas no garantiza que el código sea correcto: solo dice que cada línea se ejecutó. Lo que detecta los defectos son las **aserciones**, como se ve en la sección 4.

## 4. Detección de regresiones (3 defectos controlados)

Cada defecto se introdujo de forma temporal en `persona.service.ts`. Después se ejecutó la suite y se restauró el archivo con `git checkout -- src/persona/persona.service.ts`.

| Defecto | Cambio introducido | Pruebas fallidas | Causa del fallo |
|---|---|---|---|
| D1 (guía) | En `findOne`, `throw new NotFoundException` → `return null as unknown as Persona` | **C06, C08, C10** | C06: la promesa resolvió `null` en lugar de rechazarse. C08: `update` continuó con `null` y resolvió `undefined`. C10: `remove` continuó y devolvió el mensaje de "eliminada" para un ID inexistente. |
| D2 | En `create`, se omite `save` y se devuelve la entidad sin persistir | **C01, C02** | C01: `save` nunca fue llamado. C02: el error de BD ya no se propaga y la promesa se resuelve. |
| D3 | En `update`, se elimina `merge` | **C07** | `merge` no se llamó con la persona y los cambios: el registro se guardaría sin modificar. |

Mensajes de Jest: D1 → `Received promise resolved instead of rejected` (C06 `null`, C08 `undefined`, C10 el mensaje de "eliminada"); D2 → `Expected: … Number of calls: 0` en `save` (C01) y promesa resuelta en lugar de rechazada (C02); D3 → `merge` con `Number of calls: 0` (C07).

Respuesta a la pregunta de la guía (*¿otras pruebas podrían fallar además de C06?*): **sí**. `update` y `remove` dependen de `findOne`, por lo que el defecto D1 también rompe C08 y C10. Además, en un sistema real se borraría o actualizaría un registro inexistente sin avisar al usuario.

**Restauración:** `git diff -- src/persona/persona.service.ts` queda vacío y la suite vuelve a **10 passed**.
Salidas: [`04`](salidas/04_regresion_defecto1.txt), [`05`](salidas/05_regresion_defecto2.txt), [`06`](salidas/06_regresion_defecto3.txt), [`07`](salidas/07_restaurado.txt).

## 5. Registro de uso del asistente de IA

> Nota: las pruebas se generaron con un asistente de IA (Claude Code). Si el docente exige Codex, se pueden ejecutar los mismos prompts en Codex y comparar las respuestas. La evidencia válida es la ejecución de las pruebas, no la respuesta de la IA.

**Prompt 1 — Análisis y matriz**
```
- Analizar backend/src/persona/persona.service.ts y su prueba actual.
- Entregar la matriz de casos C01 a C10 indicando: identificador del caso, método,
  escenario de prueba, mock, resultado esperado y aserción principal.
- Considera escenarios positivos y negativos.
- Utiliza el comportamiento real del archivo, sin inventar métodos.
- No modifiques archivos ni generes código de implementación todavía.
```
*Respuesta obtenida:* la matriz de la sección 1, con 2 casos por método: uno exitoso y uno fallido (en `findAll`, la lista vacía).

**Prompt 2 — Implementación C01 y C06**
```
Implementa en persona.service.spec.ts solo C01 y C06 con patrón AAA, sustituyendo
el repositorio con getRepositoryToken(Persona) + useValue y mocks recreados en beforeEach.
```
*Respuesta:* el spec inicial. Se ejecutó la cobertura inicial: 46.66 % de sentencias y 50 % de ramas.

**Prompt 3 — Completar casos y cobertura**
```
Agrega C02–C05 y C07–C10 según la matriz. Verifica que la cobertura de
persona.service.ts supere el 80 % de sentencias y ramas.
```
*Respuesta:* el spec final, con 10/10 aprobados y 100 % de cobertura.

**Decisiones técnicas y correcciones**
1. **Jest en modo ESM.** La guía usa `import { jest } from '@jest/globals'`, pero el proyecto es ESM con NestJS 12 y solo traía Vitest. En lugar de convertir el proyecto a CommonJS, se configuró `ts-jest` con `useESM`, se agregó un `moduleNameMapper` para los imports `.js` y se ejecuta Node con `--experimental-vm-modules`. Además, el tipo `jest.Mock` de `@jest/globals` infiere `never` en sus parámetros, por lo que se declaró `jest.Mock<(...args: any[]) => any>` para que `mockResolvedValue` acepte las entidades.
2. **Se agregó `merge` al mock.** La guía lista `create, save, find, findOneBy, remove`, pero `update()` llama a `personaRepository.merge(...)`. Sin `merge` en el mock, C07 falla con `merge is not a function`. La regla de usar el comportamiento real del archivo obliga a incluirlo.
3. **Aserciones de "no llamado" en los casos negativos (C08, C10).** Comprobar solo `rejects.toThrow` no basta. Se agregó `expect(repo.save/remove).not.toHaveBeenCalled()` para garantizar que nunca se modifique un registro inexistente. Gracias a ello, el defecto D1 deja evidencia clara en C08 y C10.
4. **Importaciones con extensión `.js`.** En ESM `nodenext`, las importaciones relativas deben terminar en `.js`. Las importaciones de la guía (`'./entities/persona.entity'`) no resolverían.

## 6. Versionamiento

- `coverage/` ya está en `backend/.gitignore` (`/coverage`), así que el reporte no se incluye en el commit.
- El commit se hace en la rama `desarrollo`. No se promueve a `pruebas` ni a `master`.
- Repositorio: https://github.com/jsmasapanta/Taller--cicd-proyecto-GPS
