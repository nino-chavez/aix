const nextJest = require('next/jest');

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files in your test environment
  dir: './',
});

// Custom config for database tests
const customJestConfig = {
  displayName: 'database-tests',
  testEnvironment: 'node', // Use node environment for database tests
  testMatch: ['**/__tests__/database/**/*.test.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
  setupFilesAfterEnv: ['<rootDir>/jest.setup.db.js'],
  // Database tests may take longer
  testTimeout: 30000,
  // Run tests serially to avoid database conflicts
  maxWorkers: 1,
};

// createJestConfig is exported this way to ensure that next/jest can load the Next.js config which is async
module.exports = createJestConfig(customJestConfig);
