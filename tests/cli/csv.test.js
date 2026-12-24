"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const globals_1 = require("@jest/globals");
const csv_1 = require("../../src/cli/csv");
(0, globals_1.describe)("parseCsv", () => {
    (0, globals_1.test)("parses basic LF-separated CSV and preserves 1-based line numbers", () => {
        const raw = "order_id,store_id\nORD-1,MAA\nORD-2,DOK";
        const rows = (0, csv_1.parseCsv)(raw);
        (0, globals_1.expect)(rows).toEqual([
            { lineNumber: 2, values: { order_id: "ORD-1", store_id: "MAA" } },
            { lineNumber: 3, values: { order_id: "ORD-2", store_id: "DOK" } },
        ]);
    });
    (0, globals_1.test)("handles Windows CRLF line endings without leaving trailing \\r", () => {
        const raw = "order_id,store_id\r\nORD-1,DOK\r\nORD-2,MAA\r\n";
        const rows = (0, csv_1.parseCsv)(raw);
        (0, globals_1.expect)(rows).toEqual([
            { lineNumber: 2, values: { order_id: "ORD-1", store_id: "DOK" } },
            { lineNumber: 3, values: { order_id: "ORD-2", store_id: "MAA" } },
        ]);
    });
    (0, globals_1.test)("strips leading UTF-8 BOM from the first header", () => {
        const raw = "\uFEFForder_id,store_id\nORD-1,DOK";
        const rows = (0, csv_1.parseCsv)(raw);
        (0, globals_1.expect)(rows).toEqual([
            { lineNumber: 2, values: { order_id: "ORD-1", store_id: "DOK" } },
        ]);
    });
    (0, globals_1.test)("maps values by header name regardless of column order", () => {
        const raw = "store_id,product_code,order_id\nOCT,NP-1001,ORD-9";
        const rows = (0, csv_1.parseCsv)(raw);
        (0, globals_1.expect)(rows).toEqual([
            {
                lineNumber: 2,
                values: { order_id: "ORD-9", store_id: "OCT", product_code: "NP-1001" },
            },
        ]);
    });
    (0, globals_1.test)("trims surrounding whitespace from headers and cell values", () => {
        const raw = " order_id , store_id \n  ORD-1 ,  MAA  ";
        const rows = (0, csv_1.parseCsv)(raw);
        (0, globals_1.expect)(rows).toEqual([
            { lineNumber: 2, values: { order_id: "ORD-1", store_id: "MAA" } },
        ]);
    });
    (0, globals_1.test)("skips blank lines while keeping true 1-based line numbers", () => {
        const raw = "order_id,store_id\nORD-1,MAA\n\n   \nORD-2,DOK\n";
        const rows = (0, csv_1.parseCsv)(raw);
        (0, globals_1.expect)(rows).toEqual([
            { lineNumber: 2, values: { order_id: "ORD-1", store_id: "MAA" } },
            { lineNumber: 5, values: { order_id: "ORD-2", store_id: "DOK" } },
        ]);
    });
    (0, globals_1.test)("fills missing trailing columns with empty strings instead of undefined", () => {
        const raw = "order_id,store_id,quantity\nORD-1,MAA";
        const rows = (0, csv_1.parseCsv)(raw);
        (0, globals_1.expect)(rows).toEqual([
            {
                lineNumber: 2,
                values: { order_id: "ORD-1", store_id: "MAA", quantity: "" },
            },
        ]);
    });
    (0, globals_1.test)("returns an empty array for empty, whitespace-only, or header-only input", () => {
        (0, globals_1.expect)((0, csv_1.parseCsv)("")).toEqual([]);
        (0, globals_1.expect)((0, csv_1.parseCsv)("   \r\n  \n")).toEqual([]);
        (0, globals_1.expect)((0, csv_1.parseCsv)("order_id,store_id\n")).toEqual([]);
    });
});
