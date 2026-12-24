import * as fs from "node:fs/promises";
import * as path from "node:path";
import { parseCsv } from "./csv";
import { Catalogue } from "./catalogue";
import { OrderValidator } from "./order-validator";
import { SummaryBuilder } from "./summary-builder";
import { OrderLine, Reject, Summary } from "./types";

const STORE_FILES = [
  { storeId: "DOK", fileName: "orders_DOK_2026-11-24.csv" },
  { storeId: "MAA", fileName: "orders_MAA_2026-11-24.csv" },
  { storeId: "NSR", fileName: "orders_NSR_2026-11-24.csv" },
  { storeId: "OCT", fileName: "orders_OCT_2026-11-24.csv" },
];

function formatRejectsCsv(rejects: Reject[]): string {
  const header = "file,line_number,order_id,product_code,reason";
  const lines = rejects.map(
    (r) =>
      `${r.file},${r.lineNumber},${r.orderId},${r.productCode},${r.reason}`,
  );
  return [header, ...lines].join("\n") + "\n";
}

export async function run(
  dataDir: string,
  outDir: string,
): Promise<{ summary: Summary; rejects: Reject[] }> {
  // 1. اقرأ products.csv من dataDir وابني Catalogue
  const productsFile = await fs.readFile(`${dataDir}/products.csv`, "utf-8");

  const productsCsv = parseCsv(productsFile);
  const catalogue = new Catalogue(productsCsv);
  // 2. اعمل SummaryBuilder جديد واديله catalogue
  const summaryBuilder = new SummaryBuilder(catalogue);
  // 3. اقرأ الـ 4 ملفات بتوع STORE_FILES بالتوازي بـ Promise.all
  //    (كل ملف: fs.readFile -> parseCsv -> new OrderValidator(catalogue))
  //    لف على السطور، افرز accepted[] و rejects[]، وابعتهم لـ summaryBuilder.addFileResult(...)
  await Promise.all(
    STORE_FILES.map((f) =>
      fs.readFile(`${dataDir}/${f.fileName}`, "utf-8").then((data) => {
        const accepted: OrderLine[] = [];
        const rejects: Reject[] = [];
        const ov = new OrderValidator(catalogue);
        for (const line of parseCsv(data)) {
          const validResult = ov.validateRow(line, f.fileName);
          if (validResult.ok) {
            accepted.push(validResult.line);
          } else {
            rejects.push(validResult.reject);
          }
        }
        summaryBuilder.addFileResult(f.storeId, f.fileName, accepted, rejects);
      }),
    ),
  );

  // 4. طلّع summary = summaryBuilder.build() و rejects = summaryBuilder.getSortedRejects()
  const summary = summaryBuilder.build();
  const rejects = summaryBuilder.getSortedRejects();
  // 5. اعمل فولدر outDir بـ fs.mkdir(outDir, { recursive: true })
  //    واكتب summary.json و rejects.csv جواه

  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(
    `${outDir}/summary.json`,
    JSON.stringify(summary, null, 2),
  );
  await fs.writeFile(`${outDir}/rejects.csv`, formatRejectsCsv(rejects));

  // 6. رجّع { summary, rejects }
  return { summary, rejects };
}

// يشتغل تلقائي بس لو الملف اتشغّل مباشرة من التيرمينال (مش وقت الـ Jest import)
if (require.main === module) {
  const dataDir = path.resolve(process.cwd(), "data");
  const outDir = path.resolve(process.cwd(), "out");

  run(dataDir, outDir)
    .then(({ summary }) => {
      console.log(
        `Done! Read ${summary.totals.linesRead} lines | Accepted: ${summary.totals.linesAccepted} | Rejected: ${summary.totals.linesRejected} | Revenue: ${summary.totals.revenueEgp} EGP`,
      );
    })
    .catch((err: unknown) => {
      console.error("Failed to process orders:", err);
      process.exit(1);
    });
}
