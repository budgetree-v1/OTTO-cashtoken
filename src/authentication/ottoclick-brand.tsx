import ottoclickLogo from "../assets/ottoclick-logo.svg";

type BrandProps = {
  /** White for dark backgrounds; otherwise the logo keeps its own colours */
  white?: boolean;
  className?: string;
};

export const OttoClickBrand = ({ white = false, className = "h-7 w-auto" }: BrandProps) => (
  <img
    src={ottoclickLogo}
    alt="OttoClick"
    className={`max-w-full object-contain ${className}`}
    style={white ? { filter: "brightness(0) invert(1)" } : undefined}
  />
);
