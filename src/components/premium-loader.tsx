type PremiumLoaderProps = {
  message?: string;
  submessage?: string;
  /** full = covers parent (needs relative parent), inline = standalone block */
  variant?: "full" | "inline";
  size?: "sm" | "md" | "lg";
};

const sizeMap = {
  sm: { ring: "w-8 h-8", text: "text-xs", pad: "py-10" },
  md: { ring: "w-12 h-12", text: "text-sm", pad: "py-16" },
  lg: { ring: "w-16 h-16", text: "text-base", pad: "py-24" },
};

const PremiumLoader = ({
  message = "Loading...",
  submessage,
  variant = "inline",
  size = "md",
}: PremiumLoaderProps) => {
  const s = sizeMap[size];

  const content = (
    <div className={`flex flex-col items-center justify-center gap-4 ${variant === "inline" ? s.pad : ""}`}>
      <div className="relative">
        <div
          className={`${s.ring} rounded-full border-[3px] border-emerald-100`}
        />
        <div
          className={`${s.ring} rounded-full border-[3px] border-transparent border-t-[#064e3b] border-r-[#059669] animate-spin absolute inset-0`}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-2 h-2 rounded-full bg-[#064e3b] animate-pulse" />
        </div>
      </div>
      <div className="text-center">
        <p className={`${s.text} font-semibold text-[#064e3b]`}>{message}</p>
        {submessage && (
          <p className="text-xs text-gray-400 mt-1">{submessage}</p>
        )}
      </div>
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-[#059669] animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );

  if (variant === "full") {
    return (
      <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/85 backdrop-blur-[2px] rounded-xl">
        {content}
      </div>
    );
  }

  return content;
};

export default PremiumLoader;
