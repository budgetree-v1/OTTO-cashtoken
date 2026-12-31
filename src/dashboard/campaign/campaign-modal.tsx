import { type FormEvent, useEffect, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { ALL_QRS_URL, PRODUCT_URL } from "../../apis/all-api";
import { Field, inputClass } from "../../components/form";
import ImageUpload, { uploadImage } from "../../components/image-upload";
import Modal from "../../components/modal";
import { api, BALANCE_CHANGED, errorMessage } from "../../utils/api";
import { rupees } from "../../utils/format";
import type { Product } from "../product-management/product-modal";
import RewardTable from "./reward-table";
import { allocate, rewardProblem } from "./reward-plan";
import type { PlannedShare } from "./shared";

interface Preview {
  quantity: number;
  shares: PlannedShare[];
  minRewards: number;
  maxRewards: number;
  feePerQr: number;
  platformFee: number;
  gstRate: number;
  gst: number;
  /** Platform fee and GST */
  fees: number;
  totalCost: number;
  walletBalance: number;
}

type ShareRow = { id: number; from: string; to: string; percentage: string };

const Line = ({ label, value, strong }: { label: string; value: string; strong?: boolean }) => (
  <div className={`flex justify-between gap-4 ${strong ? "font-bold text-[#064e3b]" : ""}`}>
    <dt>{label}</dt>
    <dd className="tabular-nums">{value}</dd>
  </div>
);

const rowClass = "grid grid-cols-[1fr_1fr_0.8fr_1fr_36px] gap-2 items-center";

type Props = { onClose: () => void; onCreated: () => void };

const CampaignModal = ({ onClose, onCreated }: Props) => {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [banner, setBanner] = useState<File | null>(null);
  const [logo, setLogo] = useState<File | null>(null);
  const [form, setForm] = useState({
    productId: "",
    rewardType: "fixed" as "fixed" | "random",
    amount: "",
    maxPerQr: "",
    rewardBudget: "",
    quantity: "",
  });
  const [shares, setShares] = useState<ShareRow[]>([{ id: 0, from: "", to: "", percentage: "" }]);
  const nextId = useRef(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  // An answer for figures that have changed since is thrown away
  const version = useRef(0);
  const random = form.rewardType === "random";
  const lines = shares.map((share) => ({
    min: Number(share.from),
    max: Number(share.to),
    percentage: Number(share.percentage),
  }));
  const plan = allocate(lines, Number(form.quantity) || 0);
  const percent = plan.percent;

  useEffect(() => {
    api<{ data: { data: Product[] }[] }>("GET", PRODUCT_URL.GET_PRODUCTS_URL, {
      params: { status: "active", limit: 10000, page: 1 },
    })
      .then(({ data }) => setProducts(data[0].data))
      .catch(() => {
        setProducts([]);
        toast.error("The products could not be loaded");
      });
  }, []);

  /** The shown charges only count for the figures they were worked out from. */
  const costChanged = () => {
    version.current++;
    setPreview(null);
  };
  const set = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
    if (key !== "productId") costChanged();
  };
  const setShare = (id: number, key: "from" | "to" | "percentage", value: string) => {
    setShares((rows) => rows.map((row) => (row.id === id ? { ...row, [key]: value } : row)));
    setErrors((current) => ({ ...current, shares: "" }));
    costChanged();
  };

  const cost = () => ({
    quantity: Number(form.quantity),
    rewardType: form.rewardType,
    ...(random
      ? {
          maxPerQr: Number(form.maxPerQr),
          rewardBudget: Number(form.rewardBudget),
          shares: lines,
        }
      : { amount: Number(form.amount) }),
  });

  /** The server checks all of this again. */
  const check = () => {
    const found: Record<string, string> = {};
    const whole = (value: string) => /^\d+$/.test(value.trim()) && Number(value) > 0;
    if (!banner) found.banner = "Upload a banner";
    if (!logo) found.logo = "Upload a logo";
    if (!form.productId) found.productId = "Select a product";
    if (!whole(form.quantity)) found.quantity = "Enter a whole number of QR codes";
    if (!random) {
      if (!(Number(form.amount) >= 1)) found.amount = "Enter at least ₹1";
    } else {
      if (!whole(form.maxPerQr)) found.maxPerQr = "Enter whole rupees";
      if (!(Number(form.rewardBudget) >= 1)) found.rewardBudget = "Enter the budget";
      if (shares.some((s) => !whole(s.from) || !whole(s.to) || !s.percentage.trim() || Number(s.percentage) < 0)) {
        found.shares = "Every line needs a minimum and maximum in whole rupees, and a percentage (0 is allowed)";
      } else if (!found.quantity && !found.maxPerQr && !found.rewardBudget) {
        const problem = rewardProblem(
          lines,
          Number(form.quantity),
          Number(form.maxPerQr),
          Number(form.rewardBudget)
        );
        if (problem) found.shares = problem;
      }
    }
    setErrors(found);
    return Object.keys(found).length === 0;
  };

  const showPreview = async () => {
    if (!check()) return;
    const asked = version.current;
    setBusy(true);
    try {
      const { data } = await api<{ data: Preview }>("POST", ALL_QRS_URL.PREVIEW_CAMPAIGN, { body: cost() });
      if (asked === version.current) setPreview(data);
    } catch (error) {
      toast.error(errorMessage(error, "The charges could not be worked out"));
    } finally {
      setBusy(false);
    }
  };

  const generate = async () => {
    if (!check()) return;
    setBusy(true);
    try {
      const [bannerUrl, logoUrl] = await Promise.all([
        uploadImage("banner", banner!),
        uploadImage("logo", logo!),
      ]);
      await api("POST", ALL_QRS_URL.GENERATE_QRCODE, {
        body: { ...cost(), productId: form.productId, bannerUrl, logoUrl },
      });
      toast.success("Campaign created. Its QR codes are being generated");
      window.dispatchEvent(new Event(BALANCE_CHANGED));
      onCreated();
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, "The campaign could not be created"));
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (preview) generate();
    else showPreview();
  };
  const quantityField = (
    <Field label="Total Quantity of QRs" required error={errors.quantity}>
      <input
        type="number"
        min={1}
        max={100000}
        step={1}
        value={form.quantity}
        onChange={(e) => set("quantity", e.target.value)}
        className={inputClass}
      />
    </Field>
  );
  const short = preview !== null && preview.walletBalance < preview.fees;

  return (
    <Modal title="Create Campaign" subtitle="Fields marked * are required" width="max-w-3xl" onClose={onClose}>
      <form onSubmit={submit} noValidate className="py-3">
        <fieldset disabled={busy} className="space-y-5">
          <div className="grid sm:grid-cols-[2fr_1fr] gap-4">
            <ImageUpload
              kind="banner"
              label="Banner"
              required
              value={banner}
              error={errors.banner}
              onChange={(file) => {
                setBanner(file);
                setErrors({ ...errors, banner: "" });
              }}
            />
            <ImageUpload
              kind="logo"
              label="Logo"
              required
              value={logo}
              error={errors.logo}
              onChange={(file) => {
                setLogo(file);
                setErrors({ ...errors, logo: "" });
              }}
            />
          </div>

          <Field
            label="Product"
            required
            error={errors.productId}
            hint={products?.length === 0 ? "There are no active products" : "Only active products are listed"}
          >
            <select value={form.productId} onChange={(e) => set("productId", e.target.value)} className={inputClass}>
              <option value="">{products ? "Select product" : "Loading products..."}</option>
              {products?.map((product) => (
                <option key={product._id} value={product._id}>
                  {product.sku ? `${product.name} (${product.sku})` : product.name}
                </option>
              ))}
            </select>
          </Field>

          <div>
            <span className="block text-xs font-semibold text-[#065f46] mb-1.5">
              Cashback Type<span className="text-red-600"> *</span>
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["fixed", "Fixed Amount", "Every QR pays the same"],
                  ["random", "Random Amount (Up To)", "QRs pay different amounts"],
                ] as const
              ).map(([type, label, hint]) => (
                <label
                  key={type}
                  className={`flex gap-2.5 p-3 rounded-xl border cursor-pointer ${
                    form.rewardType === type ? "border-[#059669] bg-emerald-50" : "border-[#e5ebe8]"
                  }`}
                >
                  <input
                    type="radio"
                    name="rewardType"
                    checked={form.rewardType === type}
                    onChange={() => set("rewardType", type)}
                    className="accent-[#059669]"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-gray-800">{label}</span>
                    <span className="block text-xs text-gray-500">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          {random ? (
            <>
              <div className="grid sm:grid-cols-3 gap-4 items-start">
                <Field label="Maximum Cashback per QR (₹)" required error={errors.maxPerQr}>
                  <input type="number" min={1} step={1} value={form.maxPerQr} onChange={(e) => set("maxPerQr", e.target.value)} className={inputClass} />
                </Field>
                <Field label="Maximum Reward Budget (₹)" required error={errors.rewardBudget} hint="Rewards only. Platform fee and GST are extra">
                  <input type="number" min={1} step="0.01" value={form.rewardBudget} onChange={(e) => set("rewardBudget", e.target.value)} className={inputClass} />
                </Field>
                {quantityField}
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#065f46]">
                    Reward Distribution<span className="text-red-600"> *</span>
                  </span>
                  <span className={`font-semibold ${percent === 100 ? "text-[#059669]" : "text-amber-700"}`}>
                    {percent}% of 100%
                  </span>
                </div>
                <div className="overflow-x-auto">
                <div className="space-y-2 min-w-[460px]">
                  <div className={`${rowClass} text-[11px] font-semibold text-gray-500`}>
                    <span>Minimum Amount (₹)</span>
                    <span>Maximum Amount (₹)</span>
                    <span>% of QRs</span>
                    <span>QR Quantity (auto)</span>
                    <span />
                  </div>
                  {shares.map((share, index) => (
                    <div key={share.id} className={rowClass}>
                      {(
                        [
                          ["from", "Minimum amount in rupees"],
                          ["to", "Maximum amount in rupees"],
                          ["percentage", "Percentage of QRs"],
                        ] as const
                      ).map(([key, label]) => (
                        <input
                          key={key}
                          type="number"
                          min={key === "percentage" ? 0 : 1}
                          step={key === "percentage" ? 0.01 : 1}
                          value={share[key]}
                          onChange={(e) => setShare(share.id, key, e.target.value)}
                          aria-label={`${label}, line ${index + 1}`}
                          className={inputClass}
                        />
                      ))}
                      <output
                        aria-label={`QR quantity, line ${index + 1}`}
                        className="px-4 py-2.5 text-sm font-semibold text-[#064e3b] tabular-nums bg-[#f0f7f4] rounded-xl"
                      >
                        {plan.quantities[index].toLocaleString("en-IN")}
                      </output>
                      <button
                        type="button"
                        disabled={shares.length === 1}
                        onClick={() => {
                          setShares(shares.filter((row) => row.id !== share.id));
                          costChanged();
                        }}
                        aria-label={`Remove line ${index + 1}`}
                        className="px-2.5 rounded-xl text-red-600 hover:bg-red-50 disabled:opacity-30"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
                </div>
                {plan.minTotal > 0 && percent === 100 && (
                  <p className="text-xs text-gray-600 mt-2">
                    {plan.quantities.reduce((sum, n) => sum + n, 0).toLocaleString("en-IN")} QR codes. Rewards come to{" "}
                    <strong>
                      {rupees(plan.minTotal)}
                      {plan.maxTotal !== plan.minTotal && ` – ${rupees(plan.maxTotal)}`}
                    </strong>
                    {Number(form.rewardBudget) > 0 && ` of a ${rupees(Number(form.rewardBudget))} budget`}.
                  </p>
                )}
                {errors.shares && (
                  <p role="alert" className="text-xs text-red-600 mt-1">
                    {errors.shares}
                  </p>
                )}
                <button
                  type="button"
                  disabled={shares.length >= 50}
                  onClick={() => {
                    setShares([...shares, { id: nextId.current++, from: "", to: "", percentage: "" }]);
                    costChanged();
                  }}
                  className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-[#065f46] hover:underline"
                >
                  <Plus size={14} /> Add range
                </button>
              </div>
            </>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4 items-start">
            <Field label="Amount per QR (₹)" required error={errors.amount}>
              <input type="number" min={1} step="0.01" value={form.amount} onChange={(e) => set("amount", e.target.value)} className={inputClass} />
            </Field>
            {quantityField}
            </div>
          )}

          {preview && (
            <section aria-label="Preview" className="rounded-xl bg-[#f0f7f4] border border-[#e5ebe8] p-4 text-sm text-gray-700 space-y-3">
              <h3 className="font-bold text-[#064e3b]">Preview</h3>
              {random && <RewardTable shares={preview.shares} />}
              <dl className="space-y-1.5 border-t border-[#d1e7dd] pt-3">
                <Line
                  label={`Rewards for ${preview.quantity.toLocaleString("en-IN")} QR codes`}
                  value={
                    preview.minRewards === preview.maxRewards
                      ? rupees(preview.maxRewards)
                      : `${rupees(preview.minRewards)} – ${rupees(preview.maxRewards)}`
                  }
                />
                <Line label={`Platform fee (₹${preview.feePerQr} per QR)`} value={rupees(preview.platformFee)} />
                <Line label={`GST (${preview.gstRate}%)`} value={rupees(preview.gst)} />
                <Line
                  label={preview.minRewards === preview.maxRewards ? "Total campaign cost" : "Total campaign cost, at most"}
                  value={rupees(preview.totalCost)}
                  strong
                />
              </dl>
              <dl className="space-y-1.5 border-t border-[#d1e7dd] pt-3">
                <Line label="Taken from the wallet now (fee and GST)" value={rupees(preview.fees)} strong />
                <Line label="Wallet balance" value={rupees(preview.walletBalance)} />
              </dl>
              <p className="text-xs text-gray-500">Rewards leave the wallet as customers claim them.</p>
              {short && (
                <p role="alert" className="text-sm text-red-600">
                  The wallet doesn't have enough for the fee and GST.
                </p>
              )}
            </section>
          )}

          <div className="flex gap-3">
            {preview && (
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="flex-1 py-2.5 rounded-xl border border-[#e5ebe8] text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Back to editing
              </button>
            )}
            <button type="submit" disabled={busy || short} className="flex-1 dash-btn-primary py-2.5 text-sm disabled:opacity-50">
              {busy ? "Please wait..." : preview ? "Generate QR codes" : "Preview allocation and charges"}
            </button>
          </div>
        </fieldset>
      </form>
    </Modal>
  );
};

export default CampaignModal;
