import * as fs from "node:fs/promises";
import * as path from "node:path";
import { parseCsv } from "./csv";
import { Catalogue } from "./catalogue";
import { OrderValidator } from "./order-validator";
import { SummaryBuilder } from "./summary-builder";
import { OrderLine, Reject, Summary } from "./types";

function formatRejectsCsv(rejects: Reject[]): string {
  const header = "file,line,order_id,product_code,reason";
  const lines = rejects.map(
    (r) =>
      `${r.file},${r.lineNumber},${r.orderId},${r.productCode},${r.reason}`,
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
): Promise<{ summary: Summary; rejects: Reject[]; catalogueCount: number }> {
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
  const productRows = parseCsv(productsText);
  const catalogue = new Catalogue(productRows);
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

  return { summary, rejects, catalogueCount: productRows.length };
}

function printReport(
  summary: Summary,
  catalogueCount: number,
  outArg: string,
  elapsedMs: number,
): void {
  console.log("NilePantry order file processor");
  console.log(
    `Read ${summary.inputFiles.length} order files and ${catalogueCount} products in ${elapsedMs} ms`,
  );
  for (const s of summary.stores) {
    console.log(
      `${s.storeId}  read ${s.linesRead}  accepted ${s.linesAccepted}  rejected ${s.linesRejected}`,
    );
  }
  const reasons = Object.entries(summary.rejectsByReason)
    .map(([key, count]) => `${key} ${count}`)
    .join(", ");
  console.log(`Rejected by reason: ${reasons}`);
  console.log(`Wrote ${outArg}/summary.json and ${outArg}/rejects.csv`);
}

if (require.main === module) {
  const start = Date.now();
  const { inputDir, outDir } = parseArgs(process.argv.slice(2));
  const outLabel =
    path.relative(process.cwd(), outDir).replace(/\\/g, "/") || ".";

  run(inputDir, outDir)
    .then(({ summary, catalogueCount }) => {
      printReport(summary, catalogueCount, outLabel, Date.now() - start);
    })
    .catch((err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`Error: ${message}`);
      process.exit(1);
    });
}
