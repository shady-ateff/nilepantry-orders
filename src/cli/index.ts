import * as fs from "node:fs/promises";
import * as path from "node:path";
import { parseCsv } from "./csv";
import { Catalogue } from "./catalogue";
import { OrderValidator } from "./order-validator";
import { SummaryBuilder } from "./summary-builder";
import { OrderLine, Reject, Summary } from "./types";

function formatRejectsCsv(rejects: Reject[]): string {
  const header = "file,line_number,order_id,product_code,reason";
  const lines = rejects.map(
    (r) => `${r.file},${r.lineNumber},${r.orderId},${r.productCode},${r.reason}`,
  );
  return [header, ...lines].join("\n") + "\n";
}

function parseArgs(argv: string[]): { inputDir: string; outDir: string } {
  let inputDir = "data";
  let outDir = "out";

  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--input" && argv[i + 1]) {
      inputDir = argv[i + 1];
      i++;
    } else if (argv[i] === "--out" && argv[i + 1]) {
      outDir = argv[i + 1];
      i++;
    }
  }

  return {
    inputDir: path.resolve(process.cwd(), inputDir),
    outDir: path.resolve(process.cwd(), outDir),
  };
}

function extractStoreId(fileName: string): string {
  const parts = fileName.split("_");
  return parts[1] ?? fileName;
}

export async function run(
  dataDir: string,
  outDir: string,
): Promise<{ summary: Summary; rejects: Reject[] }> {
  let entries: string[];
  try {
    entries = await fs.readdir(dataDir);
  } catch {
    throw new Error(`Input folder not found: ${dataDir}`);
  }

  if (!entries.includes("products.csv")) {
    throw new Error(`Missing products.csv in ${dataDir}`);
  }

  const orderFiles = entries
    .filter((name) => name.startsWith("orders_") && name.endsWith(".csv"))
    .sort();

  if (orderFiles.length === 0) {
    throw new Error(`No orders_*.csv files found in ${dataDir}`);
  }

  const productsText = await fs.readFile(
    path.join(dataDir, "products.csv"),
    "utf-8",
  );
  const catalogue = new Catalogue(parseCsv(productsText));
  const summaryBuilder = new SummaryBuilder(catalogue);

  await Promise.all(
    orderFiles.map(async (fileName) => {
      const storeId = extractStoreId(fileName);
      const text = await fs.readFile(path.join(dataDir, fileName), "utf-8");
      const accepted: OrderLine[] = [];
      const rejects: Reject[] = [];
      const validator = new OrderValidator(catalogue);

      for (const row of parseCsv(text)) {
        const result = validator.validateRow(row, fileName);
        if (result.ok) {
          accepted.push(result.line);
        } else {
          rejects.push(result.reject);
        }
      }

      summaryBuilder.addFileResult(storeId, fileName, accepted, rejects);
    }),
  );

  const summary = summaryBuilder.build();
  const rejects = summaryBuilder.getSortedRejects();

  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(
    path.join(outDir, "summary.json"),
    JSON.stringify(summary, null, 2),
    "utf-8",
  );
  await fs.writeFile(
    path.join(outDir, "rejects.csv"),
    formatRejectsCsv(rejects),
    "utf-8",
  );

  return { summary, rejects };
}

function printReport(summary: Summary, outDir: string, elapsedMs: number): void {
  console.log(`NilePantry Order Processor — done in ${elapsedMs} ms`);
  console.log(
    `Files: ${summary.inputFiles.length} | Lines: ${summary.totals.linesRead} | Accepted: ${summary.totals.linesAccepted} | Rejected: ${summary.totals.linesRejected}`,
  );
  console.log(
    `Orders: ${summary.totals.orders} | Units: ${summary.totals.units} | Revenue: ${summary.totals.revenueEgp.toFixed(2)} EGP`,
  );
  for (const s of summary.stores) {
    console.log(
      `  ${s.storeId}: ${s.linesAccepted}/${s.linesRead} accepted, ${s.orders} orders, ${s.revenueEgp.toFixed(2)} EGP`,
    );
  }
  console.log(`Output written to: ${outDir}`);
}

if (require.main === module) {
  const start = Date.now();
  const { inputDir, outDir } = parseArgs(process.argv.slice(2));

  run(inputDir, outDir)
    .then(({ summary }) => {
      printReport(summary, outDir, Date.now() - start);
    })
    .catch((err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`Error: ${message}`);
      process.exit(1);
    });
}