import { type FormEvent, useState } from "react";
import toast from "react-hot-toast";
import { PRODUCT_URL } from "../../apis/all-api";
import { Field, inputClass } from "../../components/form";
import ImageUpload, { uploadImage } from "../../components/image-upload";
import Modal from "../../components/modal";
import { api, errorMessage } from "../../utils/api";

export interface Product {
  _id: string;
  name: string;
  description: string;
  sku: string;
  ratingUrl?: string;
  imageUrl?: string;
  /** Missing on products from before the switch existed: active */
  active?: boolean;
  createdAt?: string;
}

type Props = { edit: Product | null; onClose: () => void; onSaved: () => void };

const isWebLink = (value: string) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

const ProductModal = ({ edit, onClose, onSaved }: Props) => {
  const [form, setForm] = useState({
    name: edit?.name ?? "",
    sku: edit?.sku ?? "",
    description: edit?.description ?? "",
    ratingUrl: edit?.ratingUrl ?? "",
  });
  const [image, setImage] = useState<File | string | null>(edit?.imageUrl || null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const values = Object.fromEntries(
      Object.entries(form).map(([key, value]) => [key, value.trim()])
    ) as typeof form;
    const found: Record<string, string> = {};
    if (!values.name) found.name = "Enter the product name";
    if (!values.sku) found.sku = "Enter a unique SKU";
    if (values.ratingUrl && !isWebLink(values.ratingUrl)) {
      found.ratingUrl = "Enter a full link starting with http:// or https://";
    }
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const imageUrl = image instanceof File ? await uploadImage("product", image) : (image ?? "");
      if (image instanceof File) setImage(imageUrl);
      const body = { ...values, imageUrl };
      if (edit) await api("PATCH", `${PRODUCT_URL.UPDATE_PRODUCT_URL}/${edit._id}`, { body });
      else await api("POST", PRODUCT_URL.CREATE_PRODUCT_URL, { body });
      toast.success(edit ? "Product updated" : "Product created");
      onSaved();
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, "The product could not be saved"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={edit ? "Edit Product" : "Add Product"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4 py-3">
        <ImageUpload kind="product" label="Product Image" value={image} onChange={setImage} />
        <Field label="Product Name" required error={errors.name}>
          <input
            type="text"
            value={form.name}
            onChange={(event) => set("name", event.target.value)}
            placeholder="Enter product name"
            aria-required
            className={inputClass}
          />
        </Field>
        <Field label="SKU / Code" required error={errors.sku} hint="Every product needs its own SKU">
          <input
            type="text"
            value={form.sku}
            onChange={(event) => set("sku", event.target.value)}
            placeholder="e.g. PRD-001"
            aria-required
            className={inputClass}
          />
        </Field>
        <Field label="Description">
          <textarea
            value={form.description}
            onChange={(event) => set("description", event.target.value)}
            rows={3}
            placeholder="Product description..."
            className={`${inputClass} resize-none`}
          />
        </Field>
        <Field label="Product Rating Link" error={errors.ratingUrl}>
          <input
            type="url"
            value={form.ratingUrl}
            onChange={(event) => set("ratingUrl", event.target.value)}
            placeholder="https://..."
            className={inputClass}
          />
        </Field>
        <button type="submit" disabled={saving} className="w-full dash-btn-primary py-2.5 text-sm disabled:opacity-50">
          {saving ? "Saving..." : edit ? "Update Product" : "Create Product"}
        </button>
      </form>
    </Modal>
  );
};

export default ProductModal;
