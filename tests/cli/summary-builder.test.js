"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const globals_1 = require("@jest/globals");
const csv_1 = require("../../src/cli/csv");
const catalogue_1 = require("../../src/cli/catalogue");
const summary_builder_1 = require("../../src/cli/summary-builder");
function makeCatalogue() {
    const csv = [
        "product_code,name,category,unit,price_egp",
        "NP-1001,Milk 1L,Dairy,bottle,45.50",
        "NP-1002,Bread,Bakery,pack,10.10",
        "NP-1003,Cheese,Dairy,pack,20.20",
    ].join("\n");
    return new catalogue_1.Catalogue((0, csv_1.parseCsv)(csv));
}
(0, globals_1.describe)("SummaryBuilder", () => {
    (0, globals_1.test)("aggregates revenue in piastres, sorts stores/products, and fills 0s in unitsByStore", () => {
        const builder = new summary_builder_1.SummaryBuilder(makeCatalogue());
        const maaLines = [
            {
                orderId: "NP-MAA-1",
                storeId: "MAA",
                orderedAt: "2026-11-24T10:30",
                customerArea: "Maadi",
                productCode: "NP-1002", // 10.10 * 1 = 10.10
                quantity: 1,
                paymentMethod: "cash",
            },
            {
                orderId: "NP-MAA-1",
                storeId: "MAA",
                orderedAt: "2026-11-24T09:00",
                customerArea: "Maadi",
                productCode: "NP-1003", // 20.20 * 1 = 20.20 (tests 10.10 + 20.20 = 30.30 exact)
                quantity: 1,
                paymentMethod: "cash",
            },
        ];
        const dokLines = [
            {
                orderId: "NP-DOK-1",
                storeId: "DOK",
                orderedAt: "2026-11-24T08:15",
                customerArea: "Dokki",
                productCode: "NP-1001", // 45.50 * 2 = 91.00
                quantity: 2,
                paymentMethod: "card",
            },
        ];
        const maaRejects = [
            { file: "orders_MAA.csv", lineNumber: 12, orderId: "O2", productCode: "NP-1001", reason: "bad_date" },
            { file: "orders_MAA.csv", lineNumber: 4, orderId: "O1", productCode: "NP-1001", reason: "bad_phone" },
        ];
        const dokRejects = [
            { file: "orders_DOK.csv", lineNumber: 9, orderId: "O3", productCode: "NP-9999", reason: "unknown_product" },
        ];
        // Add MAA before DOK to verify alphabetical sorting
        builder.addFileResult("MAA", "orders_MAA.csv", maaLines, maaRejects);
        builder.addFileResult("DOK", "orders_DOK.csv", dokLines, dokRejects);
        const summary = builder.build();
        // Stores & inputFiles sorted A-Z
        (0, globals_1.expect)(summary.inputFiles).toEqual(["orders_DOK.csv", "orders_MAA.csv"]);
        (0, globals_1.expect)(summary.stores.map((s) => s.storeId)).toEqual(["DOK", "MAA"]);
        // Exact floating-point safe totals (91.00 + 30.30 = 121.30)
        (0, globals_1.expect)(summary.totals).toEqual({
            linesRead: 6,
            linesAccepted: 3,
            linesRejected: 3,
            orders: 2,
            units: 4,
            revenueEgp: 121.3,
        });
        // Store timestamps (min/max string comparison)
        const maaStore = summary.stores.find((s) => s.storeId === "MAA");
        (0, globals_1.expect)(maaStore.firstOrderAt).toBe("2026-11-24T09:00");
        (0, globals_1.expect)(maaStore.lastOrderAt).toBe("2026-11-24T10:30");
        // All 8 reject reasons exist even when 0
        (0, globals_1.expect)(summary.rejectsByReason).toEqual({
            missing_field: 0,
            bad_date: 1,
            bad_phone: 1,
            bad_quantity: 0,
            bad_payment: 0,
            unknown_product: 1,
            duplicate_line: 0,
            too_many_lines: 0,
        });
        // Products sorted by revenue DESC, with 0 for stores that didn't sell them
        (0, globals_1.expect)(summary.products.map((p) => p.productCode)).toEqual([
            "NP-1001", // 91.00
            "NP-1003", // 20.20
            "NP-1002", // 10.10
        ]);
        (0, globals_1.expect)(summary.products[0].unitsByStore).toEqual({ DOK: 2, MAA: 0 });
        (0, globals_1.expect)(summary.products[1].unitsByStore).toEqual({ DOK: 0, MAA: 1 });
        // Rejects sorted by file A-Z, then lineNumber ASC
        (0, globals_1.expect)(builder.getSortedRejects().map((r) => `${r.file}:${r.lineNumber}`)).toEqual(["orders_DOK.csv:9", "orders_MAA.csv:4", "orders_MAA.csv:12"]);
    });
    (0, globals_1.test)("accumulates same product across multiple lines and multiple stores", () => {
        const builder = new summary_builder_1.SummaryBuilder(makeCatalogue());
        builder.addFileResult("DOK", "orders_DOK.csv", [
            {
                orderId: "O1",
                storeId: "DOK",
                orderedAt: "2026-11-24T09:00",
                customerArea: "Dokki",
                productCode: "NP-1002", // 10.10 * 2 = 20.20
                quantity: 2,
                paymentMethod: "cash",
            },
            {
                orderId: "O2",
                storeId: "DOK",
                orderedAt: "2026-11-24T10:00",
                customerArea: "Dokki",
                productCode: "NP-1002", // 10.10 * 3 = 30.30
                quantity: 3,
                paymentMethod: "card",
            },
        ], []);
        builder.addFileResult("MAA", "orders_MAA.csv", [
            {
                orderId: "O3",
                storeId: "MAA",
                orderedAt: "2026-11-24T11:00",
                customerArea: "Maadi",
                productCode: "NP-1002", // 10.10 * 4 = 40.40
                quantity: 4,
                paymentMethod: "wallet",
            },
        ], []);
        const summary = builder.build();
        (0, globals_1.expect)(summary.products).toHaveLength(1);
        (0, globals_1.expect)(summary.products[0].units).toBe(9);
        (0, globals_1.expect)(summary.products[0].revenueEgp).toBe(90.9);
        (0, globals_1.expect)(summary.products[0].unitsByStore).toEqual({ DOK: 5, MAA: 4 });
    });
    (0, globals_1.test)("breaks product revenue ties by productCode ASC and omits unsold products", () => {
        const builder = new summary_builder_1.SummaryBuilder(makeCatalogue());
        // NP-1002 (2 * 10.10 = 20.20) ties with NP-1003 (1 * 20.20 = 20.20)
        // NP-1001 is unsold and must NOT appear in summary.products
        builder.addFileResult("DOK", "orders_DOK.csv", [
            {
                orderId: "O1",
                storeId: "DOK",
                orderedAt: "2026-11-24T09:00",
                customerArea: "Dokki",
                productCode: "NP-1003",
                quantity: 1,
                paymentMethod: "cash",
            },
            {
                orderId: "O1",
                storeId: "DOK",
                orderedAt: "2026-11-24T09:00",
                customerArea: "Dokki",
                productCode: "NP-1002",
                quantity: 2,
                paymentMethod: "cash",
            },
        ], []);
        const summary = builder.build();
        (0, globals_1.expect)(summary.products.map((p) => p.productCode)).toEqual([
            "NP-1002",
            "NP-1003",
        ]);
    });
    (0, globals_1.test)("handles a store with zero accepted lines (all rejected)", () => {
        const builder = new summary_builder_1.SummaryBuilder(makeCatalogue());
        builder.addFileResult("OCT", "orders_OCT.csv", [], [
            {
                file: "orders_OCT.csv",
                lineNumber: 2,
                orderId: "O1",
                productCode: "NP-1001",
                reason: "bad_date",
            },
        ]);
        const summary = builder.build();
        (0, globals_1.expect)(summary.stores).toHaveLength(1);
        (0, globals_1.expect)(summary.stores[0]).toMatchObject({
            storeId: "OCT",
            linesRead: 1,
            linesAccepted: 0,
            linesRejected: 1,
            orders: 0,
            units: 0,
            revenueEgp: 0,
            firstOrderAt: "",
            lastOrderAt: "",
        });
        (0, globals_1.expect)(summary.products).toEqual([]);
    });
    (0, globals_1.test)("throws if an accepted line references a product missing from catalogue", () => {
        const builder = new summary_builder_1.SummaryBuilder(makeCatalogue());
        (0, globals_1.expect)(() => builder.addFileResult("DOK", "orders_DOK.csv", [
            {
                orderId: "O1",
                storeId: "DOK",
                orderedAt: "2026-11-24T09:00",
                customerArea: "Dokki",
                productCode: "NP-9999",
                quantity: 1,
                paymentMethod: "cash",
            },
        ], [])).toThrow("NP-9999");
    });
});
