import { describe, expect, test } from "@jest/globals";
import { parseCsv } from "../../src/cli/csv";
import { Catalogue } from "../../src/cli/catalogue";
import {
  OrderValidator,
  isValidPaymentMethod,
  isValidPhone,
  parseQuantity,
} from "../../src/cli/order-validator";
import { CsvRow } from "../../src/cli/types";

function makeCatalogue(count = 35): Catalogue {
  const lines = ["product_code,name,category,unit,price_egp"];
  for (let i = 1; i <= count; i++) {
    const code = `NP-${String(1000 + i)}`;
    lines.push(`${code},Product ${i},Grocery,unit,10.00`);
  }
  return new Catalogue(parseCsv(lines.join("\n")));
}

function makeRow(
  overrides: Partial<Record<string, string>> = {},
  lineNumber = 2,
): CsvRow {
  return {
    lineNumber,
    values: {
      order_id: "NP-DOK-1001",
      store_id: "DOK",
      ordered_at: "2026-11-24 09:15",
      customer_area: "Dokki",
      customer_phone: "01012345678",
      product_code: "NP-1001",
      quantity: "2",
      payment_method: "cash",
      ...overrides,
    },
  };
}

describe("standalone validation helpers", () => {
  test("isValidPhone accepts valid Egyptian mobiles and rejects spaces/+20/wrong prefix", () => {
    expect(isValidPhone("01012345678")).toBe(true);
    expect(isValidPhone("01112345678")).toBe(true);
    expect(isValidPhone("01212345678")).toBe(true);
    expect(isValidPhone("01512345678")).toBe(true);

    expect(isValidPhone("+201012345678")).toBe(false);
    expect(isValidPhone("010 1234 5678")).toBe(false);
    expect(isValidPhone("01312345678")).toBe(false);
    expect(isValidPhone("1012345678")).toBe(false); // missing leading 0
  });

  test("parseQuantity accepts integers 1..20 only", () => {
    expect(parseQuantity("1")).toBe(1);
    expect(parseQuantity("20")).toBe(20);

    expect(parseQuantity("0")).toBeNull();
    expect(parseQuantity("-2")).toBeNull();
    expect(parseQuantity("21")).toBeNull();
    expect(parseQuantity("1.5")).toBeNull();
    expect(parseQuantity("two")).toBeNull();
    expect(parseQuantity("+5")).toBeNull();
  });

  test("isValidPaymentMethod accepts lowercase cash, card, wallet only", () => {
    expect(isValidPaymentMethod("cash")).toBe(true);
    expect(isValidPaymentMethod("card")).toBe(true);
    expect(isValidPaymentMethod("wallet")).toBe(true);

    expect(isValidPaymentMethod("COD")).toBe(false);
    expect(isValidPaymentMethod("Cash")).toBe(false);
  });
});

describe("OrderValidator", () => {
  const file = "orders_DOK_2026-11-24.csv";

  test("accepts a valid row, normalises date, and excludes customer phone (PII)", () => {
    const validator = new OrderValidator(makeCatalogue());
    const result = validator.validateRow(
      makeRow({ ordered_at: "24/11/2026 09:15" }),
      file,
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.line).toEqual({
        orderId: "NP-DOK-1001",
        storeId: "DOK",
        orderedAt: "2026-11-24T09:15",
        customerArea: "Dokki",
        productCode: "NP-1001",
        quantity: 2,
        paymentMethod: "cash",
      });
      expect(JSON.stringify(result.line)).not.toContain("01012345678");
    }
  });

  test("applies checks 1 to 6 individually with exact reason codes", () => {
    const validator = new OrderValidator(makeCatalogue());

    const cases: Array<[Partial<Record<string, string>>, string]> = [
      [{ order_id: "" }, "missing_field"],
      [{ ordered_at: "31/11/2026 09:15" }, "bad_date"],
      [{ customer_phone: "+201012345678" }, "bad_phone"],
      [{ quantity: "25" }, "bad_quantity"],
      [{ payment_method: "COD" }, "bad_payment"],
      [{ product_code: "NP-9999" }, "unknown_product"],
    ];

    for (const [overrides, expectedReason] of cases) {
      const result = validator.validateRow(makeRow(overrides), file);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.reject.reason).toBe(expectedReason);
        expect(JSON.stringify(result.reject)).not.toContain("01012345678");
      }
    }
  });

  test("enforces fixed check priority order when multiple rules fail", () => {
    const validator = new OrderValidator(makeCatalogue());

    // Bad date + negative quantity -> must be bad_date (check 2 before check 4)
    const r1 = validator.validateRow(
      makeRow({ ordered_at: "2026-02-29 10:00", quantity: "-2" }),
      file,
    );
    expect(r1.ok).toBe(false);
    if (!r1.ok) expect(r1.reject.reason).toBe("bad_date");

    // Bad payment + unknown product -> must be bad_payment (check 5 before check 6)
    const r2 = validator.validateRow(
      makeRow({ payment_method: "crypto", product_code: "NP-9999" }),
      file,
    );
    expect(r2.ok).toBe(false);
    if (!r2.ok) expect(r2.reject.reason).toBe("bad_payment");
  });

  test("rejects duplicate (order_id, product_code) even with different quantity, but ignores rejected rows", () => {
    const validator = new OrderValidator(makeCatalogue());

    // First row fails bad_quantity -> must NOT poison duplicate tracking
    const rejectedFirst = validator.validateRow(makeRow({ quantity: "0" }, 2), file);
    expect(rejectedFirst.ok).toBe(false);

    // Valid row with same order_id + product_code should be accepted
    const accepted = validator.validateRow(makeRow({ quantity: "2" }, 3), file);
    expect(accepted.ok).toBe(true);

    // Repeated order_id + product_code with different quantity -> duplicate_line
    const dup = validator.validateRow(makeRow({ quantity: "5" }, 4), file);
    expect(dup.ok).toBe(false);
    if (!dup.ok) {
      expect(dup.reject.reason).toBe("duplicate_line");
      expect(dup.reject.lineNumber).toBe(4);
    }
  });

  test("enforces max 30 accepted lines per order within a single file", () => {
    const validator = new OrderValidator(makeCatalogue(35));

    for (let i = 1; i <= 30; i++) {
      const res = validator.validateRow(
        makeRow({ product_code: `NP-${1000 + i}` }, i + 1),
        file,
      );
      expect(res.ok).toBe(true);
    }

    const line31 = validator.validateRow(
      makeRow({ product_code: "NP-1031" }, 32),
      file,
    );
    expect(line31.ok).toBe(false);
    if (!line31.ok) expect(line31.reject.reason).toBe("too_many_lines");

    // A separate validator instance (another file) starts with clean state
    const otherFileValidator = new OrderValidator(makeCatalogue(35));
    const otherFileRes = otherFileValidator.validateRow(
      makeRow({ product_code: "NP-1001" }, 2),
      "orders_MAA_2026-11-24.csv",
    );
    expect(otherFileRes.ok).toBe(true);
  });
});