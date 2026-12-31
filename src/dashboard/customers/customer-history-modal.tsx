import { type ReactNode, useEffect, useState } from "react";
import { CUSTOMERS } from "../../apis/all-api";
import Modal from "../../components/modal";
import { api } from "../../utils/api";
import StatusBadge from "../../components/status-badge";
import { dateTime, NA, rupees } from "../../utils/format";
import { type Customer, MapLink, namedCities } from "./shared";

interface ScanEvent {
  transactionID: string;
  scannedAt: string;
  qrID: string;
  serialID: string | null;
  campaignCode: string | null;
  campaign: string | null;
  amount: number;
  status: string;
  city: string | null;
  lat?: string;
  lon?: string;
}

type Props = {
  customer: Customer;
  /** Set to show only the scans in one campaign */
  campaign?: { id: string; name: string };
  showMap: boolean;
  onClose: () => void;
};

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h3 className="text-xs font-semibold text-gray-500 mb-1.5">{title}</h3>
    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">{children}</div>
  </section>
);
const chip = "px-2.5 py-1 rounded-lg bg-emerald-50 text-xs font-medium text-[#065f46]";

const CustomerHistoryModal = ({ customer, campaign, showMap, onClose }: Props) => {
  const [events, setEvents] = useState<ScanEvent[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [allCampaigns, setAllCampaigns] = useState(false);
  const campaignId = allCampaigns ? undefined : campaign?.id;

  useEffect(() => {
    let stale = false;
    setEvents(null);
    setFailed(false);
    api<{ data: { events: ScanEvent[] } }>("GET", `${CUSTOMERS.LIST}/${customer.id}/history`, {
      params: campaignId ? { campaign: campaignId } : undefined,
    })
      .then(({ data }) => {
        if (!stale) setEvents(data.events);
      })
      .catch((error) => {
        console.error("Error fetching customer history:", error);
        if (!stale) setFailed(true);
      });
    return () => {
      stale = true;
    };
  }, [customer.id, campaignId]);

  const headers = ["Date & Time", "QR ID", "Serial ID", "Campaign Code", "Product", "Amount", "Status", "City"];
  if (showMap) headers.push("Map");

  return (
    <Modal
      title={`${customer.name ?? NA} · details`}
      subtitle={`${customer.mobile} · ${customer.scans} QR ${customer.scans === 1 ? "scan" : "scans"} · ${customer.transactions} ${customer.transactions === 1 ? "transaction" : "transactions"} · ${rupees(customer.amountPaid)} paid`}
      width="max-w-5xl"
      onClose={onClose}
    >
      <div className="grid gap-4 py-3 md:grid-cols-2">
        <Group title={`Cities (${namedCities(customer).length})`}>
          {customer.cities.map((city) => (
            <span key={city} className={chip}>{city}</span>
          ))}
        </Group>
        <Group title={`Campaign codes (${customer.campaigns.length})`}>
          {customer.campaigns.length
            ? customer.campaigns.map((name) => <span key={name} className={chip}>{name}</span>)
            : <span className="text-xs text-gray-500">{NA}</span>}
        </Group>
        {showMap && !!customer.locations?.length && (
          <div className="md:col-span-2">
            <Group title={`Scanned locations (${customer.locations.length})`}>
              {customer.locations.map((place) => (
                <span key={`${place.lat},${place.lon}`} className={chip}>
                  <MapLink {...place} />
                </span>
              ))}
            </Group>
          </div>
        )}
      </div>
      <h3 className="text-sm font-bold text-[#064e3b] pt-2 border-t border-gray-100">Scan history</h3>
      {campaign && (
        <p className="py-2 text-xs text-gray-500">
          {allCampaigns ? "Showing all campaigns. " : `Only scans in ${campaign.name}. The totals above cover all campaigns. `}
          <button
            type="button"
            onClick={() => setAllCampaigns((all) => !all)}
            className="font-semibold text-[#065f46] hover:underline"
          >
            {allCampaigns ? `Show only ${campaign.name}` : "Show all campaigns"}
          </button>
        </p>
      )}
      {!events ? (
        <p className="py-16 text-center text-sm text-gray-500">
          {failed ? "The history could not be loaded. Close this and try again." : "Loading history..."}
        </p>
      ) : (
        <table className="w-full text-sm text-gray-600">
          <thead className="text-xs text-gray-400 text-left">
            <tr>
              {headers.map((header) => (
                <th key={header} className="py-2 pr-4 font-medium whitespace-nowrap">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {events.map((event) => (
              <tr key={event.transactionID} className="border-t border-gray-50">
                <td className="py-2.5 pr-4 whitespace-nowrap">{dateTime(event.scannedAt)}</td>
                <td className="py-2.5 pr-4 font-mono text-xs break-all">{event.qrID}</td>
                <td className="py-2.5 pr-4">{event.serialID ?? NA}</td>
                <td className="py-2.5 pr-4 whitespace-nowrap">{event.campaignCode ?? NA}</td>
                <td className="py-2.5 pr-4">{event.campaign ?? NA}</td>
                <td className="py-2.5 pr-4 font-semibold text-[#064e3b] whitespace-nowrap">
                  {rupees(event.amount)}
                </td>
                <td className="py-2.5 pr-4">
                  <StatusBadge status={event.status} />
                </td>
                <td className="py-2.5 pr-4">{event.city ?? NA}</td>
                {showMap && (
                  <td className="py-2.5">
                    {event.lat && event.lon ? (
                      <MapLink city="Map" lat={event.lat} lon={event.lon} />
                    ) : (
                      NA
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Modal>
  );
};

export default CustomerHistoryModal;
