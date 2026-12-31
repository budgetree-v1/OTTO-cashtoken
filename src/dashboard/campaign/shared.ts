import { rupees } from "../../utils/format";

export interface Campaign {
  _id: string;
  orderId: string;
  productName?: string;
  productDescription?: string;
  logoUrl?: string;
  bannerUrl?: string;
  /** Per QR. The most one QR can pay, for a random campaign */
  baseAmount: number;
  /** Missing on older campaigns: fixed */
  rewardType?: "fixed" | "random";
  rewardBudget?: number;
  rewardShares?: PlannedShare[];
  quantity: number;
  qrAmount: number;
  qrCharge: number;
  gstCharges: number;
  totalCharge: number;
  isActive: boolean;
  processed: boolean;
  createdAt: string;
}

/** A reward value (min = max) or range, and how many QR codes get it. */
export interface PlannedShare {
  min: number;
  max: number;
  percentage: number;
  quantity: number;
}

export const shareLabel = ({ min, max }: PlannedShare) =>
  min === max ? `₹${min}` : `₹${min} – ₹${max}`;

export const isRandom = (campaign: Campaign) => campaign.rewardType === "random";

export const rewardLabel = (campaign: Campaign) =>
  isRandom(campaign) ? `Up to ${rupees(campaign.baseAmount)}` : rupees(campaign.baseAmount);
