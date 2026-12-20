/**
 * Notes for reference:
 * - `export`: Everything in a TS/JS file (types, consts, functions, classes) is private
 *   to that file by default. `export` makes it accessible to other files via `import`.
 * - Pure Union Type (`export type PaymentMethod = "cash" | "card" | "wallet"`):
 *   Exists at compile-time only (erased after build), so you can't loop over it or validate
 *   against it at runtime.
 * - `as const` array + derived type:
 *   Gives us a real runtime array (to loop/validate) AND extracts the exact union type from
 *   the same source (Single Source of Truth).
 * - Why `as const`: `const` alone allows array mutations, so TS widens it to `string[]`.
 *   `as const` makes it readonly at compile-time and preserves the exact string literals.
 */

export const PAYMENT_METHODS = ["cash", "card", "wallet"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const REJECT_REASONS = [
  "missing_field",
  "bad_date",
  "bad_phone",
  "bad_quantity",
  "bad_payment",
  "unknown_product",
  "duplicate_line",
  "too_many_lines",
] as const;
export type RejectReason = (typeof REJECT_REASONS)[number];

export interface Product {
  productCode: string;
  name: string;
  category: string;
  unit: string;
  pricePiastres: number;
}
export interface OrderLine {
  orderId: string;
  storeId: string;
  orderedAt: string; //not Date in javascript because it retrive the device timezone (not restrict for cairo)
  customerArea: string;
  // customerPhone:string, we wil not use phone numbers due to security (PII)
  productCode: string;
  quantity: number;
  paymentMethod: PaymentMethod;
}
export interface CsvRow {
  lineNumber: number;
  values: Record<string, string>; // {Col name : field value}
}

export interface Reject {
  file: string;
  lineNumber: number;
  orderId: string;
  productCode: string;
  reason: RejectReason;
}

export type ValidationResult =
  | { ok: true; line: OrderLine }
  | { ok: false; reject: Reject };

export interface TotalsLineReaded {
  linesRead: number;
  linesAccepted: number;
  linesRejected: number;
  orders: number;
  units: number;
  revenueEgp: number;
}
// export interface RejectsByReason {
//   missing_field: number;
//   bad_date: number;
//   bad_phone: number;
//   bad_quantity: number;
//   bad_payment: number;
//   unknown_product: number;
//   duplicate_line: number;
//   too_many_lines: number;
// } //used Record<RejectReason , number> instead to reduce redundence of Reject Reason

export interface StoreSummary {
  storeId: string;
  file: string;
  linesRead: number;
  linesAccepted: number;
  linesRejected: number;
  rejectsByReason: Record<RejectReason , number>;
  orders: number;
  units: number;
  revenueEgp: number;
  firstOrderAt: string;
  lastOrderAt: string;
}

export interface ProductSummary {
  productCode: string;
  name: string;
  category: string;
  units: number;
  revenueEgp: number;
  unitsByStore: Record<string,number> //Not Map cause Map can't convert to JSON

}
export interface Summary {
  generatedAt: string;
  inputFiles: string[];
  totals: TotalsLineReaded;
  rejectsByReason: Record<RejectReason , number>;
  stores: StoreSummary[];
  products:ProductSummary[]
}
