import { useMemo, useRef, useState } from "react";
import axios from "axios";
import { CheckCircle2, FileSpreadsheet, Images, TriangleAlert } from "lucide-react";
import toast from "react-hot-toast";
import { PRODUCT_URL } from "../../apis/all-api";
import { problemWith, uploadImage } from "../../components/image-upload";
import Modal from "../../components/modal";
import { api, errorMessage } from "../../utils/api";

interface Row {
  row: number;
  data: { name: string; sku: string; description?: string; ratingUrl?: string; active?: boolean; imageUrl?: string };
  /** Copied from the web by the server */
  imageLink?: string;
  /** Has to be among the chosen image files */
  imageFile?: string;
}
type RowError = { row: number; reason: string; sku?: string };
type Review = { total: number; valid: Row[]; invalid: RowError[] };
type Result = { success: number; errors: RowError[] };
type ImageFile = { file: File; problem: string | null };

/** Rows per request. The server downloads linked images while it waits. */
const BATCH = 10;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** The server limits uploads per minute, so a big batch has to pause. */
const uploadPatiently = async (file: File) => {
  for (let attempt = 0; ; attempt++) {
    try {
      return await uploadImage("product", file);
    } catch (error) {
      const busy = axios.isAxiosError(error) && error.response?.status === 429;
      if (!busy || attempt === 4) throw error;
      await wait(20_000);
    }
  }
};

const withoutExtension = (name: string) => name.replace(/\.[^.]+$/, "");

const ErrorTable = ({ errors }: { errors: RowError[] }) => (
  <div className="max-h-56 overflow-auto rounded-xl border border-red-100">
    <table className="w-full text-sm">
      <thead className="sticky top-0 bg-red-50 text-xs text-left text-red-800">
        <tr>
          <th className="px-3 py-2 font-semibold w-16">Row</th>
          <th className="px-3 py-2 font-semibold">SKU</th>
          <th className="px-3 py-2 font-semibold">Problem</th>
        </tr>
      </thead>
      <tbody>
        {errors.map((error) => (
          <tr key={error.row} className="border-t border-red-50 text-gray-700">
            <td className="px-3 py-2 tabular-nums">{error.row}</td>
            <td className="px-3 py-2 font-mono text-xs">{error.sku || "–"}</td>
            <td className="px-3 py-2">{error.reason}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

type Props = { onClose: () => void; onSaved: () => void };

const BulkUploadModal = ({ onClose, onSaved }: Props) => {
  const excelRef = useRef<HTMLInputElement>(null);
  const imagesRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  /** By lower-case file name */
  const [images, setImages] = useState<Map<string, ImageFile>>(new Map());
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  const readExcel = async (file: File) => {
    setReview(null);
    setResult(null);
    setProblem("");
    setFileName(file.name);
    setBusy("Checking the file...");
    try {
      const body = new FormData();
      body.append("file", file);
      const { data } = await api<{ data: Review }>("POST", PRODUCT_URL.BULK_REVIEW_URL, { body });
      setReview(data);
    } catch (error) {
      setProblem(errorMessage(error, "The file could not be checked"));
    } finally {
      setBusy("");
    }
  };

  const addImages = async (files: File[]) => {
    const checked = await Promise.all(
      files.map(async (file) => ({ file, problem: await problemWith("product", file) }))
    );
    setImages((current) => {
      const next = new Map(current);
      checked.forEach((image) => next.set(image.file.name.toLowerCase(), image));
      return next;
    });
  };

  /** Rows with the image that belongs to them, and rows whose image is missing or unusable. */
  const { ready, errors } = useMemo(() => {
    const bySku = new Map([...images].map(([name, image]) => [withoutExtension(name), image]));
    const ready: (Row & { image?: File })[] = [];
    const errors: RowError[] = [...(review?.invalid ?? [])];
    for (const row of review?.valid ?? []) {
      const image = row.imageFile
        ? images.get(row.imageFile.toLowerCase())
        : row.imageLink || row.data.imageUrl
          ? undefined
          : bySku.get(row.data.sku.toLowerCase());
      const reason =
        row.imageFile && !image
          ? `Choose the image file "${row.imageFile}" too, or clear that cell`
          : image?.problem && `${image.file.name}: ${image.problem}`;
      if (reason) errors.push({ row: row.row, sku: row.data.sku, reason });
      else ready.push({ ...row, image: image?.file });
    }
    return { ready, errors: errors.sort((a, b) => a.row - b.row) };
  }, [review, images]);
  const withImage = ready.filter((row) => row.image || row.imageLink || row.data.imageUrl).length;

  const create = async () => {
    const failed: RowError[] = [];
    let success = 0;
    for (let at = 0; at < ready.length; at += BATCH) {
      const batch = ready.slice(at, at + BATCH);
      setBusy(`Creating products: ${at} of ${ready.length}...`);
      const products = [];
      for (const { row, data, imageLink, image } of batch) {
        try {
          const imageUrl = image ? await uploadPatiently(image) : data.imageUrl;
          products.push({ ...data, row, imageLink, imageUrl });
        } catch (error) {
          failed.push({ row, sku: data.sku, reason: errorMessage(error, "The image could not be uploaded") });
        }
      }
      if (!products.length) continue;
      try {
        const { data } = await api<{ data: Result }>("POST", PRODUCT_URL.BULK_CONFIRM_URL, { body: { products } });
        success += data.success;
        failed.push(...data.errors);
      } catch (error) {
        const reason = errorMessage(error, "No answer from the server. Check the product list before trying again");
        failed.push(...products.map(({ row, sku }) => ({ row, sku, reason })));
      }
    }
    setBusy("");
    setResult({ success, errors: failed.sort((a, b) => a.row - b.row) });
    if (success) {
      toast.success(`${success} ${success === 1 ? "product" : "products"} created`);
      onSaved();
    }
  };

  const pick = "flex items-center gap-3 w-full p-4 rounded-xl border-2 border-dashed border-[#a7d7c0] bg-[#f8faf9] text-left hover:bg-emerald-50 disabled:opacity-60";

  return (
    <Modal
      title="Bulk Product Upload"
      subtitle="Fill in the template, check the rows, then create the products"
      width="max-w-3xl"
      // Closing would leave the rest of the rows out
      onClose={() => !busy && onClose()}
    >
      <div className="space-y-4 py-3 text-sm text-gray-600">
        {!result && (
          <div className="grid sm:grid-cols-2 gap-3">
            <button type="button" disabled={!!busy} onClick={() => excelRef.current?.click()} className={pick}>
              <FileSpreadsheet size={22} className="text-[#059669] shrink-0" />
              <span className="min-w-0">
                <span className="block font-semibold text-[#064e3b] truncate">{fileName || "1. Choose the Excel file"}</span>
                <span className="block text-xs text-gray-500">.xlsx, up to 500 products</span>
              </span>
            </button>
            <button type="button" disabled={!!busy} onClick={() => imagesRef.current?.click()} className={pick}>
              <Images size={22} className="text-[#059669] shrink-0" />
              <span className="min-w-0">
                <span className="block font-semibold text-[#064e3b]">
                  {images.size ? `${images.size} ${images.size === 1 ? "image" : "images"} chosen` : "2. Add images (optional)"}
                </span>
                <span className="block text-xs text-gray-500">JPG, JPEG or PNG, max 2 MB. 800 × 800 px recommended</span>
              </span>
            </button>
          </div>
        )}
        <input
          ref={excelRef}
          type="file"
          accept=".xlsx"
          className="hidden"
          aria-label="Excel file"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) readExcel(file);
          }}
        />
        <input
          ref={imagesRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
          className="hidden"
          aria-label="Product images"
          onChange={(event) => {
            const files = [...(event.target.files ?? [])];
            event.target.value = "";
            addImages(files);
          }}
        />
        {!result && (
          <p className="text-xs text-gray-500">
            In the Product Image column, put a public image link or the name of a file you add here. If it is empty, a
            file named after the SKU is used, like <span className="font-mono">WIDGET-001.png</span>.
          </p>
        )}

        {problem && <p role="alert" className="text-red-600">{problem}</p>}

        {review && !result && (
          <>
            <p className="flex items-center gap-2 font-semibold text-[#064e3b]">
              <CheckCircle2 size={16} className="text-[#059669]" />
              {ready.length} of {review.total} rows are ready, {withImage} with an image
            </p>
            {errors.length > 0 && (
              <>
                <p className="flex items-center gap-2 font-semibold text-red-700">
                  <TriangleAlert size={16} />
                  {errors.length} {errors.length === 1 ? "row needs" : "rows need"} a correction and will be left out
                </p>
                <ErrorTable errors={errors} />
              </>
            )}
          </>
        )}

        {result && (
          <>
            <p className="font-semibold text-[#064e3b]">
              {result.success} {result.success === 1 ? "product was" : "products were"} created.
              {result.errors.length > 0 && ` ${result.errors.length} could not be created.`}
            </p>
            {result.errors.length > 0 && <ErrorTable errors={result.errors} />}
          </>
        )}

        {result ? (
          <button type="button" onClick={onClose} className="w-full dash-btn-primary py-2.5">
            Done
          </button>
        ) : (
          <button
            type="button"
            onClick={create}
            disabled={!!busy || ready.length === 0}
            className="w-full dash-btn-primary py-2.5 disabled:opacity-50"
          >
            {busy || (ready.length ? `Create ${ready.length} ${ready.length === 1 ? "product" : "products"}` : "Create products")}
          </button>
        )}
      </div>
    </Modal>
  );
};

export default BulkUploadModal;
