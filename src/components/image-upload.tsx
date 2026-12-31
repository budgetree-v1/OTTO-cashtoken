import { useEffect, useId, useRef, useState } from "react";
import { ImagePlus, RefreshCw, Trash2 } from "lucide-react";
import { FILE_UPLOAD_URL } from "../apis/all-api";
import { api } from "../utils/api";
import { safeUrl } from "../utils/safe-url";

/** The server has the same rules (uploaded-files.ts). Only the file size is enforced. */
const RULES = {
  banner: { width: 1200, height: 600, maxMb: 2, shape: "2:1" },
  logo: { width: 512, height: 512, maxMb: 1, shape: "1:1" },
  product: { width: 800, height: 800, maxMb: 2, shape: "1:1" },
};
type ImageKind = keyof typeof RULES;

export const problemWith = async (kind: ImageKind, file: File): Promise<string | null> => {
  const { maxMb } = RULES[kind];
  if (!["image/jpeg", "image/png"].includes(file.type)) return "Use a JPG, JPEG or PNG image";
  if (file.size > maxMb * 1024 * 1024) return `The image must be ${maxMb} MB or smaller`;
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return null;
  } catch {
    return "This image could not be read. Try another one";
  } finally {
    URL.revokeObjectURL(url);
  }
};

/** Stores a checked image and returns its address. */
export const uploadImage = async (kind: ImageKind, file: File) => {
  const body = new FormData();
  body.append("file", file);
  const { path } = await api<{ path: string }>("POST", FILE_UPLOAD_URL.NEW_FILE_UPLOAD_URL, {
    body,
    params: { kind },
  });
  return path;
};

type Props = {
  kind: ImageKind;
  label: string;
  required?: boolean;
  /** A new file, the address of the saved image, or null for none */
  value: File | string | null;
  onChange: (value: File | null) => void;
  error?: string;
};

const ImageUpload = ({ kind, label, required, value, onChange, error }: Props) => {
  const { width, height, maxMb, shape } = RULES[kind];
  const inputRef = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const [problem, setProblem] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!(value instanceof File)) {
      setPreview(value ? (safeUrl(value) ?? null) : null);
      return;
    }
    const url = URL.createObjectURL(value);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  const pick = async (file: File) => {
    const found = await problemWith(kind, file);
    setProblem(found);
    // A rejected file leaves the current image as it was
    if (!found) onChange(file);
  };

  const open = () => inputRef.current?.click();
  const message = problem ?? error;

  return (
    <div>
      <span className="block text-xs font-semibold text-[#065f46] mb-1.5">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </span>
      <div
        className={`relative h-36 rounded-xl border-2 border-dashed overflow-hidden bg-[#f8faf9] ${
          message ? "border-red-300" : "border-[#a7d7c0]"
        }`}
      >
        {preview ? (
          <>
            <img src={preview} alt={`${label} preview`} className="w-full h-full object-contain" />
            <div className="absolute right-2 bottom-2 flex gap-1.5">
              <button
                type="button"
                onClick={open}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-[#e5ebe8] text-xs font-semibold text-[#065f46] hover:bg-emerald-50"
              >
                <RefreshCw size={12} /> Replace
              </button>
              <button
                type="button"
                onClick={() => {
                  setProblem(null);
                  onChange(null);
                }}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-[#e5ebe8] text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                <Trash2 size={12} /> Remove
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={open}
            aria-label={`Upload ${label}`}
            aria-describedby={hintId}
            className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-sm text-gray-500 hover:bg-emerald-50"
          >
            <ImagePlus size={22} className="text-[#059669]" />
            Click to upload
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        className="hidden"
        aria-label={`${label} file`}
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Lets the same file be picked again after a correction
          event.target.value = "";
          if (file) pick(file);
        }}
      />
      <p id={hintId} className="text-xs text-gray-400 mt-1">
        Recommended: {width} × {height} px ({shape}). Other sizes work too. JPG, JPEG or PNG, max {maxMb} MB
      </p>
      {message && (
        <p role="alert" className="text-xs text-red-600 mt-0.5">
          {message}
        </p>
      )}
    </div>
  );
};

export default ImageUpload;
