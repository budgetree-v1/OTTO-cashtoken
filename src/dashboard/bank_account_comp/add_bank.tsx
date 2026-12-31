import { useEffect, useState } from "react";
import { apiconnector } from "../../utils/apiconnector";
import { BANK_ACCOUNT_API } from "../../apis/all-api";
import toast from "react-hot-toast";
import { Landmark, X } from "lucide-react";
import Cookies from "js-cookie";
import axios from "axios";

interface FormData {
  accountHolderName: string;
  accountNumber: string;
  confirmAccountNumber: string;
  phoneNumber: string;
  ifsc: string;
}

const inputClass =
  "w-full px-4 py-2.5 border border-[#d1e7dd] rounded-xl bg-[#f8faf9] text-gray-800 placeholder:text-gray-400 text-sm focus:outline-none focus:border-[#065f46] focus:ring-2 focus:ring-[#bbf7d0] focus:bg-white transition-all";

const labelClass =
  "block text-xs font-semibold text-[#065f46] mb-1.5 uppercase tracking-wide";

const AddBankAccount = ({
  setModalOpen,
  getBankAccount,
  edit,
  account_id,
  setedit,
}: any) => {
  const token = Cookies.get("access_token");
  const { EDIT_BANK_ACCOUNT, CREATE_BANK } = BANK_ACCOUNT_API;

  const [formData, setformData] = useState<FormData>({
    accountHolderName: "",
    accountNumber: "",
    confirmAccountNumber: "",
    phoneNumber: "",
    ifsc: "",
  });

  useEffect(() => {
    if (edit) {
      setformData({
        accountHolderName: edit.accountHolderName,
        accountNumber: edit.accountNumber,
        confirmAccountNumber: edit.accountNumber,
        phoneNumber: edit.phoneNumber,
        ifsc: edit.ifsc,
      });
    } else {
      setformData({
        accountHolderName: "",
        accountNumber: "",
        confirmAccountNumber: "",
        phoneNumber: "",
        ifsc: "",
      });
    }
  }, [edit, account_id]);

  const closeModal = () => {
    setModalOpen(false);
    setedit(null);
  };

  const updateAccount = async () => {
    const toastId = toast.loading("Updating account...");
    try {
      const { accountHolderName, accountNumber, confirmAccountNumber, phoneNumber, ifsc } =
        formData;
      const response = await apiconnector<any>(
        "PATCH",
        `${EDIT_BANK_ACCOUNT}/${account_id}?accountHolderName=${accountHolderName}&accountNumber=${accountNumber}&confirmAccountNumber=${confirmAccountNumber}&phoneNumber=${phoneNumber}&ifsc=${ifsc}`,
        { accountHolderName, accountNumber, confirmAccountNumber, phoneNumber, ifsc },
        { Authorization: `Bearer ${token}` }
      );
      if (response.data.status) {
        toast.success("Account updated successfully!");
        getBankAccount();
        closeModal();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.log(error);
    }
    toast.dismiss(toastId);
  };

  const handleCreateBank = async () => {
    const toastId = toast.loading("Adding account...");
    try {
      const { accountHolderName, accountNumber, confirmAccountNumber, phoneNumber, ifsc } =
        formData;

      if (phoneNumber.length !== 10) {
        toast.error("Please enter a valid 10-digit phone number");
        toast.dismiss(toastId);
        return;
      }
      if (
        !accountHolderName ||
        !accountNumber ||
        !confirmAccountNumber ||
        !phoneNumber ||
        !ifsc
      ) {
        toast.error("Please fill all the fields");
        toast.dismiss(toastId);
        return;
      }
      if (accountNumber !== confirmAccountNumber) {
        toast.error("Account numbers do not match");
        toast.dismiss(toastId);
        return;
      }

      const response = await apiconnector<any>(
        "POST",
        CREATE_BANK,
        { accountHolderName, accountNumber, confirmAccountNumber, phoneNumber, ifsc },
        { Authorization: `Bearer ${token}` }
      );
      if (response.data.status) {
        toast.success("Account created successfully!");
        getBankAccount();
        closeModal();
      } else {
        toast.error(response.data.message);
      }
    } catch (error: unknown) {
      let errorMessage = "An error occurred while creating the account.";
      if (axios.isAxiosError(error)) {
        errorMessage =
          error.response?.data?.message || error.message || "Failed to connect.";
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      toast.error(errorMessage);
    }
    toast.dismiss(toastId);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto py-6">
      <div className="bg-white rounded-2xl w-full max-w-[460px] shadow-2xl border border-[#e5ebe8] overflow-hidden my-auto">
        <div className="h-1.5 bg-gradient-to-r from-[#059669] via-[#065f46] to-[#064e3b]" />
        <div className="px-6 pt-5 pb-2 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#064e3b] flex items-center justify-center">
              <Landmark size={18} className="text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#064e3b]">
                {edit ? "Edit Bank Account" : "Add Bank Account"}
              </h2>
              <p className="text-xs text-gray-400">
                {edit ? "Update fund source details" : "Link a new payout account"}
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
          onSubmit={(e) => {
            e.preventDefault();
            edit ? updateAccount() : handleCreateBank();
          }}
          className="px-6 pb-6 pt-4 space-y-4"
        >
          <div>
            <label className={labelClass}>Account Holder Name</label>
            <input
              type="text"
              placeholder="Enter account holder name"
              value={formData.accountHolderName}
              onChange={(e) =>
                setformData({ ...formData, accountHolderName: e.target.value })
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Account Number</label>
            <input
              type="text"
              placeholder="Enter bank account number"
              value={formData.accountNumber}
              onChange={(e) =>
                setformData({ ...formData, accountNumber: e.target.value })
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Confirm Account Number</label>
            <input
              type="text"
              placeholder="Re-enter account number"
              value={formData.confirmAccountNumber}
              onChange={(e) =>
                setformData({ ...formData, confirmAccountNumber: e.target.value })
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Phone Number</label>
            <input
              type="tel"
              placeholder="10-digit mobile number"
              value={formData.phoneNumber}
              onChange={(e) =>
                setformData({ ...formData, phoneNumber: e.target.value.replace(/\D/g, "").slice(0, 10) })
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>IFSC Code</label>
            <input
              type="text"
              placeholder="e.g. SBIN0001234"
              value={formData.ifsc}
              onChange={(e) =>
                setformData({ ...formData, ifsc: e.target.value.toUpperCase() })
              }
              className={`${inputClass} uppercase`}
            />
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
              {edit ? "Update Account" : "Add Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddBankAccount;
