// Jest en modo ESM: el proyecto es "type": "module" y NestJS 12 solo publica ESM.
/** @type {import('jest').Config} */
export default {
  // rootDir en backend/ para que --collectCoverageFrom=src/... (ruta del pipeline) funcione
  rootDir: '.',
  roots: ['<rootDir>/src'],
  testRegex: '.*\\.spec\\.ts$',
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { useESM: true }],
  },
  // Los imports relativos terminan en .js (nodenext); Jest debe resolverlos al .ts
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  testEnvironment: 'node',
  // Explícito: sin esto, en algunos entornos Jest solo muestra el resumen y no la lista de casos
  reporters: ['default'],
  coverageDirectory: 'coverage',
};
