import { CsvRow } from "./types";

/// Parsing file string to CsvRows
export function parseCsv(fileData: string): CsvRow[] {
  fileData = fileData.replace(/^\uFEFF/, "");
  let parsedCsv: CsvRow[] = [];
  let lines = fileData.split(/\r?\n/);
  let headerFields: string[] = [];
  for (let lineNumber = 0; lineNumber < lines.length; lineNumber++) {
    const line = lines[lineNumber].trim();
    // line = line.trim();
    if (line === "") {
      continue;
    }
    let fields = line.split(",");
    fields = fields.map((f) => f.trim());

    if (headerFields.length === 0) {
      headerFields = fields;
      continue;
    }
    const lineMap: Record<string, string> = {};
    for (let i = 0; i < headerFields.length; i++) {
      lineMap[headerFields[i]] = fields[i] ?? "";
    }

    const csvRow = { lineNumber: lineNumber + 1, values: lineMap };
    parsedCsv.push(csvRow);
  }

  return parsedCsv;
}
