module.exports = {
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/src/__tests__/setupTests.ts"],
  transform: {
    "^.+\\.(ts|tsx|mjs)$": "<rootDir>/jest.transform.cjs",
    "node_modules/three/.+\\.js$": "<rootDir>/jest.transform.cjs",
  },
  transformIgnorePatterns: ["/node_modules/(?!three/)"],
  testMatch: ["<rootDir>/src/__tests__/**/*.test.(ts|tsx)"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
  },
};
