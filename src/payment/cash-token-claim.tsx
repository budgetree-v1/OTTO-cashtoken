import React, { useState, useEffect, useRef } from "react";
import { Check, Copy, Mail, Loader2, Lock, MapPin, AlertCircle, Compass } from "lucide-react";
import toast from "react-hot-toast";
import Cookies from "js-cookie";
import { apiconnector } from "../utils/apiconnector";
import { ALL_QRS_URL, OTP_API, PAYOUT_API } from "../apis/all-api";
import budgetreeLogo from "../assets/budgetree-logo.svg";

interface CashTokenClaimProps {
  tokenParam?: string | null;
  onDone?: () => void;
}

interface QRData {
  bannerUrl?: string;
  logoUrl?: string;
  baseAmount?: number;
  tokenNumber?: string;
}

export const CashTokenClaim: React.FC<CashTokenClaimProps> = ({
  tokenParam,
  onDone,
}) => {
  // Screen steps: 1: claim, 2: otp, 3: destination, 4: processing, 5: success
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Form State
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  
  // OTP State - Single string for 100% reliable mobile SMS autofill & keyboard input
  const [otp, setOtp] = useState("");
  const otpInputRef = useRef<HTMLInputElement>(null);

  // Timer & OTP API State
  const [timer, setTimer] = useState(30);
  const [otpToken, setOtpToken] = useState("");
  // Server-issued proof that this phone passed OTP; required by POST /payout
  const [claimToken, setClaimToken] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);

  // Payment Destination State (Bank Account only 1 time)
  const [paymentMethod, setPaymentMethod] = useState<"upi" | "bank">("bank");
  const [vpa, setVpa] = useState("");
  const [email, setEmail] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");

  // Processing & Success State
  const [processingProgress, setProcessingProgress] = useState(0);
  const [timeLeft, setTimeLeft] = useState(6);
  const [processingStage, setProcessingStage] = useState<"verified" | "checked" | "sending">("sending");
  const [transactionId, setTransactionId] = useState("");
  // Success screen is shown only when the payout API confirms AND the animation finished
  const [payoutConfirmed, setPayoutConfirmed] = useState(false);
  const [animationDone, setAnimationDone] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  // Geolocation & Mandatory Location Modal State
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Image load error fallbacks
  const [bannerError, setBannerError] = useState(false);
  const [logoError, setLogoError] = useState(false);

  // QR & Amount Data
  const [qrData, setQrData] = useState<QRData>({
    baseAmount: 5,
    tokenNumber: tokenParam ? `BT-${tokenParam.slice(0, 4)}` : "BT-4821",
  });
  const [amount, setAmount] = useState<number>(5);

  const token = Cookies.get("access_token") || Cookies.get("token");
  const { VERIFICATION_QR_ASSETS, VERIFY_QR } = ALL_QRS_URL;
  const { SEND_OTP_QR, VERIFY_OTP } = OTP_API;
  const { CREATE_PAYOUT } = PAYOUT_API;

  // 1. Initial attempt to get Geolocation
  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        () => {},
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    }
  }, []);

  // Request location with auto-proceed option
  const requestLocation = (autoProceed = false) => {
    if (!("geolocation" in navigator)) {
      setLocationError("Geolocation is not supported by your browser.");
      toast.error("Geolocation is not supported by your browser");
      return;
    }

    setIsDetectingLocation(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const loc = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setUserLocation(loc);
        setIsDetectingLocation(false);
        setShowLocationModal(false);
        toast.success("Location verified!");

        if (autoProceed) {
          executeProceedToOtp(loc);
        }
      },
      (error) => {
        setIsDetectingLocation(false);
        let errorMsg = "Location permission is required. Please allow location access in your browser settings to proceed.";
        if (error.code === error.POSITION_UNAVAILABLE) {
          errorMsg = "Location is unavailable. Please turn on your device GPS / Location services.";
        } else if (error.code === error.TIMEOUT) {
          errorMsg = "Location request timed out. Please tap Try Again.";
        }
        setLocationError(errorMsg);
        toast.error(errorMsg);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  // 2. Fetch QR Data if tokenParam exists
  useEffect(() => {
    if (!tokenParam) return;
    const fetchQR = async () => {
      try {
        const response = await apiconnector<any>(
          "POST",
          `${VERIFICATION_QR_ASSETS}/${tokenParam}`,
          {},
          token ? { Authorization: `Bearer ${token}` } : undefined
        );
        if (response?.data?.data) {
          const res = response.data.data;
          setQrData({
            bannerUrl: res.bannerUrl,
            logoUrl: res.logoUrl,
            baseAmount: res.baseAmount ?? 5,
            tokenNumber: res.tokenNumber || `BT-${tokenParam.slice(0, 4)}`,
          });
          if (res.baseAmount) setAmount(res.baseAmount);
        }
      } catch (err) {
        console.warn("Could not fetch QR token data from backend:", err);
      }
    };
    fetchQR();
  }, [tokenParam, token]);

  // 3. Countdown timer for OTP
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (step === 2 && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [step, timer]);

  // 4. Auto-focus and WebOTP API for Step 2
  useEffect(() => {
    if (step === 2) {
      setTimeout(() => {
        otpInputRef.current?.focus();
      }, 150);

      // WebOTP API for zero-touch autofill on Android Chrome
      if ("OTPCredential" in window) {
        const ac = new AbortController();
        (navigator as any).credentials
          ?.get({
            otp: { transport: ["sms"] },
            signal: ac.signal,
          })
          .then((otpCredential: any) => {
            if (otpCredential?.code) {
              const digits = otpCredential.code.replace(/\D/g, "").slice(0, 6);
              if (digits) {
                setOtp(digits);
                if (digits.length === 6) {
                  triggerVerifyOtp(digits);
                }
              }
            }
          })
          .catch(() => {});

        return () => {
          ac.abort();
        };
      }
    }
  }, [step]);

  // 5. Processing Animation Simulation & API call
  useEffect(() => {
    let progressTimer: ReturnType<typeof setInterval> | null = null;
    if (step === 4) {
      setAnimationDone(false);
      setProcessingProgress(15);
      setTimeLeft(6);
      setProcessingStage("verified");

      const startTime = Date.now();
      const duration = 6000; // 6 seconds

      progressTimer = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(Math.round((elapsed / duration) * 100), 100);
        setProcessingProgress(progress);

        const remainingSeconds = Math.max(0, Math.ceil((duration - elapsed) / 1000));
        setTimeLeft(remainingSeconds);

        if (progress > 35 && progress < 70) {
          setProcessingStage("checked");
        } else if (progress >= 70) {
          setProcessingStage("sending");
        }

        if (progress >= 100) {
          if (progressTimer) clearInterval(progressTimer);
          setTimeout(() => {
            setAnimationDone(true);
          }, 350);
        }
      }, 200);
    }
    return () => {
      if (progressTimer) clearInterval(progressTimer);
    };
  }, [step]);

  useEffect(() => {
    if (step === 4 && animationDone && payoutConfirmed) setStep(5);
  }, [step, animationDone, payoutConfirmed]);

  // Handle phone change
  const handlePhoneInput = (val: string) => {
    const digitsOnly = val.replace(/\D/g, "").slice(0, 10);
    setPhoneNumber(digitsOnly);
  };

  // Step 1 Validation & Mandatory Location Check
  const handleProceedToOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!fullName.trim()) {
      toast.error("Please enter your full name");
      return;
    }
    if (phoneNumber.length !== 10) {
      toast.error("Please enter a valid 10-digit mobile number");
      return;
    }

    // Mandatory Location Check before sending OTP
    if (!userLocation) {
      setShowLocationModal(true);
      requestLocation(true);
      return;
    }

    executeProceedToOtp(userLocation);
  };

  // Send OTP once location is confirmed
  const executeProceedToOtp = async (location: { latitude: number; longitude: number }) => {
    if (!tokenParam) {
      toast.error("Invalid or missing QR code. Please scan the QR again.");
      return;
    }
    setIsSendingOtp(true);
    try {
      try {
        const verifyRes = await apiconnector<any>(
          "POST",
          VERIFY_QR,
          {
            fullName,
            phoneNumber,
            qrId: tokenParam,
            lattitude: location.latitude.toString(),
            longitude: location.longitude.toString(),
          },
          token ? { Authorization: `Bearer ${token}` } : undefined
        );
        if (verifyRes?.data?.status === false) {
          toast.error(verifyRes.data.message || "This QR code cannot be redeemed.");
          return;
        }
      } catch (err: any) {
        toast.error(err?.response?.data?.message || "This QR code cannot be redeemed.");
        return;
      }

      const response = await apiconnector<any>(
        "GET",
        `${SEND_OTP_QR}?phoneNumber=${encodeURIComponent(phoneNumber)}`,
        undefined,
        token ? { Authorization: `Bearer ${token}` } : undefined
      );
      const newOtpToken = response?.data?.data?.token;
      if (!newOtpToken) {
        toast.error(response?.data?.message || "Unable to send OTP. Please try again.");
        return;
      }
      setOtpToken(newOtpToken);

      setTimer(30);
      setOtp("");
      setStep(2);
    } catch (error) {
      console.error(error);
      toast.error("Unable to send OTP. Please try again.");
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Handle OTP input changes (supports manual typing + SMS autofill + paste)
  const handleOtpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleanDigits = e.target.value.replace(/\D/g, "").slice(0, 6);
    setOtp(cleanDigits);

    // Auto verify if 6 digits reached via autofill or typing
    if (cleanDigits.length === 6) {
      triggerVerifyOtp(cleanDigits);
    }
  };

  // Step 2 -> Verify OTP
  const triggerVerifyOtp = async (codeToVerify?: string) => {
    const otpCode = codeToVerify || otp;
    if (otpCode.length < 6) {
      toast.error("Please enter the complete 6-digit code");
      return;
    }

    if (!otpToken) {
      toast.error("OTP session expired. Please resend the OTP.");
      return;
    }

    setIsVerifying(true);
    try {
      const res = await apiconnector<any>(
        "GET",
        `${VERIFY_OTP}?token=${encodeURIComponent(otpToken)}&otp=${encodeURIComponent(otpCode)}`,
        undefined,
        token ? { Authorization: `Bearer ${token}` } : undefined
      );
      const newClaimToken = res?.data?.data?.claimToken;
      if (res?.data?.status === false || !newClaimToken) {
        toast.error(res?.data?.message || "Invalid OTP. Please try again.");
        setOtp("");
        return;
      }
      setClaimToken(newClaimToken);
      setStep(3);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Invalid OTP. Please try again.");
      setOtp("");
    } finally {
      setIsVerifying(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (timer > 0) return;
    setTimer(30);
    setOtp("");
    try {
      const response = await apiconnector<any>(
        "GET",
        `${SEND_OTP_QR}?phoneNumber=${encodeURIComponent(phoneNumber)}`,
        undefined,
        token ? { Authorization: `Bearer ${token}` } : undefined
      );
      if (!response?.data?.data?.token) {
        toast.error(response?.data?.message || "Unable to resend OTP. Please try again.");
        return;
      }
      setOtpToken(response.data.data.token);
      toast.success("OTP resent successfully");
      setTimeout(() => otpInputRef.current?.focus(), 100);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Unable to resend OTP. Please try again.");
    }
  };

  // Step 3 -> Receive ₹5 (Submit payout)
  const handleReceivePayout = async () => {
    if (paymentMethod === "upi") {
      if (!vpa.trim() || !vpa.includes("@")) {
        toast.error("Please enter a valid UPI ID (e.g. name@bank)");
        return;
      }
    } else {
      if (!accountNumber || accountNumber.length < 9) {
        toast.error("Please enter a valid account number (9 to 18 digits)");
        return;
      }
      if (!ifscCode.trim()) {
        toast.error("Please enter an IFSC code");
        return;
      }
    }

    if (!tokenParam || !userLocation) {
      toast.error("Missing QR code or location. Please start again.");
      return;
    }

    if (!claimToken) {
      toast.error("Mobile verification expired. Please verify OTP again.");
      setStep(1);
      return;
    }

    setPayoutConfirmed(false);
    setStep(4); // Move to processing animation screen

    try {
      const response = await apiconnector<any>(
        "POST",
        CREATE_PAYOUT,
        {
          qrID: tokenParam,
          claimToken,
          paymentMode: paymentMethod,
          amount: amount.toString(),
          beneAcc: paymentMethod === "bank" ? accountNumber : undefined,
          beneIfsc: paymentMethod === "bank" ? ifscCode : undefined,
          beneName: fullName,
          vpa: paymentMethod === "upi" ? vpa : undefined,
          fullName,
          email: email || undefined,
          mobileNumber: phoneNumber,
          remarks: "Cash token redemption",
          lattitude: userLocation.latitude.toString(),
          longitude: userLocation.longitude.toString(),
        },
        token ? { Authorization: `Bearer ${token}` } : undefined
      );

      const txnId = response?.data?.data?.transactionID;
      if (response?.data?.status === false || !txnId) {
        toast.error(response?.data?.message || "Payout could not be processed. Please try again.");
        setStep(3);
        return;
      }
      setTransactionId(txnId);
      setPayoutConfirmed(true);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Payout could not be processed. Please try again.");
      setStep(3);
    }
  };

  const handleCopyReference = () => {
    const ref = transactionId || "-";
    navigator.clipboard.writeText(ref);
    setIsCopied(true);
    toast.success("Reference number copied!");
    setTimeout(() => setIsCopied(false), 2000);
  };

  const formattedDateTime = () => {
    const now = new Date();
    return now.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const destinationDisplay =
    paymentMethod === "upi"
      ? (vpa || "7380692647@ybl")
      : (accountNumber ? `•••• ${accountNumber.slice(-4)}` : "•••• 4821");

  // ==========================================
  // SCREEN 4: PROCESSING ANIMATION SCREEN (DARK GREEN)
  // ==========================================
  if (step === 4) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#032a1e] via-[#053d2c] to-[#022117] text-white flex flex-col justify-between py-6 px-4 font-poppins selection:bg-emerald-500 selection:text-white">
        <div className="max-w-md w-full mx-auto flex flex-col items-center">
          {/* Top Bar */}
          <div className="w-full flex items-center justify-between mb-6">
            <img
              src={budgetreeLogo}
              alt="budgetree"
              className="h-7 w-auto"
              style={{ filter: "brightness(0) invert(1)" }}
            />
            <div className="flex items-center gap-1.5 bg-emerald-900/60 border border-emerald-600/40 text-emerald-300 text-xs font-semibold px-3 py-1 rounded-full backdrop-blur-sm">
              <span className="flex items-center justify-center w-3.5 h-3.5 rounded-full bg-emerald-500 text-white text-[10px]">
                ✓
              </span>
              Verified
            </div>
          </div>

          {/* Transfer Flow Visualizer */}
          <div className="w-full flex flex-col items-center mt-2">
            {/* Sender Badge */}
            <div className="flex items-center gap-2 bg-[#0c4a34] border border-emerald-500/30 text-white text-xs font-semibold px-4 py-1.5 rounded-full shadow-sm">
              <span className="text-emerald-300 text-[10px] uppercase font-bold tracking-wider">
                FROM
              </span>
              <img
                src={budgetreeLogo}
                alt="budgetree"
                className="h-3.5 w-auto"
                style={{ filter: "brightness(0) invert(1)" }}
              />
            </div>

            {/* Connecting Vertical Line */}
            <div className="w-0.5 h-6 bg-emerald-400/50 my-1" />

            {/* Radar / Orbit Graphic */}
            <div className="relative w-64 h-64 flex items-center justify-center">
              {/* Outer Dashed Orbit */}
              <div className="absolute inset-0 rounded-full border border-dashed border-emerald-400/30 animate-[spin_20s_linear_infinite]" />

              {/* Floating Orbit Currency Symbols & Glow dots */}
              <div className="absolute top-2 left-1/3 text-emerald-300/60 text-xs font-bold">
                ₹
              </div>
              <div className="absolute bottom-6 left-12 text-emerald-300/50 text-xs font-bold">
                ₹
              </div>
              <div className="absolute top-1/2 -right-1 text-emerald-300/70 text-xs font-bold">
                ₹
              </div>
              <div className="absolute top-12 right-6 w-1.5 h-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_#6ee7b7]" />
              <div className="absolute bottom-12 right-10 w-1.5 h-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_#6ee7b7]" />
              <div className="absolute top-1/2 -left-1 w-1.5 h-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_#6ee7b7]" />

              {/* Middle Concentric Orbit */}
              <div className="absolute inset-5 rounded-full border border-emerald-400/40" />

              {/* Rotating Progress Arc Ring */}
              <div className="absolute inset-10 rounded-full border-2 border-transparent border-t-emerald-300 border-r-emerald-300 animate-spin" />

              {/* Center Glowing Coin */}
              <div className="relative w-28 h-28 rounded-full bg-gradient-to-br from-[#10b981] to-[#059669] flex items-center justify-center text-white text-3xl font-extrabold shadow-[0_0_40px_rgba(16,185,129,0.7)] border-2 border-emerald-200">
                <span>₹{amount}</span>
              </div>
            </div>

            {/* Connecting Vertical Line */}
            <div className="w-0.5 h-6 bg-emerald-400/50 my-1" />

            {/* Destination Pill Card */}
            <div className="bg-white text-emerald-950 px-6 py-2.5 rounded-full shadow-lg flex items-center gap-3">
              <span className="text-amber-500 text-lg">⚡</span>
              <div className="flex flex-col text-left">
                <span className="text-[10px] text-emerald-700 font-extrabold uppercase tracking-wider">
                  TO · {paymentMethod === "upi" ? "UPI" : "BANK"}
                </span>
                <span className="text-sm font-bold text-gray-900 tracking-tight">
                  {destinationDisplay}
                </span>
              </div>
            </div>
          </div>

          {/* Heading & Subtext */}
          <div className="text-center mt-6">
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Your ₹{amount} is on the move
            </h2>
            <p className="text-xs text-emerald-200/80 mt-1">
              Sit tight, this usually takes about 6 seconds.
            </p>
          </div>

          {/* Progress Bar */}
          <div className="w-full mt-6 px-2">
            <div className="w-full bg-emerald-950/80 h-2.5 rounded-full overflow-hidden border border-emerald-800/40">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-[#10b981] rounded-full transition-all duration-300"
                style={{ width: `${processingProgress}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-xs font-semibold text-emerald-200/90 mt-2 px-1">
              <span>{processingProgress}%</span>
              <span>00:0{timeLeft} left</span>
            </div>
          </div>

          {/* Status Badges */}
          <div className="flex items-center justify-center gap-2 mt-5">
            <div className="flex items-center gap-1.5 bg-[#0c4a34] border border-emerald-500/40 text-emerald-300 text-xs px-3.5 py-1.5 rounded-full">
              <Check className="w-3.5 h-3.5" />
              Verified
            </div>
            <div className="bg-[#0c4a34] border border-emerald-500/40 text-emerald-300 text-xs px-3.5 py-1.5 rounded-full">
              {paymentMethod === "upi" ? "UPI checked" : "Bank checked"}
            </div>
            <div
              className={`text-xs px-4 py-1.5 rounded-full font-bold transition ${
                processingStage === "sending"
                  ? "bg-white text-emerald-950 shadow-md animate-pulse"
                  : "bg-[#0c4a34] border border-emerald-500/40 text-emerald-300"
              }`}
            >
              Sending
            </div>
          </div>

          {/* Security Notice */}
          <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-300/80 mt-6">
            <Lock className="w-3.5 h-3.5" />
            <span>Please don't refresh or close this page</span>
          </div>
        </div>

        {/* Footer */}
        <div className="max-w-md w-full mx-auto text-center text-xs text-emerald-400/80 space-y-1 mt-8">
          <p>
            Need help?{" "}
            <a href="tel:9193911100" className="hover:underline">
              91939 11100
            </a>{" "}
            ·{" "}
            <a href="mailto:support@budgetree.in" className="hover:underline">
              support@budgetree.in
            </a>
          </p>
          <p className="flex items-center justify-center gap-1">
            <span>Secured & powered by</span>
            <img
              src={budgetreeLogo}
              alt="budgetree"
              className="h-3 w-auto inline-block"
              style={{ filter: "brightness(0) invert(1)" }}
            />
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // SCREEN 5: SUCCESS RECEIPT SCREEN
  // ==========================================
  if (step === 5) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#e8f8f2] via-[#f1fbf7] to-[#eaf7f2] text-slate-800 flex flex-col justify-between font-poppins pb-8">
        <div className="w-full">
          {/* Top Curved Dark Forest Green Arch */}
          <div className="w-full bg-[#064e3b] text-white pt-5 pb-10 px-5 rounded-b-[40px] shadow-lg relative overflow-hidden">
            <div className="max-w-md w-full mx-auto">
              {/* Header */}
              <div className="w-full flex items-center justify-between mb-5">
                <img
                  src={budgetreeLogo}
                  alt="budgetree"
                  className="h-7 w-auto"
                  style={{ filter: "brightness(0) invert(1)" }}
                />
                <div className="flex items-center gap-1.5 bg-white border border-emerald-300 text-emerald-800 text-xs font-semibold px-3 py-1 rounded-full shadow-sm">
                  <span className="flex items-center justify-center w-3.5 h-3.5 rounded-full bg-emerald-600 text-white text-[10px]">
                    ✓
                  </span>
                  Verified
                </div>
              </div>

              {/* Concentric Ripple Checkmark */}
              <div className="flex flex-col items-center mt-3">
                <div className="relative w-28 h-28 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping" />
                  <div className="absolute inset-2 rounded-full bg-emerald-500/30" />
                  <div className="relative w-16 h-16 rounded-full bg-[#10b981] flex items-center justify-center text-white text-3xl font-bold shadow-[0_0_30px_rgba(16,185,129,0.8)] border border-emerald-300">
                    <Check className="w-9 h-9 stroke-[3]" />
                  </div>
                </div>

                <h1 className="text-2xl font-bold text-white text-center mt-2 tracking-tight">
                  ₹{amount} is on its way!
                </h1>
                <p className="text-xs text-emerald-100/90 text-center mt-1">
                  Sent to {destinationDisplay}
                </p>
              </div>
            </div>
          </div>

          {/* Receipt Card with Ticket Cutouts */}
          <div className="max-w-md w-full mx-auto px-4 -mt-4">
            <div className="bg-white rounded-3xl p-5 shadow-xl border border-emerald-100/80 relative overflow-hidden">
              {/* Left & Right Cutout Notches */}
              <div className="absolute -left-3 top-[32%] -translate-y-1/2 w-6 h-6 rounded-full bg-[#eef8f3]" />
              <div className="absolute -right-3 top-[32%] -translate-y-1/2 w-6 h-6 rounded-full bg-[#eef8f3]" />

              {/* Amount Row */}
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-gray-500 font-medium">Amount received</p>
                  <p className="text-3xl font-extrabold text-emerald-950 mt-0.5 tracking-tight">
                    ₹{Number(amount).toFixed(2)}
                  </p>
                </div>
                <div className="bg-emerald-100 text-emerald-800 text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1.5">
                  <span className="flex items-center justify-center w-3.5 h-3.5 rounded-full bg-emerald-600 text-white text-[9px]">
                    ✓
                  </span>
                  Success
                </div>
              </div>

              {/* Dashed line */}
              <div className="border-t border-dashed border-gray-200 my-4" />

              {/* Details Key-Value List - Fully Responsive */}
              <div className="space-y-3 text-sm">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-gray-500 font-normal shrink-0">Paid to</span>
                  <span className="text-emerald-950 font-bold truncate text-right">
                    {fullName || "ffh"} · {paymentMethod.toUpperCase()}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-gray-500 font-normal shrink-0">From</span>
                  <span className="text-emerald-950 font-bold text-right">Budgetree Technology</span>
                </div>

                {/* Reference no. - Fully Responsive on all screen sizes */}
                <div className="flex flex-wrap sm:flex-nowrap justify-between items-center gap-1.5 py-0.5">
                  <span className="text-gray-500 font-normal shrink-0">Reference no.</span>
                  <div className="flex items-center gap-1.5 sm:gap-2 max-w-full min-w-0">
                    <span className="text-emerald-950 font-bold font-mono text-xs sm:text-sm tracking-tight truncate max-w-[150px] sm:max-w-[200px]">
                      {transactionId || "-"}
                    </span>
                    <button
                      onClick={handleCopyReference}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 px-2 py-0.5 rounded-lg flex items-center gap-1 shrink-0 cursor-pointer transition active:scale-95"
                      title="Copy reference number"
                    >
                      <Copy className="w-3 h-3" />
                      {isCopied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>

                <div className="flex justify-between items-center gap-2">
                  <span className="text-gray-500 font-normal shrink-0">Date & time</span>
                  <span className="text-emerald-950 font-bold text-right text-xs sm:text-sm">
                    {formattedDateTime()}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-gray-500 font-normal shrink-0">Claim location</span>
                  <span className="text-emerald-950 font-bold text-right text-xs sm:text-sm">
                    {userLocation
                      ? `${userLocation.latitude.toFixed(3)}, ${userLocation.longitude.toFixed(3)}`
                      : "Not available"}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-gray-500 font-normal shrink-0">Receipt sent to</span>
                  <span className="text-emerald-950 font-bold truncate text-right text-xs sm:text-sm max-w-[190px]">
                    {email || (phoneNumber ? `${phoneNumber}@sms` : "raj@gmail.com")}
                  </span>
                </div>
              </div>
            </div>

            {/* Done Action Button */}
            <div className="mt-6">
              <button
                onClick={() => {
                  if (onDone) onDone();
                  window.open("https://www.budgetree.in", "_self");
                }}
                className="w-full bg-[#0a4632] hover:bg-[#073626] text-white py-3.5 rounded-full font-semibold text-base shadow-lg transition active:scale-[0.99]"
              >
                Done
              </button>
              <p className="text-xs text-emerald-800 font-medium text-center mt-2">
                Takes you to www.budgetree.in
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="max-w-md w-full mx-auto text-center text-xs text-emerald-900/80 space-y-1 mt-8 px-4">
          <p>
            Need help?{" "}
            <a href="tel:9193911100" className="hover:underline font-semibold">
              91939 11100
            </a>{" "}
            ·{" "}
            <a href="mailto:support@budgetree.in" className="hover:underline font-semibold">
              support@budgetree.in
            </a>
          </p>
          <p className="flex items-center justify-center gap-1">
            <span>Secured & powered by</span>
            <img
              src={budgetreeLogo}
              alt="budgetree"
              className="h-3.5 w-auto inline-block"
              style={{
                filter:
                  "brightness(0) saturate(100%) invert(18%) sepia(40%) saturate(1200%) hue-rotate(115deg) brightness(0.45)",
              }}
            />
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // SCREENS 1, 2, 3: LANDING, OTP, PAYMENT METHOD
  // ==========================================
  const isUpiValid = vpa.trim().length > 0 && vpa.includes("@");
  const isBankValid = accountNumber.length >= 9 && ifscCode.trim().length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#e8f8f2] via-[#f1fbf7] to-[#eaf7f2] text-slate-800 flex flex-col justify-between py-5 px-4 font-poppins selection:bg-emerald-500 selection:text-white">
      <div className="max-w-md w-full mx-auto flex flex-col">
        {/* Top Header Bar */}
        <div className="w-full flex items-center justify-between mb-5">
          <img
            src={budgetreeLogo}
            alt="budgetree"
            className="h-7 w-auto"
            style={{
              filter:
                "brightness(0) saturate(100%) invert(18%) sepia(40%) saturate(1200%) hue-rotate(115deg) brightness(0.45)",
            }}
          />
          <div className="flex items-center gap-1.5 bg-white border border-emerald-300 text-emerald-800 text-xs font-semibold px-3 py-1 rounded-full shadow-sm">
            <span className="flex items-center justify-center w-3.5 h-3.5 rounded-full bg-emerald-600 text-white text-[10px]">
              ✓
            </span>
            Verified
          </div>
        </div>

        {/* Step 1 ONLY: Fluid & Fully Responsive Banner Box & Circular Logo */}
        {step === 1 && (
          <div className="w-full mb-6">
            <div className="relative w-full">
              {/* As tall as the banner itself, so none of it is cut off */}
              <div className="w-full min-h-[130px] border-2 border-dashed border-emerald-400/80 bg-[#d8f3e5]/50 rounded-2xl flex flex-col items-center justify-center overflow-hidden relative shadow-sm">
                {qrData?.bannerUrl && !bannerError ? (
                  <img
                    src={qrData.bannerUrl}
                    alt="Campaign banner"
                    className="w-full h-auto max-h-[260px] object-contain object-center"
                    onError={() => setBannerError(true)}
                  />
                ) : null}
              </div>

              {/* Circular Avatar Overlapping at Bottom Center - Fully Scaled */}
              <div className="absolute -bottom-8 sm:-bottom-10 left-1/2 -translate-x-1/2 w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white border-4 border-white shadow-lg ring-1 ring-emerald-100 flex items-center justify-center overflow-hidden p-1.5 sm:p-2 z-10">
                {qrData?.logoUrl && !logoError ? (
                  <img
                    src={qrData.logoUrl}
                    alt="Campaign Logo"
                    className="w-full h-full object-contain"
                    onError={() => setLogoError(true)}
                  />
                ) : (
                  <img
                    src={budgetreeLogo}
                    alt="budgetree"
                    className="w-12 sm:w-14 h-auto object-contain"
                    style={{
                      filter:
                        "brightness(0) saturate(100%) invert(18%) sepia(40%) saturate(1200%) hue-rotate(115deg) brightness(0.45)",
                    }}
                  />
                )}
              </div>
            </div>

            {/* Title after the overlapping logo with adaptive spacing */}
            <h1 className="text-xl sm:text-2xl font-bold text-[#064e3b] text-center mt-10 sm:mt-12 mb-2 tracking-tight">
              Claim your cash token
            </h1>
          </div>
        )}

        {/* Ticket Voucher Card (Common to Steps 1, 2, 3) */}
        <div className="w-full bg-gradient-to-br from-[#0c4a34] via-[#09402c] to-[#042a1d] text-white rounded-2xl p-5 relative overflow-hidden shadow-lg mb-5">
          {/* Ticket Cutout Notches */}
          <div className="absolute -left-3 top-[62%] -translate-y-1/2 w-6 h-6 rounded-full bg-[#eef8f3]" />
          <div className="absolute -right-3 top-[62%] -translate-y-1/2 w-6 h-6 rounded-full bg-[#eef8f3]" />

          {/* Top Half */}
          <div className="flex justify-between items-center">
            <div>
              <p className="text-xs text-emerald-200/90 font-medium">Cash token worth</p>
              <p className="text-3xl font-extrabold text-white tracking-tight mt-0.5">
                ₹{Number(amount).toFixed(2)}
              </p>
            </div>
            <div className="w-12 h-12 rounded-full bg-[#10b981] flex items-center justify-center text-white text-xl font-bold shadow-[0_0_24px_rgba(16,185,129,0.55)] border border-emerald-300/40">
              ₹
            </div>
          </div>

          {/* Dashed Separator */}
          <div className="border-t border-dashed border-emerald-400/30 my-3.5 mx-1" />

          {/* Bottom Half */}
          <div className="flex justify-between items-center text-xs">
            <span className="text-emerald-100 font-medium">
              Token {qrData.tokenNumber || "BT-4821"}
            </span>
            <span className="text-emerald-300 font-semibold">
              Step {step === 3 ? "2 of 2" : "1 of 2"}
            </span>
          </div>
        </div>

        {/* STEP 1: INITIAL PHONE & NAME INPUT */}
        {step === 1 && (
          <form onSubmit={handleProceedToOtp} className="space-y-4">
            <div>
              <label className="text-sm font-semibold text-emerald-950 mb-1.5 block">
                Full name
              </label>
              <input
                type="text"
                placeholder="Enter your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-white border border-emerald-200/90 rounded-2xl px-4 py-3.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-emerald-950 mb-1.5 block">
                Mobile number
              </label>
              <div className="flex gap-2">
                <div className="flex items-center gap-1.5 bg-white border border-emerald-200/90 rounded-2xl px-3.5 py-3.5 text-sm font-semibold text-gray-800 shadow-sm shrink-0">
                  <span>🇮🇳</span>
                  <span>+91</span>
                </div>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="10-digit number"
                  value={phoneNumber}
                  onChange={(e) => handlePhoneInput(e.target.value)}
                  className="flex-1 bg-white border border-emerald-200/90 rounded-2xl px-4 py-3.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSendingOtp || phoneNumber.length !== 10 || !fullName.trim()}
              className={`w-full py-3.5 rounded-full font-semibold text-base shadow-md transition mt-4 flex items-center justify-center gap-2 ${
                phoneNumber.length === 10 && fullName.trim()
                  ? "bg-[#0a4632] hover:bg-[#073626] text-white"
                  : "bg-[#83a998] text-white/90 cursor-not-allowed"
              }`}
            >
              {isSendingOtp ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Sending code...
                </>
              ) : (
                "Continue"
              )}
            </button>
          </form>
        )}

        {/* STEP 2: OTP VERIFICATION WITH 100% RELIABLE AUTOFILL */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-semibold text-emerald-950 mb-1.5 block">
                Full name
              </label>
              <input
                type="text"
                readOnly
                value={fullName}
                className="w-full bg-emerald-50/60 border border-emerald-200/80 rounded-2xl px-4 py-3.5 text-sm font-medium text-emerald-950 shadow-sm cursor-not-allowed"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-sm font-semibold text-emerald-950">Mobile number</label>
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setOtp("");
                  }}
                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-800 cursor-pointer"
                >
                  Change
                </button>
              </div>
              <div className="flex gap-2">
                <div className="flex items-center gap-1.5 bg-white border border-emerald-200/90 rounded-2xl px-3.5 py-3.5 text-sm font-semibold text-gray-800 shadow-sm shrink-0">
                  <span>🇮🇳</span>
                  <span>+91</span>
                </div>
                <input
                  type="text"
                  readOnly
                  value={phoneNumber}
                  className="flex-1 bg-emerald-50/60 border border-emerald-200/80 rounded-2xl px-4 py-3.5 text-sm font-medium text-emerald-950 shadow-sm cursor-not-allowed"
                />
              </div>
            </div>

            {/* OTP Code Prompt */}
            <div className="pt-2">
              <p className="text-sm font-semibold text-emerald-950 mb-3">
                Enter the code sent to +91 {phoneNumber}
              </p>

              {/* 6 Digit OTP Container with Underlying Real Input for 100% working Mobile SMS Autofill */}
              <div
                className="relative w-full my-1 cursor-text"
                onClick={() => otpInputRef.current?.focus()}
              >
                {/* Native hidden input that captures SMS OTP, iCloud Passwords, Android autofill, typing & paste */}
                <input
                  ref={otpInputRef}
                  type="tel"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  name="one-time-code"
                  id="otp-input"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={otp}
                  onChange={handleOtpChange}
                  onPaste={(e) => {
                    e.preventDefault();
                    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
                    if (pasted) {
                      setOtp(pasted);
                      if (pasted.length === 6) {
                        triggerVerifyOtp(pasted);
                      }
                    }
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 z-20 cursor-text text-transparent selection:bg-transparent"
                  autoFocus
                />

                {/* 6 Visual OTP Boxes matching the exact screenshot UI */}
                <div className="flex justify-between gap-2 pointer-events-none">
                  {[0, 1, 2, 3, 4, 5].map((idx) => {
                    const char = otp[idx] || "";
                    const isCurrent = otp.length === idx;
                    const isFilled = Boolean(char);

                    return (
                      <div
                        key={idx}
                        className={`flex-1 h-14 rounded-2xl flex items-center justify-center text-xl font-bold shadow-sm transition-all duration-150 ${
                          isCurrent
                            ? "bg-white border-2 border-emerald-600 ring-2 ring-emerald-500/20 text-emerald-950 scale-[1.02]"
                            : isFilled
                            ? "bg-[#eaf7f1] border border-emerald-400 text-emerald-950"
                            : "bg-[#eaf7f1] border border-emerald-300/80 text-emerald-950/40"
                        }`}
                      >
                        {char}
                        {isCurrent && !char && (
                          <span className="w-0.5 h-6 bg-emerald-600 animate-pulse rounded-full" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Resend Timer Pill */}
              <div className="flex justify-end mt-3">
                {timer > 0 ? (
                  <div className="bg-emerald-100/80 text-emerald-800 text-xs font-semibold px-3.5 py-1.5 rounded-full">
                    Resend in 00:{timer < 10 ? `0${timer}` : timer}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    className="text-xs font-bold text-emerald-700 hover:text-emerald-900 underline cursor-pointer"
                  >
                    Resend OTP
                  </button>
                )}
              </div>
            </div>

            {/* Action Button */}
            <button
              type="button"
              onClick={() => triggerVerifyOtp()}
              disabled={isVerifying || otp.length < 6}
              className={`w-full py-3.5 rounded-full font-semibold text-base shadow-md transition mt-4 flex items-center justify-center gap-2 ${
                otp.length === 6
                  ? "bg-[#0a4632] hover:bg-[#073626] text-white cursor-pointer"
                  : "bg-[#83a998] text-white/90 cursor-not-allowed"
              }`}
            >
              {isVerifying ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Verifying...
                </>
              ) : (
                "Verify OTP"
              )}
            </button>
          </div>
        )}

        {/* STEP 3: WHERE SHOULD WE SEND ₹5? (UPI & BANK) */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#064e3b] tracking-tight">
              Where should we send ₹{amount}?
            </h2>

            {/* Tab Selector: UPI vs Bank Account */}
            <div className="bg-emerald-100/60 p-1.5 rounded-2xl flex gap-1.5 border border-emerald-200/60 shadow-inner">
              {/* <button
                type="button"
                onClick={() => setPaymentMethod("upi")}
                className={`flex-1 py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition ${
                  paymentMethod === "upi"
                    ? "bg-white text-emerald-950 shadow-sm"
                    : "text-emerald-800/80 hover:text-emerald-950"
                }`}
              >
                <span className="text-amber-500">⚡</span> UPI
              </button> */}
              <button
                type="button"
                onClick={() => setPaymentMethod("bank")}
                className={`flex-1 py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition ${
                  paymentMethod === "bank"
                    ? "bg-white text-emerald-950 shadow-sm"
                    : "text-emerald-800/80 hover:text-emerald-950"
                }`}
              >
                <span>🏛️</span> Bank account
              </button>
            </div>

            {/* UPI Option */}
            {paymentMethod === "upi" && (
              <div className="space-y-4 pt-1">
                <div>
                  <label className="text-sm font-semibold text-emerald-950 mb-1.5 block">
                    UPI ID
                  </label>
                  <input
                    type="text"
                    placeholder="name@bank"
                    value={vpa}
                    onChange={(e) => setVpa(e.target.value)}
                    className="w-full bg-white border border-emerald-200/90 rounded-2xl px-4 py-3.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
                  />
                </div>

                {/* Info Callout */}
                <div className="bg-emerald-100/70 text-emerald-900 text-xs py-2.5 px-4 rounded-2xl flex items-center gap-2 font-medium">
                  <span className="text-amber-600 font-bold">⚡</span>
                  UPI payouts usually land in under 30 seconds.
                </div>

                {/* Email Option */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-sm font-semibold text-emerald-950">Email ID</label>
                    <span className="text-[11px] font-bold text-emerald-600 tracking-wider">
                      OPTIONAL
                    </span>
                  </div>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-white border border-emerald-200/90 rounded-2xl pl-11 pr-4 py-3.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1.5 ml-1">
                    We'll send your payment receipt here.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleReceivePayout}
                  disabled={!isUpiValid}
                  className={`w-full py-3.5 rounded-full font-semibold text-base shadow-md transition active:scale-[0.99] mt-6 ${
                    isUpiValid
                      ? "bg-[#0a4632] hover:bg-[#073626] text-white"
                      : "bg-[#83a998] text-white/90 cursor-not-allowed"
                  }`}
                >
                  Receive ₹{amount}
                </button>
              </div>
            )}

            {/* Bank Account Option - ONLY 1 TIME Account Number */}
            {paymentMethod === "bank" && (
              <div className="space-y-4 pt-1">
                <div>
                  <label className="text-sm font-semibold text-emerald-950 mb-1.5 block">
                    Account number
                  </label>
                  <input
                    type="text"
                    placeholder="9 to 18 digits"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ""))}
                    className="w-full bg-white border border-emerald-200/90 rounded-2xl px-4 py-3.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-emerald-950 mb-1.5 block">
                    IFSC code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. SBIN0001234"
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                    className="w-full bg-white border border-emerald-200/90 rounded-2xl px-4 py-3.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 uppercase shadow-sm"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-sm font-semibold text-emerald-950">Email ID</label>
                    <span className="text-[11px] font-bold text-emerald-600 tracking-wider">
                      OPTIONAL
                    </span>
                  </div>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-white border border-emerald-200/90 rounded-2xl pl-11 pr-4 py-3.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1.5 ml-1">
                    We'll send your payment receipt here.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleReceivePayout}
                  disabled={!isBankValid}
                  className={`w-full py-3.5 rounded-full font-semibold text-base shadow-md transition active:scale-[0.99] mt-6 ${
                    isBankValid
                      ? "bg-[#0a4632] hover:bg-[#073626] text-white"
                      : "bg-[#83a998] text-white/90 cursor-not-allowed"
                  }`}
                >
                  Receive ₹{amount}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mandatory Location Modal */}
      {showLocationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-emerald-100 flex flex-col items-center text-center relative">
            <div className="w-16 h-16 rounded-full bg-emerald-100/80 border-2 border-emerald-200 flex items-center justify-center text-emerald-800 mb-4 shadow-inner">
              <MapPin className="w-8 h-8 text-emerald-700 animate-bounce" />
            </div>

            <h3 className="text-xl font-bold text-emerald-950 tracking-tight">
              Location Access Required
            </h3>

            <p className="text-xs text-gray-600 mt-2 leading-relaxed">
              To claim your cash token, location verification is{" "}
              <span className="font-semibold text-emerald-800">mandatory</span>.
              Please enable location permissions to continue.
            </p>

            {locationError && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl p-3 mt-3.5 text-left w-full flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <div className="flex-1">
                  <p className="font-semibold text-red-800">Permission Needed</p>
                  <p className="mt-0.5 text-[11px] leading-tight text-red-600">
                    {locationError}
                  </p>
                  <p className="mt-1 text-[10px] text-gray-500">
                    Tip: Tap the lock/tune icon in your browser address bar and switch Location to "Allow", then tap Try Again.
                  </p>
                </div>
              </div>
            )}

            <div className="w-full space-y-2 mt-5">
              <button
                type="button"
                onClick={() => requestLocation(true)}
                disabled={isDetectingLocation}
                className="w-full bg-[#0a4632] hover:bg-[#073626] text-white py-3.5 rounded-full font-semibold text-sm shadow-md transition flex items-center justify-center gap-2 active:scale-95 disabled:opacity-60"
              >
                {isDetectingLocation ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Detecting location...
                  </>
                ) : (
                  <>
                    <Compass className="w-4 h-4" />
                    {locationError ? "Try Again" : "Enable Location"}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowLocationModal(false)}
                className="w-full py-2 text-xs font-semibold text-gray-400 hover:text-gray-600 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer (Screens 1, 2, 3) */}
      <div className="max-w-md w-full mx-auto text-center text-xs text-emerald-900/80 space-y-1 mt-8">
        <p>
          Need help?{" "}
          <a href="tel:9193911100" className="hover:underline font-semibold">
            91939 11100
          </a>{" "}
          ·{" "}
          <a href="mailto:support@budgetree.in" className="hover:underline font-semibold">
            support@budgetree.in
          </a>
        </p>
        <p className="flex items-center justify-center gap-1">
          <span>Secured & powered by</span>
          <img
            src={budgetreeLogo}
            alt="budgetree"
            className="h-3.5 w-auto inline-block"
            style={{
              filter:
                "brightness(0) saturate(100%) invert(18%) sepia(40%) saturate(1200%) hue-rotate(115deg) brightness(0.45)",
            }}
          />
        </p>
      </div>
    </div>
  );
};

export default CashTokenClaim;
