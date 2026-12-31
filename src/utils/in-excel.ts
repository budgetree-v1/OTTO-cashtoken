import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

export const exportToExcel = ({ qrData }: any) => {
    const worksheet = XLSX.utils.json_to_sheet(qrData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "QR Data");

    const excelBuffer = XLSX.write(workbook, {
        bookType: "xlsx",
        type: "array",
    });

    const data = new Blob([excelBuffer], { type: "application/octet-stream" });
    saveAs(data, "qr_data.xlsx");
};
