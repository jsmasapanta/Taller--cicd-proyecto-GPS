// Jest en modo ESM: el proyecto es "type": "module" y NestJS 12 solo publica ESM.
/** @type {import('jest').Config} */
export default {
  rootDir: 'src',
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
  coverageDirectory: '../coverage',
};
