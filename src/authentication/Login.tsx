import { useState, useEffect, useRef, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { OTP_API } from "../apis/all-api";
import { apiconnector } from "../utils/apiconnector";
import Cookies from "js-cookie";
import { HOME_PATH } from "../utils/routes";
import OTPInput from "react-otp-input";
import { Mail, Phone, ArrowLeft, CheckCircle2 } from "lucide-react";
import { BudgetreeBrand } from "./budgetree-brand";
import BudgetreeTreeIcon from "./budgetree-tree-icon";

/** Seconds before another code can be asked for. */
const RESEND_AFTER = 30;

const Login = () => {
  const navigate = useNavigate();
  const { SEND_OTP, VERIFY_OTP_LOGIN } = OTP_API;
  const [showOtpStep, setShowOtpStep] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpToken, setOtpToken] = useState("");
  /** Changes to start the code boxes afresh, with the cursor in the first one */
  const [codeEntry, setCodeEntry] = useState(0);
  const [timer, setTimer] = useState(RESEND_AFTER);
  const [emailOrPhone, setEmailOrPhone] = useState("");
  const [inputType, setInputType] = useState<"email" | "phone">("email");
  const [isLoading, setIsLoading] = useState(false);
  // Set at once, unlike state: a second quick click must not send a second code
  const sending = useRef(false);

  useEffect(() => {
    let countdown: ReturnType<typeof setInterval> | undefined;
    if (showOtpStep && timer > 0) {
      countdown = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (countdown) clearInterval(countdown);
    };
  }, [showOtpStep, timer]);

  const detectInputType = (value: string): "email" | "phone" => {
    const phoneRegex = /^[\d\s\+\-\(\)]+$/;
    const isPhone =
      phoneRegex.test(value) && value.replace(/\D/g, "").length >= 10;
    return isPhone ? "phone" : "email";
  };

  /** Where the server sends the code for this kind of login. */
  const codeSentTo =
    inputType === "phone" ? "to your registered mobile number" : "to your registered email address";

  const normalizeEmail = (value: string) => value.replace(/\s+/g, "").toLowerCase();

  const getErrorMessage = (
    error: any,
    fallback: string = "Something went wrong"
  ): string => {
    if (typeof error === "string") return error;
    if (!error) return fallback;

    let message: any = null;

    if (
      error?.response?.message &&
      typeof error.response.message === "string"
    ) {
      message = error.response.message;
    } else if (
      error?.response?.data?.message &&
      typeof error.response.data.message === "string"
    ) {
      message = error.response.data.message;
    } else if (error?.message && typeof error.message === "string") {
      message = error.message;
    } else if (error?.data?.message && typeof error.data.message === "string") {
      message = error.data.message;
    } else if (
      error?.response?.data &&
      typeof error.response.data === "string"
    ) {
      message = error.response.data;
    }

    if (typeof message === "string" && message.trim()) {
      return message.trim();
    }

    if (message && typeof message === "object") {
      if (message.message && typeof message.message === "string") {
        return message.message;
      }
    }

    return fallback;
  };

  const onChangeHandler = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEmailOrPhone(value);
    const detectedType = detectInputType(value);
    setInputType(detectedType);
  };

  const submitHandler = async (e: ChangeEvent<any>) => {
    e.preventDefault();
    if (sending.current) return;
    sending.current = true;
    const toastId = toast.loading("Sending verification code...");

    try {
      setIsLoading(true);

      if (!emailOrPhone.trim()) {
        toast.error("Please enter your email or mobile number");
        toast.dismiss(toastId);
        setIsLoading(false);
        return;
      }

      const detectedType = detectInputType(emailOrPhone);
      const isPhone = detectedType === "phone";
      const phoneNumber = isPhone ? emailOrPhone.replace(/\D/g, "") : null;

      if (isPhone && (!phoneNumber || phoneNumber.length < 10)) {
        toast.error("Please enter a valid phone number");
        toast.dismiss(toastId);
        setIsLoading(false);
        return;
      }

      const otpResponse = await apiconnector<any>(
        "GET",
        isPhone
          ? `${SEND_OTP}?phoneNumber=${phoneNumber}`
          : `${SEND_OTP}?email=${encodeURIComponent(normalizeEmail(emailOrPhone))}`,
        isPhone ? { phoneNumber: phoneNumber } : { email: emailOrPhone },
        {}
      );

      const responseData = otpResponse?.data || otpResponse;
      const status = responseData?.status || responseData?.success;
      const token = responseData?.data?.token || responseData?.token;

      if (status && token) {
        setOtpToken(token);
        setShowOtpStep(true);
        setTimer(RESEND_AFTER);
        setOtp("");
        toast.dismiss(toastId);
        // The server never says whether the account exists; show its wording.
        toast.success(
          responseData?.message ||
            `OTP has been sent ${codeSentTo}`
        );
      } else {
        const errorMessage = getErrorMessage(
          responseData,
          "Failed to send verification code"
        );
        toast.error(errorMessage);
        toast.dismiss(toastId);
      }
    } catch (error: any) {
      const errorMessage = getErrorMessage(
        error,
        "Something went wrong. Please try again."
      );
      toast.error(errorMessage);
      toast.dismiss(toastId);
    } finally {
      sending.current = false;
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (sending.current || timer > 0) return;
    sending.current = true;
    const toastId = toast.loading("Resending verification code...");
    try {
      setIsLoading(true);
      const isPhone = inputType === "phone";
      const phoneNumber = isPhone ? emailOrPhone.replace(/\D/g, "") : null;

      const otpResponse = await apiconnector<any>(
        "GET",
        isPhone
          ? `${SEND_OTP}?phoneNumber=${phoneNumber}`
          : `${SEND_OTP}?email=${encodeURIComponent(normalizeEmail(emailOrPhone))}`,
        isPhone ? { phoneNumber: phoneNumber } : { email: emailOrPhone },
        {}
      );

      if (otpResponse.data?.status) {
        setOtpToken(otpResponse.data.data.token);
        setTimer(RESEND_AFTER);
        setOtp("");
        toast.dismiss(toastId);
        toast.success(
          otpResponse.data.message ||
            `OTP has been sent ${codeSentTo}`
        );
      } else {
        const errorMessage = getErrorMessage(
          otpResponse.data || otpResponse,
          "Failed to resend verification code"
        );
        toast.error(errorMessage);
        toast.dismiss(toastId);
      }
    } catch (error: any) {
      const errorMessage = getErrorMessage(
        error,
        "Failed to resend verification code"
      );
      toast.error(errorMessage);
      toast.dismiss(toastId);
    } finally {
      sending.current = false;
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) {
      toast.error("Please enter a valid 6-digit code");
      return;
    }

    const toastId = toast.loading("Verifying code...");
    try {
      const isPhone = inputType === "phone";

      const verifyBody: any = {
        otp: otp,
        token: otpToken,
      };

      if (isPhone) {
        verifyBody.phoneNumber = emailOrPhone.replace(/\D/g, "");
      } else {
        verifyBody.email = normalizeEmail(emailOrPhone);
      }

      const verifyResponse = await apiconnector<any>(
        "POST",
        VERIFY_OTP_LOGIN,
        verifyBody,
        {}
      );

      const responseData = verifyResponse?.data || verifyResponse;
      const status = responseData?.status || verifyResponse?.status === 200;
      const loginData = responseData?.data || responseData;

      const accessToken =
        loginData?.access_token ||
        responseData?.access_token ||
        verifyResponse?.data?.access_token;

      if (status && accessToken) {
        if (loginData.name) localStorage.setItem("name", loginData.name);
        if (loginData.role) localStorage.setItem("role", loginData.role);
        if (loginData.phoneNumber)
          localStorage.setItem("phone", loginData.phoneNumber);

        Cookies.set("access_token", accessToken, {
          expires: 7,
          secure: window.location.protocol === "https:",
          sameSite: "Strict",
        });

        toast.dismiss(toastId);
        toast.success("Login successful!");

        setTimeout(() => {
          navigate(HOME_PATH, { replace: true });
        }, 100);
      } else if (status) {
        toast.dismiss(toastId);
        toast.success("Verification successful!");
      } else {
        const errorMessage = getErrorMessage(
          responseData || verifyResponse,
          "Invalid verification code"
        );
        toast.error(errorMessage);
        toast.dismiss(toastId);
      }
    } catch (error: any) {
      const errorMessage = getErrorMessage(error, "Invalid verification code");
      // Refused by the server, not a lost connection: that code is no use again
      if (error?.response?.status === 400) {
        setOtp("");
        setCodeEntry((count) => count + 1);
      }
      toast.error(errorMessage);
      toast.dismiss(toastId);
    }
  };

  return (
    <div className="min-h-screen login-page flex">
      {/* Left — green panel */}
      <div className="hidden lg:flex lg:w-1/2 login-green-bg flex-col justify-between p-12 xl:p-16 relative overflow-hidden">
        {/* decorative tree watermark */}
        {/* <BudgetreeTreeIcon className="absolute -right-16 top-1/2 -translate-y-1/2 w-72 h-72 text-white opacity-[0.07] pointer-events-none" /> */}

        <BudgetreeBrand variant="white" align="left" logoClassName="h-10 w-auto" iconClassName="w-28 h-28" />

        <div className="relative z-10">
          <h1 className="text-4xl xl:text-5xl font-bold text-white leading-tight mb-5">
            Cash Token
            <br />
            Dashboard
          </h1>
          <p className="text-white/90 text-lg max-w-sm leading-relaxed">
            Sign in securely with a one-time verification code sent to your
            email or mobile number.
          </p>
        </div>

        <div className="space-y-4 relative z-10">
          {[
            "Secure OTP login",
            "Email & phone support",
            "Instant access",
          ].map((item) => (
            <div key={item} className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-white flex-shrink-0" />
              <span className="text-white text-sm font-medium">{item}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right — form panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-10 sm:px-10">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-green-200 p-8 sm:p-10">
          {/* Mobile green header */}
          <div className="lg:hidden -mx-8 -mt-8 mb-8 px-6 py-8 rounded-t-2xl text-center login-green-bg relative overflow-hidden">
            <BudgetreeTreeIcon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 text-white opacity-10 pointer-events-none" />
            <div className="relative z-10">
              <BudgetreeBrand variant="white" logoClassName="h-8 w-auto mx-auto" iconClassName="w-20 h-20" />
              <h1 className="text-lg font-bold text-white mt-3">Cash Token</h1>
            </div>
          </div>

          <div className="hidden sm:flex justify-center mb-6">
            <BudgetreeBrand
              variant="green"
              showIcon={false}
              logoClassName="h-8 w-auto"
            />
          </div>

          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold login-green-text mb-2">
              Welcome Back
            </h2>
            <p className="text-gray-500 text-sm">
              {!showOtpStep
                ? "Enter your email or mobile number to continue"
                : "Enter the 6-digit verification code"}
            </p>
          </div>

          {!showOtpStep ? (
            <form className="space-y-6" onSubmit={submitHandler}>
              <div>
                <label
                  htmlFor="email-or-mobile"
                  className="block text-sm font-semibold login-green-text mb-2"
                >
                  Email or Mobile Number
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    {inputType === "phone" ? (
                      <Phone className="h-5 w-5 login-green-accent" />
                    ) : (
                      <Mail className="h-5 w-5 login-green-accent" />
                    )}
                  </div>
                  <input
                    id="email-or-mobile"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    className="w-full pl-12 pr-4 py-3.5 rounded-lg text-gray-800 placeholder:text-gray-400 login-input transition-all"
                    placeholder="Email or Mobile Number"
                    value={emailOrPhone}
                    onChange={onChangeHandler}
                  />
                </div>
                <p className="mt-2 text-xs font-medium login-green-accent">
                  {emailOrPhone.trim()
                    ? `Code will be sent ${codeSentTo}`
                    : "Email logins get the code by email, mobile logins by SMS"}
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-lg font-semibold transition-colors login-green-btn"
              >
                {isLoading ? "Sending..." : "Send Verification Code"}
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="rounded-lg p-4 text-center login-info-box">
                <p className="text-sm text-gray-500 mb-1">Signing in as</p>
                <p className="font-semibold login-green-text">{emailOrPhone}</p>
                <p className="text-xs mt-1 font-medium login-green-accent">
                  OTP has been sent {codeSentTo}
                </p>
                <p className="text-xs mt-1 text-gray-500">
                  {inputType === "phone"
                    ? "Not received? Check that this number is the one on your account."
                    : "Not received? Check your spam folder, and that this email is the one on your account."}
                </p>
              </div>

              <div className="flex justify-center">
                <OTPInput
                  key={codeEntry}
                  shouldAutoFocus
                  value={otp}
                  onChange={setOtp}
                  numInputs={6}
                  renderSeparator={<span className="mx-1 text-green-600">-</span>}
                  renderInput={(props) => (
                    <input
                      {...props}
                      className="w-11 h-12 sm:w-12 sm:h-14 text-center text-lg font-bold rounded-lg login-input login-green-text transition-all"
                    />
                  )}
                />
              </div>

              <div className="text-center">
                {timer > 0 ? (
                  <p className="text-sm text-gray-500">
                    Resend in{" "}
                    <span className="font-bold login-green-accent">{timer}s</span>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={isLoading}
                    className="text-sm font-semibold hover:underline login-green-accent disabled:opacity-50"
                  >
                    {isLoading ? "Sending..." : "Resend code"}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleVerifyOtp}
                disabled={otp.length !== 6}
                className="w-full py-3.5 rounded-lg font-semibold transition-colors login-green-btn disabled:!bg-gray-300 disabled:!text-gray-400 disabled:cursor-not-allowed disabled:opacity-100"
              >
                Verify & Continue
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowOtpStep(false);
                  setOtp("");
                  setTimer(RESEND_AFTER);
                  setEmailOrPhone("");
                }}
                className="w-full flex items-center justify-center gap-2 text-sm text-gray-500 hover:text-[#065f46] transition py-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Change email or mobile number
              </button>
            </div>
          )}

          <p className="mt-8 text-center text-xs text-gray-400">
            By continuing, you agree to our{" "}
            <span className="font-medium login-green-accent">Terms</span> and{" "}
            <span className="font-medium login-green-accent">Privacy Policy</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
