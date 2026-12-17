import { CsvRow } from "./types";

/**
 * Parses raw CSV text into an array of structured rows mapped by header name.
 *
 * Handles common messy-file quirks:
 * - Strips a leading UTF-8 BOM (`\uFEFF`) if present.
 * - Normalizes both Windows (`\r\n`) and Unix (`\n`) line endings.
 * - Trims surrounding whitespace from header names and cell values.
 * - Skips blank lines while preserving each row's original 1-based line number.
 * - Fills missing trailing columns with `""` instead of `undefined`.
 *
 * @param rawContent - The raw UTF-8 text content of a CSV file.
 * @returns An array of `CsvRow` objects, each containing its 1-based `lineNumber`
 *          and a key-value `values` record keyed by header name.
 */
export function parseCsv(rawContent: string): CsvRow[] {
  // Remove UTF-8 BOM from the very start of the file (without mutating the parameter)
  const cleanedContent = rawContent.replace(/^\uFEFF/, "");

  // Split text into lines supporting both Windows (\r\n) and Unix (\n) endings
  const lines = cleanedContent.split(/\r?\n/);

  // Holds the parsed rows to be returned at the end
  const rows: CsvRow[] = [];

  // Stores column names extracted from the first non-empty line
  let headers: string[] = [];

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    // Strip leading/trailing whitespace from the current line
    const trimmedLine = lines[lineIndex].trim();

    // Skip blank or whitespace-only lines (lineIndex keeps advancing, preserving line numbers)
    if (trimmedLine === "") {
      continue;
    }

    // Split the line by commas and trim whitespace around each individual cell
    const cells = trimmedLine.split(",").map((cell) => cell.trim());

    // Treat the first non-empty line in the file as the header row
    if (headers.length === 0) {
      headers = cells;
      continue;
    }

    // Build a { headerName: cellValue } object for the current data row
    const rowValues: Record<string, string> = {};
    for (let colIndex = 0; colIndex < headers.length; colIndex++) {
      // Fallback to "" if the row has fewer columns than the header
      rowValues[headers[colIndex]] = cells[colIndex] ?? "";
    }

    // Store the row with its 1-based line number (index 0 = line 1, index 1 = line 2, etc.)
    rows.push({
      lineNumber: lineIndex + 1,
      values: rowValues,
    });
  }

  return rows;
}