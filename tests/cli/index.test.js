"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const fs = __importStar(require("node:fs/promises"));
const os = __importStar(require("node:os"));
const path = __importStar(require("node:path"));
const globals_1 = require("@jest/globals");
const index_1 = require("../../src/cli/index");
(0, globals_1.describe)("CLI end-to-end (24 November 2026 expected counts)", () => {
    (0, globals_1.test)("matches every store metric, reject reason, top 5 products, and output files", async () => {
        const dataDir = path.resolve(process.cwd(), "data");
        const tmpOutDir = await fs.mkdtemp(path.join(os.tmpdir(), "nilepantry-"));
        try {
            const { summary, rejects } = await (0, index_1.run)(dataDir, tmpOutDir);
            // 1. Overall totals
            (0, globals_1.expect)(summary.totals).toEqual({
                linesRead: 365,
                linesAccepted: 303,
                linesRejected: 62,
                orders: 107,
                units: 484,
                revenueEgp: 30443.75,
            });
            // 2. Overall rejects by reason
            (0, globals_1.expect)(summary.rejectsByReason).toEqual({
                missing_field: 9,
                bad_date: 11,
                bad_phone: 8,
                bad_quantity: 8,
                bad_payment: 4,
                unknown_product: 9,
                duplicate_line: 11,
                too_many_lines: 2,
            });
            // 3. Per-store metrics & rejects
            (0, globals_1.expect)(summary.stores).toEqual([
                {
                    storeId: "DOK",
                    file: "orders_DOK_2026-11-24.csv",
                    linesRead: 84,
                    linesAccepted: 67,
                    linesRejected: 17,
                    rejectsByReason: {
                        missing_field: 3,
                        bad_date: 3,
                        bad_phone: 2,
                        bad_quantity: 2,
                        bad_payment: 1,
                        unknown_product: 2,
                        duplicate_line: 4,
                        too_many_lines: 0,
                    },
                    orders: 30,
                    units: 121,
                    revenueEgp: 7855,
                    firstOrderAt: "2026-11-24T09:02",
                    lastOrderAt: "2026-11-24T22:08",
                },
                {
                    storeId: "MAA",
                    file: "orders_MAA_2026-11-24.csv",
                    linesRead: 117,
                    linesAccepted: 99,
                    linesRejected: 18,
                    rejectsByReason: {
                        missing_field: 3,
                        bad_date: 2,
                        bad_phone: 2,
                        bad_quantity: 2,
                        bad_payment: 1,
                        unknown_product: 3,
                        duplicate_line: 3,
                        too_many_lines: 2,
                    },
                    orders: 24,
                    units: 151,
                    revenueEgp: 9804.25,
                    firstOrderAt: "2026-11-24T08:00",
                    lastOrderAt: "2026-11-24T23:43",
                },
                {
                    storeId: "NSR",
                    file: "orders_NSR_2026-11-24.csv",
                    linesRead: 98,
                    linesAccepted: 83,
                    linesRejected: 15,
                    rejectsByReason: {
                        missing_field: 2,
                        bad_date: 4,
                        bad_phone: 2,
                        bad_quantity: 2,
                        bad_payment: 1,
                        unknown_product: 2,
                        duplicate_line: 2,
                        too_many_lines: 0,
                    },
                    orders: 32,
                    units: 123,
                    revenueEgp: 7428,
                    firstOrderAt: "2026-11-24T08:21",
                    lastOrderAt: "2026-11-24T23:25",
                },
                {
                    storeId: "OCT",
                    file: "orders_OCT_2026-11-24.csv",
                    linesRead: 66,
                    linesAccepted: 54,
                    linesRejected: 12,
                    rejectsByReason: {
                        missing_field: 1,
                        bad_date: 2,
                        bad_phone: 2,
                        bad_quantity: 2,
                        bad_payment: 1,
                        unknown_product: 2,
                        duplicate_line: 2,
                        too_many_lines: 0,
                    },
                    orders: 21,
                    units: 89,
                    revenueEgp: 5356.5,
                    firstOrderAt: "2026-11-24T09:47",
                    lastOrderAt: "2026-11-24T22:10",
                },
            ]);
            // 4. All 45 products sold + Top 5 by revenue
            (0, globals_1.expect)(summary.products).toHaveLength(45);
            (0, globals_1.expect)(summary.products.slice(0, 5)).toEqual([
                {
                    productCode: "NP-1041",
                    name: "Laundry powder 2.5 kg",
                    category: "Cleaning",
                    units: 19,
                    revenueEgp: 3591,
                    unitsByStore: { DOK: 6, MAA: 8, NSR: 2, OCT: 3 },
                },
                {
                    productCode: "NP-1009",
                    name: "White eggs tray of 30",
                    category: "Dairy",
                    units: 10,
                    revenueEgp: 2100,
                    unitsByStore: { DOK: 4, MAA: 5, NSR: 1, OCT: 0 },
                },
                {
                    productCode: "NP-1039",
                    name: "Whole chicken 1.2 kg",
                    category: "Meat and poultry",
                    units: 10,
                    revenueEgp: 1980,
                    unitsByStore: { DOK: 1, MAA: 2, NSR: 4, OCT: 3 },
                },
                {
                    productCode: "NP-1027",
                    name: "Sunflower oil 1.5 L",
                    category: "Pantry",
                    units: 14,
                    revenueEgp: 1890,
                    unitsByStore: { DOK: 0, MAA: 3, NSR: 6, OCT: 5 },
                },
                {
                    productCode: "NP-1031",
                    name: "Instant coffee 100 g",
                    category: "Pantry",
                    units: 9,
                    revenueEgp: 1485,
                    unitsByStore: { DOK: 0, MAA: 4, NSR: 3, OCT: 2 },
                },
            ]);
            // 5. Files written on disk & rejects count
            (0, globals_1.expect)(rejects).toHaveLength(62);
            const summaryJson = await fs.readFile(path.join(tmpOutDir, "summary.json"), "utf-8");
            const rejectsCsv = await fs.readFile(path.join(tmpOutDir, "rejects.csv"), "utf-8");
            (0, globals_1.expect)(JSON.parse(summaryJson).totals).toEqual(summary.totals);
            (0, globals_1.expect)(rejectsCsv.trim().split("\n")).toHaveLength(63); // 1 header + 62 rejects
            (0, globals_1.expect)(summaryJson).not.toMatch(/01[0125]\d{8}/);
            (0, globals_1.expect)(rejectsCsv).not.toMatch(/01[0125]\d{8}/);
            (0, globals_1.expect)(summaryJson).not.toContain("customerPhone");
        }
        finally {
            await fs.rm(tmpOutDir, { recursive: true, force: true });
        }
    });
});
