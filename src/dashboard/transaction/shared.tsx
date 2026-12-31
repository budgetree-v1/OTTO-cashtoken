import { Mail } from "lucide-react";
import toast from "react-hot-toast";
import { NA } from "../../utils/format";

export interface Transaction {
  _id: string;
  transactionID: string;
  campaignCode: string | null;
  campaignName: string | null;
  qrID: string;
  qr: { serialID: string | null };
  name: string;
  email?: string;
  phone: string;
  mode?: string;
  amount?: number;
  /** Masked by the server, as are the bank details */
  vpa?: string;
  beneName?: string;
  beneAcc?: string;
  beneIfsc?: string;
  remarks?: string;
  beforeWalletBalance?: number;
  afterWalletBalance?: number;
  city: string | null;
  /** Sent to admins only */
  lattitude?: string;
  longitude?: string;
  payoutStatus: string;
  failureReason: string | null;
  /** What happened to the QR code since. Only for failed transactions */
  resolution: string | null;
  createdAt: string;
}

export const EmailCell = ({ email }: { email?: string | null }) =>
  email ? (
    <button
      type="button"
      title={`${email} (click to copy)`}
      onClick={() =>
        navigator.clipboard
          .writeText(email)
          .then(() => toast.success("Email copied to clipboard!"))
          .catch(() => toast.error("The email could not be copied"))
      }
      className="flex items-center gap-1.5 max-w-[190px] hover:text-[#065f46]"
    >
      <Mail size={13} className="text-[#059669] shrink-0" />
      <span className="truncate">{email}</span>
    </button>
  ) : (
    NA
  );
