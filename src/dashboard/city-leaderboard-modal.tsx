import Modal from "../components/modal";

type CityLeaderboardModalProps = {
  /** Every city, most scans first */
  cities: { location: string; scans: number }[];
  totalScans: number;
  unknownLocationScans: number;
  period: string;
  onClose: () => void;
};

const CityLeaderboardModal = ({
  cities,
  totalScans,
  unknownLocationScans,
  period,
  onClose,
}: CityLeaderboardModalProps) => {
  const share = (scans: number) =>
    totalScans > 0 ? `${((scans / totalScans) * 100).toFixed(1)}%` : "0.0%";

  return (
    <Modal
      title="Full City Leaderboard"
      subtitle={`${period} · ${totalScans.toLocaleString("en-IN")} scans · ${cities.length} ${
        cities.length === 1 ? "city" : "cities"
      }`}
      onClose={onClose}
    >
      <table className="w-full text-sm">
        <thead className="text-xs text-gray-400 text-left">
          <tr>
            <th className="py-2 w-12 font-medium">Rank</th>
            <th className="py-2 font-medium">City</th>
            <th className="py-2 font-medium text-right">Scans</th>
            <th className="py-2 w-20 font-medium text-right">Share</th>
          </tr>
        </thead>
        <tbody>
          {cities.map((city, index) => (
            <tr key={city.location} className="border-t border-gray-50">
              <td className="py-2.5 font-bold text-[#065f46]">{index + 1}</td>
              <td className="py-2.5 font-semibold text-gray-800">{city.location}</td>
              <td className="py-2.5 text-right font-bold text-[#064e3b]">
                {city.scans.toLocaleString("en-IN")}
              </td>
              <td className="py-2.5 text-right text-gray-500">{share(city.scans)}</td>
            </tr>
          ))}
          {unknownLocationScans > 0 && (
            <tr className="border-t border-gray-50 text-gray-500">
              <td className="py-2.5">–</td>
              <td className="py-2.5">Unknown Location</td>
              <td className="py-2.5 text-right font-bold">
                {unknownLocationScans.toLocaleString("en-IN")}
              </td>
              <td className="py-2.5 text-right">{share(unknownLocationScans)}</td>
            </tr>
          )}
        </tbody>
      </table>
      {cities.length === 0 && unknownLocationScans === 0 && (
        <p className="text-sm text-gray-400 text-center py-12">No scans with a location yet</p>
      )}
    </Modal>
  );
};

export default CityLeaderboardModal;
