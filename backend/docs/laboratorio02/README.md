# Laboratorio 02 — Pruebas unitarias de PersonaService

Archivo de pruebas: [`src/persona/persona.service.spec.ts`](../../src/persona/persona.service.spec.ts)
Salidas reales de consola: [`salidas/`](salidas/)

## 0. Estado inicial y decisión sobre el runner

| Verificación | Resultado |
|---|---|
| Rama | `desarrollo` |
| `scripts.test` / `scripts.test:cov` | `vitest run` / `vitest run --coverage` |
| Tipo de módulos | **ESM** (`"type": "module"`, NestJS 12 solo publica ESM) |
| Jest instalado | No — el proyecto trae **Vitest 4** + `@vitest/coverage-v8` |
| `docker ps` | Docker no está en ejecución → PostgreSQL apagado |

La guía pide revisar CJS/ESM antes de instalar dependencias. Como NestJS 12 es solo ESM y el proyecto ya usa Vitest, se mantuvo **Vitest**, que tiene la misma API que Jest (`describe`, `it`, `expect`, `beforeEach`, `mockReturnValue`, `mockResolvedValue`, `mockRejectedValue`, `rejects.toThrow`). La única diferencia visible es `vi.fn()` en lugar de `jest.fn()`. Por eso los comandos son:

```
npm test -- persona.service.spec.ts
npm run test:cov -- persona.service.spec.ts
```

## 1. Matriz de casos (C01–C10)

Repositorio simulado: `{ create, save, find, findOneBy, merge, remove }`, todos `vi.fn()` recreados en `beforeEach`.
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

`npx vitest run persona.service.spec.ts --reporter=verbose` → **10 passed (10)**, sin Docker ni PostgreSQL.
Salida completa: [`salidas/02_ejecucion_10_casos.txt`](salidas/02_ejecucion_10_casos.txt).

## 3. Cobertura: inicial (C01, C06) vs final (C01–C10)

Datos de `persona.service.ts`:

| Indicador | Inicial (C01, C06) | Final (C01–C10) |
|---|---|---|
| % Stmts | 46.66 % | **100 %** |
| % Branch | 50 % (1/2) | **100 %** (2/2) |
| % Funcs | 50 % | **100 %** |
| % Lines | 46.66 % | **100 %** |
| Líneas sin cubrir | 21, 29–41 | — |

Salidas: [`salidas/01_cobertura_inicial_C01_C06.txt`](salidas/01_cobertura_inicial_C01_C06.txt), [`salidas/03_cobertura_final.txt`](salidas/03_cobertura_final.txt). Reporte HTML: `coverage/index.html` (no se versiona).

**Interpretación**
- **Inicial:** C01 recorre `create` y C06 recorre `findOne` solo por la rama `if (!persona)`. No se ejecutan `findAll` (línea 21), el `return persona` de `findOne` (línea 29), ni `update` y `remove` (líneas 32–41). La rama vale 50 % porque la decisión `if (!persona)` solo se evaluó como verdadera. Queda por debajo de la meta del 80 %.
- **Final:** los 10 casos cubren los 5 métodos y ambos lados de `if (!persona)`: verdadero en C06/C08/C10 y falso en C05/C07/C09. Se supera la meta del 80 % en sentencias y ramas.
- El 100 % de cobertura no garantiza que el código sea correcto: solo indica que cada línea se ejecutó. Lo que detecta los defectos son las **aserciones**, como se ve en la sección 4.

## 4. Detección de regresiones (3 defectos controlados)

Cada defecto se introdujo de forma temporal en `persona.service.ts`. Después se ejecutó la suite y se restauró el archivo con `git checkout -- src/persona/persona.service.ts`.

| Defecto | Cambio introducido | Pruebas fallidas | Causa del fallo |
|---|---|---|---|
| D1 (guía) | En `findOne`, `throw new NotFoundException` → `return null as unknown as Persona` | **C06, C08, C10** | C06: la promesa resolvió `null` en lugar de rechazarse. C08: `update` continuó con `null` y resolvió `undefined`. C10: `remove` continuó y devolvió el mensaje de "eliminada" para un ID inexistente. |
| D2 | En `create`, se omite `save` y se devuelve la entidad sin persistir | **C01, C02** | C01: `save` nunca fue llamado. C02: el error de BD ya no se propaga y la promesa se resuelve. |
| D3 | En `update`, se elimina `merge` | **C07** | `merge` no se llamó con la persona y los cambios: el registro se guardaría sin modificar. |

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
1. **Vitest en lugar de Jest.** La guía usa `import { jest } from '@jest/globals'`, pero el proyecto es ESM con NestJS 12 y no tiene Jest instalado. Agregar Jest a un proyecto ESM con decoradores habría exigido configurar un transformador adicional sin ningún beneficio. Se usó Vitest, ya configurado y con la misma API.
2. **Se agregó `merge` al mock.** La guía lista `create, save, find, findOneBy, remove`, pero `update()` llama a `personaRepository.merge(...)`. Sin `merge` en el mock, C07 falla con `merge is not a function`. La regla de usar el comportamiento real del archivo obliga a incluirlo.
3. **Aserciones de "no llamado" en los casos negativos (C08, C10).** Comprobar solo `rejects.toThrow` no basta. Se agregó `expect(repo.save/remove).not.toHaveBeenCalled()` para garantizar que nunca se modifique un registro inexistente. Gracias a ello, el defecto D1 deja evidencia clara en C08 y C10.
4. **Importaciones con extensión `.js`.** En ESM `nodenext`, las importaciones relativas deben terminar en `.js`. Las importaciones de la guía (`'./entities/persona.entity'`) no resolverían.

## 6. Versionamiento

- `coverage/` ya está en `backend/.gitignore` (`/coverage`), así que el reporte no se incluye en el commit.
- El commit se hace en la rama `desarrollo`. No se promueve a `pruebas` ni a `master`.
- Repositorio: https://github.com/jsmasapanta/Taller--cicd-proyecto-GPS
