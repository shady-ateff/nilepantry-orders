import { test, expect } from "@jest/globals";
test("Jest runs TypeScript", () => {
  const total: number = 2 + 2;
  expect(total).toBe(4);
});