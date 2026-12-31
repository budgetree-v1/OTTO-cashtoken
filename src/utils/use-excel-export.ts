import { useState } from "react";
import toast from "react-hot-toast";
import { api } from "./api";
import { downloadExcel, type ExcelColumn } from "./excel";

type Export<T> = {
  url: string;
  params?: Record<string, string>;
  fileName: string;
  /** Plural, like "transactions". Also names the sheet. */
  noun: string;
  columns: ExcelColumn<T>[];
};

/** Downloads every matching record, or no file at all. */
export const useExcelExport = () => {
  const [isExporting, setIsExporting] = useState(false);

  const exportExcel = async <T,>({ url, params, fileName, noun, columns }: Export<T>) => {
    setIsExporting(true);
    try {
      const { data } = await api<{ data: { rows: T[]; total: number } }>("GET", url, { params });
      if (data.rows.length !== data.total) throw new Error("Incomplete export");
      const sheet = noun.charAt(0).toUpperCase() + noun.slice(1);
      await downloadExcel(fileName, sheet, columns, data.rows);
      toast.success(`Exported ${data.total.toLocaleString("en-IN")} ${noun}`);
    } catch (error) {
      console.error(error);
      toast.error("Export failed. No file was created.");
    } finally {
      setIsExporting(false);
    }
  };

  return { isExporting, exportExcel };
};
