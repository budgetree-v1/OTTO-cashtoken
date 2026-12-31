import type { LucideIcon } from "lucide-react";

type Props = { cards: { label: string; value: string; icon: LucideIcon }[] };

const StatCards = ({ cards }: Props) => (
  <div className={`grid gap-4 ${cards.length === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2 lg:grid-cols-4"}`}>
    {cards.map((card) => (
      <div key={card.label} className="dash-stat-card p-4 sm:p-5 flex items-center gap-3 sm:gap-4">
        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-[#064e3b] to-[#059669] flex items-center justify-center shrink-0">
          <card.icon size={20} className="text-white" />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] sm:text-xs font-medium text-gray-400 uppercase tracking-wide truncate">
            {card.label}
          </p>
          <p className="text-lg sm:text-xl font-bold text-[#064e3b] truncate">{card.value}</p>
        </div>
      </div>
    ))}
  </div>
);

export default StatCards;
