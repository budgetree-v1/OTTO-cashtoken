import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { ArrowLeft, Flashlight, FlashlightOff, ImageIcon } from "lucide-react";
import type { ScannedProduct, VerificationStatus } from "../types";

const demoProducts: ScannedProduct[] = [
  {
    name: "Premium Face Cream",
    brand: "GlowCare",
    batchNumber: "BC-2024-0892",
    manufacturingDate: "15 Jan 2024",
    description: "Anti-aging moisturizer with SPF 30 protection.",
  },
  {
    name: "Vitamin C Serum",
    brand: "GlowCare",
    batchNumber: "BC-2024-1201",
    manufacturingDate: "22 Mar 2024",
    description: "Brightening serum with 20% Vitamin C.",
  },
];

const QrScannerScreen = ({
  onBack,
  onScanComplete,
}: {
  onBack: () => void;
  onScanComplete: (
    status: VerificationStatus,
    product: ScannedProduct
  ) => void;
}) => {
  const [flashOn, setFlashOn] = useState(false);
  const [scanning, setScanning] = useState(true);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const qrRegionId = "three-d-qr-reader";

  const simulateScan = () => {
    const statuses: VerificationStatus[] = ["genuine", "fake", "suspicious"];
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const product =
      demoProducts[Math.floor(Math.random() * demoProducts.length)];
    onScanComplete(status, product);
  };

  useEffect(() => {
    if (!scanning) return;

    const html5QrCode = new Html5Qrcode(qrRegionId);
    scannerRef.current = html5QrCode;

    html5QrCode
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 200, height: 200 } },
        () => {
          html5QrCode.stop().catch(() => {});
          setScanning(false);
          simulateScan();
        },
        () => {}
      )
      .catch(() => setScanning(false));

    return () => {
      html5QrCode.stop().catch(() => {});
    };
  }, [scanning]);

  const handleGalleryScan = async (file: File) => {
    if (!scannerRef.current) return;
    try {
      await scannerRef.current.stop();
      const result = await scannerRef.current.scanFile(file, false);
      if (result) simulateScan();
    } catch {
      simulateScan();
    }
  };

  return (
    <div className="relative flex h-full flex-col bg-black">
      <div className="absolute left-0 right-0 top-0 z-10 flex items-center justify-between bg-black/50 px-4 py-3 text-white">
        <button onClick={onBack} className="rounded-full p-1 hover:bg-white/10">
          <ArrowLeft size={20} />
        </button>
        <span className="text-sm font-medium">Scan QR Code</span>
        <button
          onClick={() => setFlashOn(!flashOn)}
          className="rounded-full p-1 hover:bg-white/10"
        >
          {flashOn ? <Flashlight size={20} /> : <FlashlightOff size={20} />}
        </button>
      </div>

      <div className="relative flex-1">
        {scanning ? (
          <div id={qrRegionId} className="h-full w-full" />
        ) : (
          <div className="flex h-full items-center justify-center bg-gray-900">
            <p className="text-sm text-gray-400">Processing scan...</p>
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-48 w-48 rounded-lg border-2 border-white/60" />
        </div>
      </div>

      <div className="bg-black/80 px-4 py-4 text-center">
        <p className="mb-3 text-xs text-gray-300">
          Auto QR detection enabled. Align code within the frame.
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleGalleryScan(file);
          }}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-full border border-white/30 px-4 py-2 text-xs text-white hover:bg-white/10"
        >
          <ImageIcon size={14} />
          Scan from Gallery
        </button>
        <button
          onClick={simulateScan}
          className="mt-2 block w-full text-xs text-blue-400 underline"
        >
          Demo scan (no camera)
        </button>
      </div>
    </div>
  );
};

export default QrScannerScreen;
