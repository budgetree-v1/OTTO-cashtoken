import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { OttoClickBrand } from "../../../authentication/ottoclick-brand";

const SplashScreen = ({ onComplete }: { onComplete: () => void }) => {
  useEffect(() => {
    const timer = setTimeout(onComplete, 2500);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="flex h-full flex-col items-center justify-center bg-gradient-to-b from-blue-700 to-blue-900 px-6 text-white">
      <OttoClickBrand white className="mb-8 w-48 h-auto" />
      <h1 className="mb-2 text-xl font-bold">3D QR Verify</h1>
      <p className="mb-10 text-center text-xs text-blue-100">
        Scan. Verify. Trust.
      </p>
      <Loader2 className="h-8 w-8 animate-spin text-white/80" />
      <p className="mt-3 text-xs text-blue-200">Loading...</p>
    </div>
  );
};

export default SplashScreen;
