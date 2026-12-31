export const NA = "N/A";
/** The server's name for a place without a city */
export const UNKNOWN_LOCATION = "Unknown Location";

const RUPEES = { minimumFractionDigits: 2, maximumFractionDigits: 2 };

/** "₹1,250.00", or N/A for a missing amount: never NaN. */
export const rupees = (amount: number | null | undefined) =>
  amount == null || !Number.isFinite(Number(amount))
    ? NA
    : `₹${Number(amount).toLocaleString("en-IN", RUPEES)}`;

const IST = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  dateStyle: "medium",
  timeStyle: "short",
});

/** Indian time, the same days the date filters use. */
export const dateTime = (value: string | null | undefined) =>
  value ? IST.format(new Date(value)) : NA;
