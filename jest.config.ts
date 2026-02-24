import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '.',
  testMatch: ['**/tests/**/*.test.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1'
  },
  collectCoverageFrom: [
    'src/modules/**/*.ts',
    'src/middleware/**/*.ts',
    '!src/**/*.d.ts'
  ],
  coverageThreshold: {
    global: { branches: 65, functions: 70, lines: 70 }
  }
};

export default config;
