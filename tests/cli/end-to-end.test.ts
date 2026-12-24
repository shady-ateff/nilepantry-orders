import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, expect, test } from "@jest/globals";
import { run } from "../../src/cli/index";

describe("CLI end-to-end (24 November 2026 expected counts)", () => {
  test("matches every store metric, reject reason, top 5 products, and output files", async () => {
    const dataDir = path.resolve(process.cwd(), "data");
    const tmpOutDir = await fs.mkdtemp(path.join(os.tmpdir(), "nilepantry-"));

    try {
      const { summary, rejects } = await run(dataDir, tmpOutDir);

      // 1. Overall totals
      expect(summary.totals).toEqual({
        linesRead: 365,
        linesAccepted: 303,
        linesRejected: 62,
        orders: 107,
        units: 484,
        revenueEgp: 30443.75,
      });

      // 2. Overall rejects by reason
      expect(summary.rejectsByReason).toEqual({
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
      expect(summary.stores).toEqual([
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
      expect(summary.products).toHaveLength(45);
      expect(summary.products.slice(0, 5)).toEqual([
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
      expect(rejects).toHaveLength(62);
      const summaryJson = await fs.readFile(
        path.join(tmpOutDir, "summary.json"),
        "utf-8",
      );
      const rejectsCsv = await fs.readFile(
        path.join(tmpOutDir, "rejects.csv"),
        "utf-8",
      );

      expect(JSON.parse(summaryJson).totals).toEqual(summary.totals);
      expect(rejectsCsv.trim().split("\n")).toHaveLength(63); // 1 header + 62 rejects
      expect(rejectsCsv.split("\n")[0]).toBe(
        "file,line,order_id,product_code,reason",
      );
      expect(summaryJson).not.toMatch(/01[0125]\d{8}/);
      expect(rejectsCsv).not.toMatch(/01[0125]\d{8}/);
      expect(summaryJson).not.toContain("customerPhone");
    } finally {
      await fs.rm(tmpOutDir, { recursive: true, force: true });
    }
  });
  test("processes small fixture folder in tests/cli/fixtures/", async () => {
    const fixturesDir = path.resolve(process.cwd(), "tests/cli/fixtures");
    const tmpOutDir = await fs.mkdtemp(
      path.join(os.tmpdir(), "nilepantry-fix-"),
    );

    try {
      const { summary, rejects } = await run(fixturesDir, tmpOutDir);

      expect(summary.totals).toEqual({
        linesRead: 7,
        linesAccepted: 3,
        linesRejected: 4,
        orders: 2,
        units: 6,
        revenueEgp: 172.5, // (2*42) + (3*15.5) + (1*42)
      });
      expect(rejects.map((r) => r.reason)).toEqual([
        "bad_date",
        "bad_phone",
        "unknown_product",
        "duplicate_line",
      ]);
    } finally {
      await fs.rm(tmpOutDir, { recursive: true, force: true });
    }
  });
});

describe("CLI error handling", () => {
  test("throws when input folder does not exist", async () => {
    const missingDir = path.join(os.tmpdir(), "nilepantry-does-not-exist-12345");
    const tmpOutDir = await fs.mkdtemp(path.join(os.tmpdir(), "nilepantry-out-"));

    try {
      await expect(run(missingDir, tmpOutDir)).rejects.toThrow(
        "Input folder not found",
      );
    } finally {
      await fs.rm(tmpOutDir, { recursive: true, force: true });
    }
  });

  test("throws when products.csv is missing", async () => {
    const tmpInDir = await fs.mkdtemp(path.join(os.tmpdir(), "nilepantry-in-"));
    const tmpOutDir = await fs.mkdtemp(path.join(os.tmpdir(), "nilepantry-out-"));

    try {
      await expect(run(tmpInDir, tmpOutDir)).rejects.toThrow(
        "Missing products.csv",
      );
    } finally {
      await fs.rm(tmpInDir, { recursive: true, force: true });
      await fs.rm(tmpOutDir, { recursive: true, force: true });
    }
  });

  test("throws when no orders_*.csv files exist", async () => {
    const tmpInDir = await fs.mkdtemp(path.join(os.tmpdir(), "nilepantry-in-"));
    const tmpOutDir = await fs.mkdtemp(path.join(os.tmpdir(), "nilepantry-out-"));

    try {
      await fs.writeFile(
        path.join(tmpInDir, "products.csv"),
        "product_code,name,category,unit,price_egp\n",
        "utf-8",
      );
      await expect(run(tmpInDir, tmpOutDir)).rejects.toThrow(
        "No orders_*.csv files found",
      );
    } finally {
      await fs.rm(tmpInDir, { recursive: true, force: true });
      await fs.rm(tmpOutDir, { recursive: true, force: true });
    }
  });
});