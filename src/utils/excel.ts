type Value = string | number | null | undefined;

export type ExcelColumn<T> = {
  header: string;
  value: (row: T, index: number) => Value;
  /**
   * text (default) keeps leading zeros and long numbers as typed; amount shows
   * rupees; date takes an ISO time and shows it in Indian time.
   */
  format?: "text" | "number" | "amount" | "date";
  width?: number;
};

const NUMBER_FORMATS = { number: "0", amount: "₹#,##0.00", date: "dd-mmm-yyyy hh:mm AM/PM" };
const DAY = 24 * 60 * 60 * 1000;
const IST = 5.5 * 60 * 60 * 1000;
/** 1 January 1970 as Excel counts days */
const EPOCH = 25569;

const toCell = (value: Value, format: ExcelColumn<unknown>["format"] = "text") => {
  const missing = { t: "s", v: "N/A" };
  if (value === null || value === undefined || value === "") return missing;
  if (format === "text") return { t: "s", v: String(value), z: "@" };
  const number =
    format === "date" ? (new Date(value).getTime() + IST) / DAY + EPOCH : Number(value);
  return Number.isFinite(number) ? { t: "n", v: number, z: NUMBER_FORMATS[format] } : missing;
};

/** Downloads a real .xlsx file. Text cells are never run as formulas. */
export const downloadExcel = async <T,>(
  fileName: string,
  sheetName: string,
  columns: ExcelColumn<T>[],
  rows: T[]
) => {
  // Large library: loaded only when someone downloads a file
  const XLSX = await import("xlsx");
  const sheet = XLSX.utils.aoa_to_sheet([
    columns.map((column) => column.header),
    ...rows.map((row, index) =>
      columns.map((column) => toCell(column.value(row, index), column.format))
    ),
  ]);
  sheet["!cols"] = columns.map((column) => ({ wch: column.width ?? 18 }));
  sheet["!autofilter"] = {
    ref: XLSX.utils.encode_range({
      s: { r: 0, c: 0 },
      e: { r: rows.length, c: columns.length - 1 },
    }),
  };
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, sheetName);
  XLSX.writeFile(book, fileName);
};
