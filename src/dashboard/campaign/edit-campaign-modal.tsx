import { type FormEvent, useState } from "react";
import toast from "react-hot-toast";
import { ALL_QRS_URL } from "../../apis/all-api";
import { Field, inputClass } from "../../components/form";
import ImageUpload, { uploadImage } from "../../components/image-upload";
import Modal from "../../components/modal";
import { api, errorMessage } from "../../utils/api";
import { rupees } from "../../utils/format";
import { type Campaign, isRandom, rewardLabel } from "./shared";

type Props = { campaign: Campaign; onClose: () => void; onSaved: () => void };

const EditCampaignModal = ({ campaign, onClose, onSaved }: Props) => {
  const [amount, setAmount] = useState(String(campaign.baseAmount));
  const [banner, setBanner] = useState<File | string | null>(campaign.bannerUrl || null);
  const [logo, setLogo] = useState<File | string | null>(campaign.logoUrl || null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const random = isRandom(campaign);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found: Record<string, string> = {};
    if (!banner) found.banner = "Upload a banner";
    if (!logo) found.logo = "Upload a logo";
    if (!random && !(Number(amount) >= 1)) found.amount = "Enter at least ₹1";
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const stored = (kind: "banner" | "logo", image: File | string) =>
        image instanceof File ? uploadImage(kind, image) : image;
      const [bannerUrl, logoUrl] = await Promise.all([stored("banner", banner!), stored("logo", logo!)]);
      await api("PATCH", `${ALL_QRS_URL.UPDATE_ORDER_BASE_AMOUNT}/${campaign._id}/base-amount`, {
        body: { bannerUrl, logoUrl, ...(random ? {} : { baseAmount: Number(amount) }) },
      });
      toast.success("Campaign updated");
      onSaved();
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, "The campaign could not be updated"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Edit Campaign"
      subtitle={`${campaign.orderId} · ${campaign.productName ?? "No product"}`}
      width="max-w-2xl"
      onClose={onClose}
    >
      <form onSubmit={submit} noValidate className="space-y-5 py-3">
        <div className="grid sm:grid-cols-[2fr_1fr] gap-4">
          <ImageUpload kind="banner" label="Banner" required value={banner} onChange={setBanner} error={banner ? "" : errors.banner} />
          <ImageUpload kind="logo" label="Logo" required value={logo} onChange={setLogo} error={logo ? "" : errors.logo} />
        </div>
        {random ? (
          <p className="text-sm text-gray-600">
            Reward: <strong>{rewardLabel(campaign)}</strong>. The QR codes already have their amounts, so
            these can't be changed.
          </p>
        ) : (
          <Field label="Amount per QR (₹)" required error={errors.amount} hint={`Currently ${rupees(campaign.baseAmount)}. QR codes that already exist keep the amount they were made with`}>
            <input type="number" min={1} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />
          </Field>
        )}
        <button type="submit" disabled={saving} className="w-full dash-btn-primary py-2.5 text-sm disabled:opacity-50">
          {saving ? "Saving..." : "Update Campaign"}
        </button>
      </form>
    </Modal>
  );
};

export default EditCampaignModal;
