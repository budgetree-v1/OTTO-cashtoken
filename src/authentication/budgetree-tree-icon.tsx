type TreeIconProps = {
  className?: string;
};

const BudgetreeTreeIcon = ({ className = "w-32 h-32 text-white" }: TreeIconProps) => (
  <svg
    viewBox="0 0 200 200"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden
  >
    <path
      d="M94 118H106V168C106 172 103 175 100 175C97 175 94 172 94 168V118Z"
      fill="currentColor"
      opacity="0.9"
    />
    <ellipse cx="100" cy="72" rx="58" ry="52" fill="currentColor" opacity="0.2" />
    <ellipse cx="100" cy="68" rx="48" ry="44" fill="currentColor" opacity="0.35" />
    <ellipse cx="100" cy="64" rx="38" ry="36" fill="currentColor" opacity="0.5" />
    <circle cx="58" cy="88" r="28" fill="currentColor" opacity="0.3" />
    <circle cx="142" cy="88" r="28" fill="currentColor" opacity="0.3" />
    <circle cx="72" cy="58" r="22" fill="currentColor" opacity="0.4" />
    <circle cx="128" cy="58" r="22" fill="currentColor" opacity="0.4" />

    {/* coin leaves */}
    <circle cx="78" cy="52" r="12" fill="currentColor" opacity="0.95" />
    <circle cx="78" cy="52" r="9" stroke="white" strokeWidth="1.5" fill="none" opacity="0.6" />
    <text
      x="78"
      y="56"
      textAnchor="middle"
      fill="white"
      fontSize="11"
      fontWeight="700"
      fontFamily="Poppins, sans-serif"
    >
      ₹
    </text>

    <circle cx="122" cy="52" r="12" fill="currentColor" opacity="0.95" />
    <circle cx="122" cy="52" r="9" stroke="white" strokeWidth="1.5" fill="none" opacity="0.6" />
    <text
      x="122"
      y="56"
      textAnchor="middle"
      fill="white"
      fontSize="11"
      fontWeight="700"
      fontFamily="Poppins, sans-serif"
    >
      ₹
    </text>

    <circle cx="100" cy="36" r="12" fill="currentColor" opacity="0.95" />
    <circle cx="100" cy="36" r="9" stroke="white" strokeWidth="1.5" fill="none" opacity="0.6" />
    <text
      x="100"
      y="40"
      textAnchor="middle"
      fill="white"
      fontSize="11"
      fontWeight="700"
      fontFamily="Poppins, sans-serif"
    >
      ₹
    </text>

    <circle cx="62" cy="78" r="9" fill="currentColor" opacity="0.75" />
    <circle cx="138" cy="78" r="9" fill="currentColor" opacity="0.75" />
    <ellipse cx="100" cy="178" rx="52" ry="6" fill="currentColor" opacity="0.15" />
  </svg>
);

export default BudgetreeTreeIcon;
