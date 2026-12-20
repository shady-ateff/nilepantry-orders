import { Catalogue } from "./catalogue";
import {
  CsvRow,
  PAYMENT_METHODS,
  PaymentMethod,
  RejectReason,
  ValidationResult,
} from "./types";

const MAX_LINES_PER_ORDER = 30;

/**
 * Validates Egyptian mobile numbers (11 digits starting with 010, 011, 012, or 015).
 */
export function isValidPhone(rawPhone: string): boolean {
  //01(0,1,2,5)******** length 11 number
  if (!/^01[0125]\d{8}$/.test(rawPhone)) {
    return false;
  }

  return true;
}

/**
 * Parses and validates line quantity (integer from 1 to 20 inclusive).
 * Returns the parsed integer, or null if invalid.
 */
export function parseQuantity(rawQuantity: string): number | null {
  const trimmed = rawQuantity.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  if (trimmed === "") return null;

  const parsedQuantity = Number(trimmed);
  if (!Number.isInteger(parsedQuantity)) return null;
  if (parsedQuantity < 1 || parsedQuantity > 20) return null;

  return parsedQuantity;
}

/**
 * Checks whether a value is one of the allowed payment methods.
 */
export function isValidPaymentMethod(value: string): value is PaymentMethod {
  return PAYMENT_METHODS.some((pm) => pm === value);
}

// TODO: delete this stub and import `parseDate` from "./dates" once dates.ts is ready
function parseDateStub(rawDate: string): string | null {
  return rawDate.length > 0 ? rawDate : null;
}

/**
 * Validates order CSV rows against NilePantry's 8 business rules in fixed order.
 * Instantiate one OrderValidator per input file so duplicate and 30-line state
 * stays scoped to that file only.
 */
export class OrderValidator {
  private readonly catalogue: Catalogue;
  private readonly seenLineKeys: Set<string> = new Set();
  private readonly orderLineCounts: Map<string, number> = new Map();

  constructor(catalogue: Catalogue) {
    this.catalogue = catalogue;
  }

  public validateRow(csvRow: CsvRow, sourceFileName: string): ValidationResult {
    const orderId = (csvRow.values["order_id"] ?? "").trim();
    const storeId = (csvRow.values["store_id"] ?? "").trim();
    const rawOrderedAt = (csvRow.values["ordered_at"] ?? "").trim();
    const customerArea = (csvRow.values["customer_area"] ?? "").trim();
    const customerPhone = (csvRow.values["customer_phone"] ?? "").trim();
    const productCode = (csvRow.values["product_code"] ?? "").trim();
    const rawQuantity = (csvRow.values["quantity"] ?? "").trim();
    const paymentMethod = (csvRow.values["payment_method"] ?? "").trim();

    // TODO: verify the exact order of checks 1–8 and reason names against output_format.md & types.ts

    // 1. Missing required fields
    if (
      this.hasMissingFields([
        orderId,
        storeId,
        rawOrderedAt,
        customerArea,
        customerPhone,
        productCode,
        rawQuantity,
        paymentMethod,
      ])
    ) {
      return this.reject(csvRow, sourceFileName, "missing_field");
    }

    // 2. Date format & calendar validity
    const orderedAt = parseDateStub(rawOrderedAt);
    if (orderedAt === null) {
      return this.reject(csvRow, sourceFileName, "bad_date");
    }

    // 3. Customer phone (validated only, never stored or output - PII)
    if (!isValidPhone(customerPhone)) {
      return this.reject(csvRow, sourceFileName, "bad_phone");
    }

    // 4. Quantity (integer 1..20)
    const quantity = parseQuantity(rawQuantity);
    if (quantity === null) {
      return this.reject(csvRow, sourceFileName, "bad_quantity");
    }

    // 5. Payment method (narrows paymentMethod to PaymentMethod)
    if (!isValidPaymentMethod(paymentMethod)) {
      return this.reject(csvRow, sourceFileName, "bad_payment");
    }
    // 6. Product code exists in catalogue
    if (!this.catalogue.has(productCode)) {
      return this.reject(csvRow, sourceFileName, "unknown_product");
    }

    // 7. Duplicate line within the same file
    const lineKey = this.buildDuplicateKey(orderId, productCode);
    if (this.seenLineKeys.has(lineKey)) {
      return this.reject(csvRow, sourceFileName, "duplicate_line");
    }

    // 8. Max 30 accepted lines per order within the same file
    const currentOrderLines = this.orderLineCounts.get(orderId) ?? 0;
    if (currentOrderLines >= MAX_LINES_PER_ORDER) {
      return this.reject(csvRow, sourceFileName, "too_many_lines");
    }

    // Record per-file state only after all 8 checks succeed
    this.seenLineKeys.add(lineKey);
    this.orderLineCounts.set(orderId, currentOrderLines + 1);

    return {
      ok: true,
      line: {
        orderId,
        storeId,
        orderedAt,
        customerArea,
        // customerPhone is intentionally omitted (PII)
        productCode,
        quantity,
        paymentMethod,
      },
    };
  }

  private hasMissingFields(fields: string[]): boolean {
    return fields.some((field) => field === "");
  }

  private buildDuplicateKey(orderId: string, productCode: string): string {
    // TODO: verify in output_format.md whether duplicate is (orderId + productCode) or full line
    return `${orderId}::${productCode}`;
  }

  private reject(
    csvRow: CsvRow,
    sourceFileName: string,
    reason: RejectReason,
  ): ValidationResult {
    return {
      ok: false,
      reject: {
        file: sourceFileName,
        lineNumber: csvRow.lineNumber,
        orderId: (csvRow.values["order_id"] ?? "").trim(),
        productCode: (csvRow.values["product_code"] ?? "").trim(),
        reason,
      },
    };
  }
}
