"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const globals_1 = require("@jest/globals");
const csv_1 = require("../../src/cli/csv");
const catalogue_1 = require("../../src/cli/catalogue");
(0, globals_1.describe)("Catalogue", () => {
    (0, globals_1.test)("loads valid products, converts EGP to piastres, and supports has/get/size", () => {
        const rows = (0, csv_1.parseCsv)([
            "product_code,name,category,unit,price_egp",
            "NP-1001,Full-cream milk 1 L,Dairy,bottle,42.00",
            "NP-1002,Baladi bread,Bakery,pack,19.99",
            "NP-1003,Mint tea,Beverages,sachet,1.15",
        ].join("\n"));
        const catalogue = new catalogue_1.Catalogue(rows);
        (0, globals_1.expect)(catalogue.size).toBe(3);
        (0, globals_1.expect)(catalogue.has("NP-1001")).toBe(true);
        (0, globals_1.expect)(catalogue.get("NP-1001")).toEqual({
            productCode: "NP-1001",
            name: "Full-cream milk 1 L",
            category: "Dairy",
            unit: "bottle",
            pricePiastres: 4200,
        });
        // Floating-point edge cases (19.99 * 100 and 1.15 * 100)
        (0, globals_1.expect)(catalogue.get("NP-1002")?.pricePiastres).toBe(1999);
        (0, globals_1.expect)(catalogue.get("NP-1003")?.pricePiastres).toBe(115);
    });
    (0, globals_1.test)("returns false and undefined for unknown product codes", () => {
        const rows = (0, csv_1.parseCsv)("product_code,name,category,unit,price_egp\nNP-1001,Milk,Dairy,bottle,42.00");
        const catalogue = new catalogue_1.Catalogue(rows);
        (0, globals_1.expect)(catalogue.has("NP-9999")).toBe(false);
        (0, globals_1.expect)(catalogue.get("NP-9999")).toBeUndefined();
    });
    (0, globals_1.test)("allows a free product with price 0", () => {
        const rows = (0, csv_1.parseCsv)("product_code,name,category,unit,price_egp\nNP-0000,Promo sample,Promo,unit,0");
        const catalogue = new catalogue_1.Catalogue(rows);
        (0, globals_1.expect)(catalogue.get("NP-0000")?.pricePiastres).toBe(0);
    });
    (0, globals_1.test)("throws when a required text field is missing or blank", () => {
        const rows = (0, csv_1.parseCsv)("product_code,name,category,unit,price_egp\nNP-1001,,Dairy,bottle,42.00");
        (0, globals_1.expect)(() => new catalogue_1.Catalogue(rows)).toThrow(/line 2/i);
    });
    (0, globals_1.test)("throws on empty, non-numeric, or negative prices", () => {
        const emptyPrice = (0, csv_1.parseCsv)("product_code,name,category,unit,price_egp\nNP-1001,Milk,Dairy,bottle,");
        const badTextPrice = (0, csv_1.parseCsv)("product_code,name,category,unit,price_egp\nNP-1001,Milk,Dairy,bottle,42abc");
        const negativePrice = (0, csv_1.parseCsv)("product_code,name,category,unit,price_egp\nNP-1001,Milk,Dairy,bottle,-10");
        (0, globals_1.expect)(() => new catalogue_1.Catalogue(emptyPrice)).toThrow(/line 2/i);
        (0, globals_1.expect)(() => new catalogue_1.Catalogue(badTextPrice)).toThrow(/line 2/i);
        (0, globals_1.expect)(() => new catalogue_1.Catalogue(negativePrice)).toThrow(/line 2/i);
    });
    (0, globals_1.test)("throws on duplicate product_code", () => {
        const rows = (0, csv_1.parseCsv)([
            "product_code,name,category,unit,price_egp",
            "NP-1001,Milk,Dairy,bottle,42.00",
            "NP-1001,Milk duplicate,Dairy,bottle,45.00",
        ].join("\n"));
        (0, globals_1.expect)(() => new catalogue_1.Catalogue(rows)).toThrow(/Duplicate product code "NP-1001" at line 3/);
    });
});
