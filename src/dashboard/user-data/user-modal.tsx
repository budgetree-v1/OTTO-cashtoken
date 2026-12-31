import { EyeClosed, EyeIcon, User, X } from "lucide-react";
import { useEffect, useState } from "react";
import { apiconnector } from "../../utils/apiconnector";
import { USER_URL } from "../../apis/all-api";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import axios from "axios";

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
];

const inputClass =
  "w-full px-4 py-2.5 border border-[#d1e7dd] rounded-xl bg-[#f8faf9] text-gray-800 placeholder:text-gray-400 text-sm focus:outline-none focus:border-[#065f46] focus:ring-2 focus:ring-[#bbf7d0] focus:bg-white transition-all";

const errorMessage = (error: unknown) =>
  (axios.isAxiosError(error) && error.response?.data?.message) ||
  "Something went wrong. Please try again.";

const UserModal = ({ setModalOpen, getUserData, edit, setedit }: any) => {
  const [selectedCountry, setSelectedCountry] = useState(countries[0]);
  const [showPassword, setShowPassword] = useState(false);
  const { CREATE_USER_URL, UPDATE_USER_URL } = USER_URL;
  const token = Cookies.get("access_token");

  const [formData, setformData] = useState({
    fullname: "",
    email: "",
    role: "user",
    phoneNumber: "",
    password: "",
  });

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const toastId = toast.loading("Creating User...");
    const newformData = {
      fullName: formData.fullname,
      email: formData.email,
      role: formData.role,
      phoneNumber: formData.phoneNumber,
      password: formData.password,
    };
    if (!formData.fullname || !formData.email || !formData.phoneNumber || !formData.password) {
      toast.error("All fields are required");
      toast.dismiss(toastId);
      return;
    }
    if (formData.password.length < 8) {
      toast.error("Password must be at least 8 characters");
      toast.dismiss(toastId);
      return;
    }
    try {
      const response = await apiconnector<any>("POST", CREATE_USER_URL, newformData, {
        Authorization: `Bearer ${token}`,
      });
      if (response.data.status) {
        toast.success("User created successfully");
        setModalOpen(false);
        getUserData();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error(errorMessage(error));
    }
    toast.dismiss(toastId);
  };

  useEffect(() => {
    if (edit) {
      setformData({
        fullname: edit.fullName,
        email: edit.email,
        role: edit.role,
        phoneNumber: edit.phoneNumber,
        password: "",
      });
      setSelectedCountry(
        countries.find((country) => country.code === edit.countryCode) || countries[0]
      );
    }
  }, [edit]);

  const handleEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const toastId = toast.loading("Updating User...");
    const newformData = {
      fullName: formData.fullname,
      email: formData.email,
      role: formData.role,
      phoneNumber: formData.phoneNumber,
    };
    if (!formData.fullname || !formData.email || !formData.phoneNumber) {
      toast.error("All fields are required");
      toast.dismiss(toastId);
      return;
    }
    try {
      const response = await apiconnector<any>(
        "PATCH",
        `${UPDATE_USER_URL}/${edit._id}`,
        newformData,
        { Authorization: `Bearer ${token}` }
      );
      if (response.data.status) {
        toast.success("User updated successfully");
        setModalOpen(false);
        getUserData();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error(errorMessage(error));
    }
    toast.dismiss(toastId);
  };

  const closeModal = () => {
    setModalOpen(false);
    setedit(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl w-full max-w-[460px] shadow-2xl border border-[#e5ebe8] overflow-hidden">
        {/* Header */}
        <div className="h-1.5 bg-gradient-to-r from-[#059669] via-[#065f46] to-[#064e3b]" />
        <div className="px-6 pt-5 pb-2 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#064e3b] flex items-center justify-center">
              <User size={18} className="text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#064e3b]">
                {edit ? "Edit User" : "Add New User"}
              </h2>
              <p className="text-xs text-gray-400">
                {edit ? "Update user details" : "Create a new team member"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={(e) => (edit ? handleEdit(e) : handleCreate(e))}
          className="px-6 pb-6 pt-4 space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-[#065f46] mb-1.5 uppercase tracking-wide">
              Full Name
            </label>
            <input
              type="text"
              placeholder="Enter full name"
              value={formData.fullname}
              onChange={(e) => setformData({ ...formData, fullname: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#065f46] mb-1.5 uppercase tracking-wide">
              Email
            </label>
            <input
              type="email"
              placeholder="Enter email address"
              value={formData.email}
              onChange={(e) => setformData({ ...formData, email: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#065f46] mb-1.5 uppercase tracking-wide">
              Phone Number
            </label>
            <div className="flex border border-[#d1e7dd] rounded-xl overflow-hidden bg-[#f8faf9] focus-within:border-[#065f46] focus-within:ring-2 focus-within:ring-[#bbf7d0]">
              <span className="px-3 py-2.5 text-sm bg-emerald-50 text-[#065f46] font-medium border-r border-[#d1e7dd]">
                {selectedCountry.dialCode}
              </span>
              <input
                type="tel"
                value={formData.phoneNumber}
                onChange={(e) => setformData({ ...formData, phoneNumber: e.target.value })}
                placeholder="Phone number"
                className="w-full px-3 py-2.5 text-sm bg-transparent focus:outline-none"
              />
            </div>
          </div>

          {!edit && (
            <div>
              <label className="block text-xs font-semibold text-[#065f46] mb-1.5 uppercase tracking-wide">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Min. 8 characters"
                  value={formData.password}
                  onChange={(e) => setformData({ ...formData, password: e.target.value })}
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#065f46]"
                >
                  {showPassword ? <EyeIcon size={16} /> : <EyeClosed size={16} />}
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#065f46] mb-1.5 uppercase tracking-wide">
              Role
            </label>
            <select
              value={formData.role}
              onChange={(e) => setformData({ ...formData, role: e.target.value })}
              className={inputClass}
            >
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={closeModal}
              className="flex-1 py-2.5 rounded-xl border border-[#e5ebe8] text-sm font-semibold text-gray-600 hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button type="submit" className="flex-1 dash-btn-primary py-2.5 text-sm">
              {edit ? "Update User" : "Create User"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserModal;
