Live site: https://shady-ateff.github.io/nilepantry-orders/web/

# NilePantry Orders Platform

**Author:** Shady Atef  
**Repository:** https://github.com/shady-ateff/nilepantry-orders

---

## Repository Structure

```text
.
├── .gitignore
├── README.md
├── expected_counts.md
├── jest.config.js
├── output_format.md
├── package.json
├── package-lock.json
├── tsconfig.json
├── coverage/
├── data/
│   ├── orders_DOK_2026-11-24.csv
│   ├── orders_MAA_2026-11-24.csv
│   ├── orders_NSR_2026-11-24.csv
│   ├── orders_OCT_2026-11-24.csv
│   └── products.csv
├── docs/
│   └── NilePantry Sprint 1 - Landscape Report.pdf
├── network/
│   ├── landscape-diagram.png
│   ├── curl/
│   │   ├── 01-dns-lookup.txt
│   │   ├── 02-timing.txt
│   │   ├── 03-get-customer.txt
│   │   ├── 04-head.txt
│   │   ├── 05-post-task.txt
│   │   ├── 06-not-found.txt
│   │   └── 07-plain-http.txt
│   └── wireshark/
│       ├── 01-plain-http.png
│       ├── 02-https-tls.png
│       ├── https-to-api.pcapng
│       └── plain-http.pcapng
├── out/
│   ├── summary.json
│   └── rejects.csv
├── postman/
│   └── NilePantry API exploration.postman_collection.json
├── src/
│   └── cli/
│       ├── catalogue.ts
│       ├── csv.ts
│       ├── dates.ts
│       ├── index.ts
│       ├── order-validator.ts
│       ├── summary-builder.ts
│       └── types.ts
├── starter/
│   ├── architecture_notes.md
│   ├── brand_notes.md
│   ├── order_NP-MAA-29874.json
│   └── order_status_wireframe.txt
├── tests/
│   ├── tsconfig.json
│   └── cli/
│       ├── fixtures/
│       │   ├── orders_TST_2026-11-24.csv
│       │   └── products.csv
│       ├── catalogue.test.ts
│       ├── csv.test.ts
│       ├── dates.test.ts
│       ├── end-to-end.test.ts
│       ├── order-validator.test.ts
│       └── summary-builder.test.ts
└── web/
    ├── index.html
    └── style.css
```

## Sprint 1: Landscape, Network & Order Status Page

### Key Deliverables

- **Landscape report:** `docs/NilePantry Sprint 1 - Landscape Report.pdf`.
- **Network architecture:** `network/landscape-diagram.png`.
- **Network inspection:** `network/curl/` outputs and filtered Wireshark captures, `https-to-api.pcapng` and `plain-http.pcapng`.
- **Postman:** Collection with 9 requests, a `{{baseUrl}}` variable, and automated tests passing.
- **Order status page:** Responsive and accessible; tested at 360px, 768px, and 1280px.

### Verification & Quality Checks

- W3C Markup Validator: **0 errors**
- Chrome Lighthouse (Incognito): **Accessibility 100/100**, **Performance 97/100**, **Best Practices 100/100**, **SEO 90/100**
- WCAG 2.1 AA fixes: Pantry Orange (`#FF9800`) is placed on a dark brand-ink background for contrast above 4.5:1. Progress steps include explicit `done` / `not yet` text badges instead of color-only indicators.

### How to Run Locally

- Open `web/index.html` in a browser to view the order-status page.
- Import `postman/NilePantry API exploration.postman_collection.json` into Postman and run the collection.
- Open `network/wireshark/https-to-api.pcapng` or `network/wireshark/plain-http.pcapng` in Wireshark.

---

## Sprint 2: order file processor

A TypeScript CLI tool in `src/cli/` that reads the 4 daily dark-store CSV exports (`orders_*.csv`) and `products.csv`, validates and cleans every line, excludes customer phone numbers (PII) from all outputs, and writes `out/summary.json` and `out/rejects.csv`.

### Install, build, run and test

```bash
npm install
npm run build
npm run orders
npm test
```

Optional CLI flags:

```bash
node dist/cli/index.js --input data --out out
```

### Rules implemented

- **CSV parsing (`src/cli/csv.ts`):** Pure string/array methods (no external CSV library). Strips UTF-8 BOM, handles both `CRLF` and `LF`, skips blank lines while preserving original file line numbers, trims headers/values, and maps fields by header name (handling different column orders such as `OCT`).
- **Date parsing (`src/cli/dates.ts`):** Accepts only Format A (`YYYY-MM-DD[T ]HH:mm[:ss]`) and Format B (`DD/MM/YYYY HH:mm[:ss]`). Validates calendar dates and clock ranges manually to prevent JavaScript `Date` rollover (rejecting `31 November`, `29 February 2026`, hour `25`, minute `75`), normalizing valid values to `YYYY-MM-DDTHH:mm`.
- **8-step validation order (`src/cli/order-validator.ts`):** Enforced strictly in order so each rejected line gets exactly one reason: `missing_field` → `bad_date` → `bad_phone` → `bad_quantity` → `bad_payment` → `unknown_product` → `duplicate_line` → `too_many_lines`.
- **Per-file state (duplicates & 30-line cap):** The state tracking seen `(order_id, product_code)` pairs and accepted line counts per `order_id` lives inside each `OrderValidator` instance, and a fresh `OrderValidator` is instantiated per CSV file in `src/cli/index.ts`. This guarantees that duplicate checks and the 30-line-per-order limit apply only to earlier accepted lines within the same file, preventing cross-file leakage even when files are processed in parallel with `Promise.all`.
- **Privacy (PII):** `customer_phone` is validated (11 digits starting with `010`, `011`, `012`, or `015`) and immediately discarded; it is never stored on `OrderLine` or written to `summary.json`, `rejects.csv`, or console output.
- **Money & aggregation (`src/cli/summary-builder.ts`):** All revenue calculations are performed in integer piastres (`Math.round(price * 100)`) and converted to EGP at the end to avoid floating-point drift.

### Results vs `expected_counts.md`

| Store   | Lines Read (Actual / Expected) | Accepted      | Rejected    | Orders        | Units         | Revenue EGP (Actual / Expected) |
| ------- | ------------------------------ | ------------- | ----------- | ------------- | ------------- | ------------------------------- |
| DOK     | 84 / 84                        | 67 / 67       | 17 / 17     | 30 / 30       | 121 / 121     | 7855.00 / 7855.00               |
| MAA     | 117 / 117                      | 99 / 99       | 18 / 18     | 24 / 24       | 151 / 151     | 9804.25 / 9804.25               |
| NSR     | 98 / 98                        | 83 / 83       | 15 / 15     | 32 / 32       | 123 / 123     | 7428.00 / 7428.00               |
| OCT     | 66 / 66                        | 54 / 54       | 12 / 12     | 21 / 21       | 89 / 89       | 5356.50 / 5356.50               |
| **All** | **365 / 365**                  | **303 / 303** | **62 / 62** | **107 / 107** | **484 / 484** | **30443.75 / 30443.75**         |

### Test coverage (`npx jest --coverage`)

```text
--------------------|---------|----------|---------|---------|-----------------------
File                | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
--------------------|---------|----------|---------|---------|-----------------------
All files           |   90.07 |    81.76 |   92.15 |    90.8 |
 catalogue.ts       |     100 |    78.26 |     100 |     100 | 24-27,34
 csv.ts             |     100 |      100 |     100 |     100 |
 dates.ts           |   97.29 |    97.43 |     100 |   97.29 | 32
 index.ts           |    64.7 |    45.45 |      60 |   65.67 | 18-31,112-124,128-138
 order-validator.ts |   96.72 |       76 |     100 |     100 | 32-35,63-70,164-165
 summary-builder.ts |   98.59 |    96.66 |     100 |   98.59 | 87
 types.ts           |     100 |      100 |     100 |     100 |
--------------------|---------|----------|---------|---------|-----------------------
```

### Design decisions

1. **Integer piastres for all monetary math:** Storing product prices and summing line revenues in integer piastres eliminates IEEE-754 floating-point rounding errors (e.g., `0.1 + 0.2`) before formatting final EGP totals.
2. **Per-file `OrderValidator` instances:** Isolating duplicate and line-count state inside a per-file class instance keeps the validation logic reusable for Sprint 3's API while making parallel file processing with `Promise.all` completely safe from race conditions.
3. **Header-keyed CSV rows with preserved line numbers:** Mapping each row to `{ lineNumber, fields }` decouples validation from physical column positions (supporting `OCT`'s reordered columns) while keeping `rejects.csv` line numbers 100% faithful to the source files even when blank lines exist.

### Where AI help was used

AI assistance was used as a peer reviewer and tutor to clarify TypeScript/Node.js concepts (such as `tsconfig.json` setup for `tests/` and async `Promise.all` patterns), review edge cases against `output_format.md`, and help structure Jest end-to-end tests and documentation. All code was built, debugged, and verified locally against the starter files and `expected_counts.md`.
