import budgetreeLogo from "../assets/budgetree-logo.svg";

type BrandProps = {
  variant?: "white" | "green";
  showIcon?: boolean;
  logoClassName?: string;
  iconClassName?: string;
  align?: "left" | "center";
};

const logoFilter = {
  white: "brightness(0) invert(1)",
  green:
    "brightness(0) saturate(100%) invert(18%) sepia(40%) saturate(1200%) hue-rotate(115deg) brightness(0.45)",
};

export const BudgetreeBrand = ({
  variant = "white",
  // showIcon = true,
  logoClassName = "h-9 w-auto",
  // iconClassName = "w-36 h-36",
  align = "center",
}: BrandProps) => {
  const alignClass = align === "left" ? "items-start" : "items-center";

  return (
    <div className={`flex flex-col ${alignClass} gap-5`}>
      {/* {showIcon && (
        <BudgetreeTreeIcon
          className={`${iconClassName} ${variant === "white" ? "text-white" : "text-[#065f46]"}`}
        />
      )} */}
      <img
        src={budgetreeLogo}
        alt="Budgetree"
        className={logoClassName}
        style={{ filter: logoFilter[variant] }}
      />
    </div>
  );
};

export { budgetreeLogo };
