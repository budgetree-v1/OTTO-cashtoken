import { MapPin } from "lucide-react";
import { UNKNOWN_LOCATION } from "../../utils/format";

export interface Customer {
  id: string;
  name: string | null;
  mobile: string;
  email: string | null;
  scans: number;
  transactions: number;
  scannedValue: number;
  amountPaid: number;
  cities: string[];
  campaigns: string[];
  firstScanAt: string;
  lastScanAt: string;
  /** Sent to admins only */
  locations?: Place[];
}

export interface Place {
  city: string;
  lat: string;
  lon: string;
}

/** "Unknown Location" is listed with the cities, but is not one. */
export const namedCities = ({ cities }: Customer) => cities.filter((city) => city !== UNKNOWN_LOCATION);

export const MapLink = ({ city, lat, lon }: Place) => (
  <a
    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lon}`)}`}
    target="_blank"
    rel="noopener noreferrer"
    title="Open the exact location in Google Maps"
    className="inline-flex items-center gap-1 text-xs font-semibold text-[#065f46] hover:underline whitespace-nowrap"
  >
    <MapPin size={12} />
    {city}
  </a>
);
