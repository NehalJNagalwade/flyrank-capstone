module.exports = {
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/src/__tests__/setupTests.ts"],
  transform: {
    "^.+\\.(ts|tsx)$": "<rootDir>/jest.transform.cjs",
  },
  testMatch: ["<rootDir>/src/__tests__/**/*.test.(ts|tsx)"],
  moduleNameMapper: {
    "^three$": "<rootDir>/src/__tests__/threeMock.cjs",
    "^three/addons/.*$": "<rootDir>/src/__tests__/threeMock.cjs",
    "^@/(.*)$": "<rootDir>/$1",
  },
};
