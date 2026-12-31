
const StatusCard = ({ icon, label, value, type }: { icon: any; label: string; value: number, type: string }) => {
  return (
    <div className="bg-blue-50 p-4 rounded-xl border w-full flex items-center gap-4">
      {
        type === "icon" ? (
          <div className="text-3xl">{icon}</div>
        ) : (
          <img src={icon} className="w-10 h-10 mr-4" alt="" />
        )
      }
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <h3 className="text-xl font-bold">{value}</h3>
      </div>
    </div>
  );
};

export default StatusCard;
