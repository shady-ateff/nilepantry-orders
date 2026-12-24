import { CsvRow, Product } from "./types";

/**
 * Read-only in-memory lookup store for products parsed from `products.csv`.
 *
 * Validates every row eagerly during construction (fail-fast) so downstream
 * pipeline stages can rely on clean product data and O(1) lookups by code.
 */
export class Catalogue {
  private readonly products: Map<string, Product> = new Map();

  /**
   * Builds a validated product catalogue from parsed CSV rows.
   *
   * @param rows - Parsed rows from `products.csv` produced by `parseCsv`.
   * @throws {Error} If any row has missing required fields, an invalid/negative price,
   *                 or a duplicate `product_code`.
   */
  constructor(rows: CsvRow[]) {
    for (const row of rows) {
      const { values, lineNumber } = row;

      // Extract and trim required text fields
      const productCode = (values["product_code"] ?? "").trim();
      const name = (values["name"] ?? "").trim();
      const category = (values["category"] ?? "").trim();
      const unit = (values["unit"] ?? "").trim();

      if (!productCode || !name || !category || !unit) {
        throw new Error(`Missing required product field at line ${lineNumber}`);
      }

      // Parse price in EGP (Number("") evaluates to 0, so check empty explicitly)
      const rawPrice = (values["price_egp"] ?? "").trim();
      const priceEgp = Number(rawPrice);

      if (rawPrice === "" || !Number.isFinite(priceEgp) || priceEgp < 0) {
        throw new Error(
          `Invalid product price "${rawPrice}" at line ${lineNumber}`,
        );
      }

      // Store price as integer piastres to avoid floating-point rounding drift
      const pricePiastres = Math.round(priceEgp * 100);

      // Fail fast on duplicates instead of silently overwriting earlier entries
      if (this.products.has(productCode)) {
        throw new Error(
          `Duplicate product code "${productCode}" at line ${lineNumber}`,
        );
      }

      this.products.set(productCode, {
        productCode,
        name,
        category,
        unit,
        pricePiastres,
      });
    }
  }

  /**
   * Checks whether a product exists in the catalogue.
   *
   * @param productCode - The unique product code (e.g., `"NP-1001"`).
   * @returns `true` if the product code is registered, otherwise `false`.
   */
  public has(productCode: string): boolean {
    return this.products.has(productCode);
  }

  /**
   * Retrieves a product's details by its code.
   *
   * @param productCode - The unique product code (e.g., `"NP-1001"`).
   * @returns The matching `Product`, or `undefined` if not found.
   */
  public get(productCode: string): Product | undefined {
    return this.products.get(productCode);
  }

  /**
   * Total number of unique products loaded in the catalogue.
   */
  public get size(): number {
    return this.products.size;
  }

  public priceOf(productCode: string): number | undefined {
    return this.products.get(productCode)?.pricePiastres;
  }
}
