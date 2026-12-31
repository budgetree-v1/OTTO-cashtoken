import React, { useState, type ChangeEvent } from "react";
import bgImage from "/src/assets/Desktop - 71.svg";
import { Link, useNavigate } from "react-router-dom";
import { EyeClosed, EyeIcon } from "lucide-react";
import toast from "react-hot-toast";
import Cookies from "js-cookie";
import { HOME_PATH } from "../utils/routes";
import { apiconnector } from "../utils/apiconnector";
import { AUTH_URL } from "../apis/all-api";


type Country = {
  name: string;
  flag: string;
  dialCode: string;
  code: string;
};

const countries: Country[] = [
  { name: "India", flag: "🇮🇳", dialCode: "+91", code: "IN" },
  { name: "United States", flag: "🇺🇸", dialCode: "+1", code: "US" },
  { name: "United Kingdom", flag: "🇬🇧", dialCode: "+44", code: "GB" },
  { name: "Canada", flag: "🇨🇦", dialCode: "+1", code: "CA" },
  { name: "Australia", flag: "🇦🇺", dialCode: "+61", code: "AU" },
  { name: "Germany", flag: "🇩🇪", dialCode: "+49", code: "DE" },
  { name: "France", flag: "🇫🇷", dialCode: "+33", code: "FR" },
  { name: "Japan", flag: "🇯🇵", dialCode: "+81", code: "JP" },
  { name: "China", flag: "🇨🇳", dialCode: "+86", code: "CN" },
  { name: "Brazil", flag: "🇧🇷", dialCode: "+55", code: "BR" },
  // Add more as needed
];

const SignUp: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState(countries[0]);
  const {REGISTER_URL} = AUTH_URL
  const navigate = useNavigate()
  const [formData, setformData] = useState({
   fullName: "",
   phoneNumber: 0,
    email: "",
    password: "",
    confirmPassword: "",
    panNumber: "BSPXXXXL",
  })
  const handleSignUp = async(e: ChangeEvent<HTMLFormElement>) => {
    e.preventDefault();
    const toastId = toast.loading("Signing up...");
    try {
      if(!formData.fullName || !formData.phoneNumber || !formData.email || !formData.password || !formData.confirmPassword){
        toast.error("All fields are required");
        toast.dismiss(toastId);
        return
      }
     if(formData.password !== formData.confirmPassword){
      toast.error("Passwords do not match");
      toast.dismiss(toastId);
      return;
     }

     const phoneNum = selectedCountry.dialCode + " " + formData.phoneNumber;
     const newformData = {
      fullName: formData.fullName,
      phoneNumber: phoneNum,
      email: formData.email,
      password: formData.password,
      confirmPassword: formData.confirmPassword,
      panNumber: "BSPXXXXL",
     }
     
     const response = await apiconnector<any>("POST", REGISTER_URL, newformData);
     if(response.data.status){
      const accessToken = response.data.data.access_token;
      if (accessToken) {
        Cookies.set("access_token", accessToken, {
          expires: 7,
          secure: window.location.protocol === "https:",
          sameSite: "Strict",
        });
      }
      navigate(HOME_PATH);
     }else{
      toast.error(response.data.message);
      toast.dismiss(toastId);
     }
    } catch (error) {
      console.log(error);
    }
    toast.dismiss(toastId);
  };
  return (
    <div
      className='relative flex justify-center items-center min-h-screen bg-cover bg-center'
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      {/* Sign up form box */}
      <div className='z-10 w-full max-w-md bg-white bg-opacity-95 p-8 rounded-2xl shadow-2xl border border-gray-200'>
        <h2 className='text-center text-2xl font-bold text-gray-800'>
          Sign up now
        </h2>

        <form onSubmit={handleSignUp} className='mt-6 space-y-4'>
          {/* Full Name */}
          <input
            type='text'
            placeholder='Full Name'
            onChange={(e) => setformData({...formData, fullName: e.target.value})}
            className='w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none'
          />

          {/* Email */}
          <input
            type='email'
            placeholder='Email address'
            onChange={(e) => setformData({...formData, email: e.target.value})}
            className='w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none'
          />

          {/* Country Selector + Phone */}
          <div className='flex gap-2'>
            <select
              value={selectedCountry.code}
              onChange={(e) => {
                const country = countries.find(
                  (c) => c.code === e.target.value
                );
                if (country) setSelectedCountry(country);
              }}
              className='w-1/3 px-2 py-2 border border-gray-300 rounded-md bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none'
            >
              {countries.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.flag} {country.name}
                </option>
              ))}
            </select>
            <div className='w-2/3 flex border border-gray-300 rounded-md overflow-hidden'>
              <span className='px-3 py-2 text-sm bg-gray-100 text-gray-700'>
                {selectedCountry.dialCode}
              </span>
              <input
                type='tel'
                onChange={(e) => setformData({...formData, phoneNumber: parseInt(e.target.value) || 0})}
                placeholder={`Phone number (${selectedCountry.dialCode})`}
                className='w-full px-3 py-2 focus:outline-none'
              />
            </div>
          </div>

          {/* Password */}
          <div className='relative'>
            <input
              type={showPassword ? "text" : "password"}
              placeholder='Password'
              onChange={(e) => setformData({...formData, password: e.target.value})}
              className='w-full px-4 py-2 border border-gray-300 rounded-md pr-10 focus:ring-2 focus:ring-blue-500 focus:outline-none'
            />
            <span
              onClick={() => setShowPassword(!showPassword)}
              className='absolute right-3 top-2.5 text-sm text-gray-600 cursor-pointer'
            >
              {showPassword ? <EyeIcon className="w-4 h-4" />: <EyeClosed className="w-4 h-4" />}
            </span>
            <p className='text-xs text-gray-500 mt-1'>
              Use 8 or more characters with a mix of letters, numbers & symbols
            </p>
          </div>

          {/* Confirm Password */}
          <div className='relative'>
            <input
              type={showConfirmPassword ? "text" : "password"}
              placeholder='Confirm Password'
              onChange={(e) => setformData({...formData, confirmPassword: e.target.value})}
              className='w-full px-4 py-2 border border-gray-300 rounded-md pr-10 focus:ring-2 focus:ring-blue-500 focus:outline-none'
            />
            <span
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className='absolute right-3 top-2.5 text-sm text-gray-600 cursor-pointer'
            >
              {showConfirmPassword ? <EyeIcon className="w-4 h-4" />: <EyeClosed className="w-4 h-4" />}
            </span>
          </div>

          <button
            type='submit'
            className='w-full bg-blue-800 text-white py-2 rounded-md hover:bg-blue-900 transition'
          >
            Sign up
          </button>
        </form>

        <p className='text-center text-sm text-gray-600 mt-4'>
          Already have an account?{" "}
          <Link to='/' className='text-blue-600 underline'>
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default SignUp;
