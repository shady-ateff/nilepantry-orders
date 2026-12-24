import { describe, expect, test } from "@jest/globals";
import { parseDate } from "../../src/cli/dates";

describe("parseDate", () => {
  test("parses Format A with space, T separator, and optional seconds", () => {
    expect(parseDate("2026-11-24 09:15")).toBe("2026-11-24T09:15");
    expect(parseDate("2026-11-24T09:15")).toBe("2026-11-24T09:15");
    expect(parseDate("2026-11-24T09:15:42")).toBe("2026-11-24T09:15");
    expect(parseDate(" 2026-11-24 00:00:59 ")).toBe("2026-11-24T00:00");
  });

  test("parses Format B (DD/MM/YYYY HH:mm) and leap day in a leap year", () => {
    expect(parseDate("24/11/2026 09:15")).toBe("2026-11-24T09:15");
    expect(parseDate("29/02/2024 23:59")).toBe("2024-02-29T23:59");
  });

  test("rejects impossible calendar dates instead of rolling them over", () => {
    expect(parseDate("2026-11-31 09:15")).toBeNull(); // Nov has 30 days format A
    expect(parseDate("31/11/2026 09:15")).toBeNull(); //format A
    expect(parseDate("2026-02-29 09:15")).toBeNull(); // 2026 is not a leap year
    expect(parseDate("2026-13-01 09:15")).toBeNull(); // invalid month
    expect(parseDate("2026-04-00 09:15")).toBeNull(); // day 0
  });

  test("rejects impossible times and unsupported formats", () => {
    expect(parseDate("2026-11-24 25:00")).toBeNull(); // hour > 23
    expect(parseDate("2026-11-24 09:75")).toBeNull(); // minute > 59
    expect(parseDate("2026-11-24T09:15:60")).toBeNull(); // second > 59
    expect(parseDate("11/24/2026 09:15")).toBeNull(); // US MM/DD format
    expect(parseDate("24/11/26 09:15")).toBeNull(); // short year
    expect(parseDate("2026-11-24 9:15")).toBeNull(); // missing leading zero
  });
});
