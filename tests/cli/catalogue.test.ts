import { describe, expect, test } from "@jest/globals";
import { parseCsv } from "../../src/cli/csv";
import { Catalogue } from "../../src/cli/catalogue";

describe("Catalogue", () => {
  test("loads valid products, converts EGP to piastres, and supports has/get/size", () => {
    const rows = parseCsv(
      [
        "product_code,name,category,unit,price_egp",
        "NP-1001,Full-cream milk 1 L,Dairy,bottle,42.00",
        "NP-1002,Baladi bread,Bakery,pack,19.99",
        "NP-1003,Mint tea,Beverages,sachet,1.15",
      ].join("\n"),
    );

    const catalogue = new Catalogue(rows);

    expect(catalogue.size).toBe(3);
    expect(catalogue.has("NP-1001")).toBe(true);
    expect(catalogue.get("NP-1001")).toEqual({
      productCode: "NP-1001",
      name: "Full-cream milk 1 L",
      category: "Dairy",
      unit: "bottle",
      pricePiastres: 4200,
    });
    // Floating-point edge cases (19.99 * 100 and 1.15 * 100)
    expect(catalogue.get("NP-1002")?.pricePiastres).toBe(1999);
    expect(catalogue.get("NP-1003")?.pricePiastres).toBe(115);
  });

  test("returns false and undefined for unknown product codes", () => {
    const rows = parseCsv(
      "product_code,name,category,unit,price_egp\nNP-1001,Milk,Dairy,bottle,42.00",
    );
    const catalogue = new Catalogue(rows);

    expect(catalogue.has("NP-9999")).toBe(false);
    expect(catalogue.get("NP-9999")).toBeUndefined();
  });

  test("allows a free product with price 0", () => {
    const rows = parseCsv(
      "product_code,name,category,unit,price_egp\nNP-0000,Promo sample,Promo,unit,0",
    );
    const catalogue = new Catalogue(rows);

    expect(catalogue.get("NP-0000")?.pricePiastres).toBe(0);
  });

  test("throws when a required text field is missing or blank", () => {
    const rows = parseCsv(
      "product_code,name,category,unit,price_egp\nNP-1001,,Dairy,bottle,42.00",
    );

    expect(() => new Catalogue(rows)).toThrow(/line 2/i);
  });

  test("throws on empty, non-numeric, or negative prices", () => {
    const emptyPrice = parseCsv(
      "product_code,name,category,unit,price_egp\nNP-1001,Milk,Dairy,bottle,",
    );
    const badTextPrice = parseCsv(
      "product_code,name,category,unit,price_egp\nNP-1001,Milk,Dairy,bottle,42abc",
    );
    const negativePrice = parseCsv(
      "product_code,name,category,unit,price_egp\nNP-1001,Milk,Dairy,bottle,-10",
    );

    expect(() => new Catalogue(emptyPrice)).toThrow(/line 2/i);
    expect(() => new Catalogue(badTextPrice)).toThrow(/line 2/i);
    expect(() => new Catalogue(negativePrice)).toThrow(/line 2/i);
  });

  test("throws on duplicate product_code", () => {
    const rows = parseCsv(
      [
        "product_code,name,category,unit,price_egp",
        "NP-1001,Milk,Dairy,bottle,42.00",
        "NP-1001,Milk duplicate,Dairy,bottle,45.00",
      ].join("\n"),
    );

    expect(() => new Catalogue(rows)).toThrow(/Duplicate product code "NP-1001" at line 3/);
  });
});