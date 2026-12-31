"use client";

import  { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { apiconnector } from "../../utils/apiconnector";
import { QR_SCANNER_API } from "../../apis/all-api";

import toast from "react-hot-toast";
import { v4 as uuidv4 } from "uuid"; // 👈 UUID import
import axios from "axios";

const QrScanner = ({ quantity, setQuantity, amount, setAmount }: any) => {
  const [scannedResult, setScannedResult] = useState<string | null>(null);
  const qrCodeRegionId = "qr-reader";
  const { SCAN_QR } = QR_SCANNER_API;
  const [showQrScan, setshowQrScan] = useState(false);

  const [userId, setUserId] = useState<string>("");

  // ✅ UUID init logic
  useEffect(() => {
    let uid = localStorage.getItem("scanner_user_id");
    if (!uid) {
      uid = uuidv4();
      localStorage.setItem("scanner_user_id", uid);
    }
    setUserId(uid);
  }, []);

  const startScanner = async () => {
    const html5QrCode = new Html5Qrcode(qrCodeRegionId);

    try {
      await html5QrCode.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        (decodedText) => {
          setScannedResult(decodedText);
          html5QrCode.stop();
        },
        (errorMessage) => {
          console.warn("QR Code no match:", errorMessage);
        }
      );
    } catch (err) {
      console.error("Camera start error:", err);
    }
  };

  useEffect(() => {
    if (showQrScan) {
      const interval = setInterval(() => {
        const el = document.getElementById(qrCodeRegionId);
        if (el) {
          clearInterval(interval);
          startScanner();
        }
      }, 100); // check every 100ms until DOM is ready
    }
  }, [showQrScan]);
  

  useEffect(() => {
    const getResult = async () => {
      try {
        const parsedUrl = new URL(scannedResult || "");
        const asset_token = parsedUrl.searchParams.get("token");


        const response = await apiconnector<any>(
          "PATCH",
          `${SCAN_QR}?qrId=${encodeURIComponent(asset_token ?? "")}&userId=${encodeURIComponent(userId)}`,
        );

        if(response.data.status){
          setshowQrScan(false);
        }

        if (response.data.status) {
          toast.success("QR scanned successfully");
          const newAmount = response.data.data.baseAmount + amount;
          setQuantity(quantity + 1);
          setAmount(newAmount);
        } else {
          toast.error(response.data.message);
        }
      } catch (error: unknown) {
        console.error("Error creating account:", error);
      
        let errorMessage = "An error occurred while creating the account.";
      
        if (axios.isAxiosError(error)) {
          errorMessage =
            error.response?.data?.message ||
            error.message ||
            "Failed to connect to the server.";
        } else if (error instanceof Error) {
          errorMessage = error.message;
        } else if (typeof error === "string") {
          errorMessage = error;
        }
      
        toast.error(errorMessage);
      }
    };

    if (scannedResult) getResult();
  }, [scannedResult]);

  const [countdown, setCountdown] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startTimer = (seconds: number) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setCountdown(seconds);

    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev === 1) {
          clearInterval(timerRef.current!);
          setCountdown(null);
          return null;
        }
        return (prev || 0) - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return (
    <div className="flex flex-col items-center gap-4">
      {showQrScan && (
        <div className="w-full max-w-xs" id={qrCodeRegionId} />
      )}

      {!scannedResult && (
        <p className="text-gray-500">Point your camera to the QR code</p>
      )}

      {countdown !== null && (
        <p className="text-red-600 font-semibold">Timer: {countdown} seconds</p>
      )}

      <p className="text-xs text-gray-500 text-center px-4">
        ⚠️ You have 5 minutes to scan. Please do not scan the same QR code again.
      </p>

      <button
        className="w-full max-w-xs mt-6 border border-purple-500 text-purple-700 py-2 rounded-full hover:bg-purple-50 transition"
        onClick={() => {
            setScannedResult(null);
            setshowQrScan(true); // triggers rendering of #qr-reader
            startTimer(300);
        }}
      >
        Scan more QR
      </button>
    </div>
  );
};

export default QrScanner;
