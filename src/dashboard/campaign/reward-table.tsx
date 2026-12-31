import { type PlannedShare, shareLabel } from "./shared";

/** How many QR codes get which reward. */
const RewardTable = ({ shares }: { shares: PlannedShare[] }) => (
  <table className="w-full text-sm">
    <thead className="text-xs text-gray-500 text-left">
      <tr>
        <th className="py-1.5 font-medium">Reward</th>
        <th className="py-1.5 font-medium text-right">Share</th>
        <th className="py-1.5 font-medium text-right">QR codes</th>
        <th className="py-1.5 font-medium text-right">Amount</th>
      </tr>
    </thead>
    <tbody className="tabular-nums">
      {shares.map((share) => {
        const least = `₹${(share.min * share.quantity).toLocaleString("en-IN")}`;
        const most = `₹${(share.max * share.quantity).toLocaleString("en-IN")}`;
        return (
          <tr key={share.min} className="border-t border-[#e5ebe8]">
            <td className="py-1.5">{shareLabel(share)}</td>
            <td className="py-1.5 text-right">{share.percentage}%</td>
            <td className="py-1.5 text-right">{share.quantity.toLocaleString("en-IN")}</td>
            <td className="py-1.5 text-right">{least === most ? least : `${least} – ${most}`}</td>
          </tr>
        );
      })}
    </tbody>
  </table>
);

export default RewardTable;
