import { describe, expect, test } from "@jest/globals";
import { parseCsv } from "../../src/cli/csv";

describe("parseCsv", () => {
  test("parses basic LF-separated CSV and preserves 1-based line numbers", () => {
    const raw = "order_id,store_id\nORD-1,MAA\nORD-2,DOK";

    const rows = parseCsv(raw);

    expect(rows).toEqual([
      { lineNumber: 2, values: { order_id: "ORD-1", store_id: "MAA" } },
      { lineNumber: 3, values: { order_id: "ORD-2", store_id: "DOK" } },
    ]);
  });

  test("handles Windows CRLF line endings without leaving trailing \\r", () => {
    const raw = "order_id,store_id\r\nORD-1,DOK\r\nORD-2,MAA\r\n";

    const rows = parseCsv(raw);

    expect(rows).toEqual([
      { lineNumber: 2, values: { order_id: "ORD-1", store_id: "DOK" } },
      { lineNumber: 3, values: { order_id: "ORD-2", store_id: "MAA" } },
    ]);
  });

  test("strips leading UTF-8 BOM from the first header", () => {
    const raw = "\uFEFForder_id,store_id\nORD-1,DOK";

    const rows = parseCsv(raw);

    expect(rows).toEqual([
      { lineNumber: 2, values: { order_id: "ORD-1", store_id: "DOK" } },
    ]);
  });

  test("maps values by header name regardless of column order", () => {
    const raw = "store_id,product_code,order_id\nOCT,NP-1001,ORD-9";

    const rows = parseCsv(raw);

    expect(rows).toEqual([
      {
        lineNumber: 2,
        values: { order_id: "ORD-9", store_id: "OCT", product_code: "NP-1001" },
      },
    ]);
  });

  test("trims surrounding whitespace from headers and cell values", () => {
    const raw = " order_id , store_id \n  ORD-1 ,  MAA  ";

    const rows = parseCsv(raw);

    expect(rows).toEqual([
      { lineNumber: 2, values: { order_id: "ORD-1", store_id: "MAA" } },
    ]);
  });

  test("skips blank lines while keeping true 1-based line numbers", () => {
    const raw = "order_id,store_id\nORD-1,MAA\n\n   \nORD-2,DOK\n";

    const rows = parseCsv(raw);

    expect(rows).toEqual([
      { lineNumber: 2, values: { order_id: "ORD-1", store_id: "MAA" } },
      { lineNumber: 5, values: { order_id: "ORD-2", store_id: "DOK" } },
    ]);
  });

  test("fills missing trailing columns with empty strings instead of undefined", () => {
    const raw = "order_id,store_id,quantity\nORD-1,MAA";

    const rows = parseCsv(raw);

    expect(rows).toEqual([
      {
        lineNumber: 2,
        values: { order_id: "ORD-1", store_id: "MAA", quantity: "" },
      },
    ]);
  });

  test("returns an empty array for empty, whitespace-only, or header-only input", () => {
    expect(parseCsv("")).toEqual([]);
    expect(parseCsv("   \r\n  \n")).toEqual([]);
    expect(parseCsv("order_id,store_id\n")).toEqual([]);
  });
});