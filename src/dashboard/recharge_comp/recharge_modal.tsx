import { useEffect, useState } from "react";

// import Cookies from 'js-cookie';

import { apiconnector } from "../../utils/apiconnector";
import {
  BANK_ACCOUNT_API,
  FILE_UPLOAD_URL,
  RECHARGE_API,
} from "../../apis/all-api";
import toast from "react-hot-toast";
import Cookies from "js-cookie";
import { BiMoney } from "react-icons/bi";

interface FormData {
  bankAccountId: string;
  amount: number;
  attachment: string;
  contactNumber: string;
  remarks: string;
}

interface BankFormData {
  accountHolderName: string;
  accountNumber: string;
  isVerified: string;
  _id: string;
}

const AddRecharge = ({ setModalOpen, getRechargeData, setedit }: any) => {
  const token = Cookies.get("access_token");

  const [formData, setformData] = useState<FormData>({
    bankAccountId: "",
    amount: 0,
    attachment: "",
    contactNumber: "",
    remarks: "",
  });
  const [bankData, setbankData] = useState<BankFormData[]>([]);
  const { GET_DETAILS } = BANK_ACCOUNT_API;
  const [newAttachment, setnewAttachment] = useState<File | null>(null);
  const { NEW_FILE_UPLOAD_URL } = FILE_UPLOAD_URL;
  const { CREATE_RECHARGE } = RECHARGE_API;

  const getBankAccountDetails = async () => {
    try {
      const response = await apiconnector<any>(
        "GET",
        `${GET_DETAILS}?limit=10&page=${1}`,
        {},
        {
          Authorization: `Bearer ${token}`,
        }
      );

      const data: BankFormData[] = response.data.data.response[0].data;
      console.log(data);
      setbankData(data);
    } catch (error) {
      console.log(error);
    }
  };
  useEffect(() => {
    getBankAccountDetails();
  }, []);

  // useEffect(() => {
  //     if(edit){
  //         setformData({
  //             accountHolderName: edit.accountHolderName,
  //             accountNumber: edit.accountNumber,
  //             confirmAccountNumber: edit.accountNumber,
  //             phoneNumber: edit.phoneNumber,
  //             ifsc: edit.ifsc
  //         })
  //     }
  // }, [edit, account_id])

  // const updateAccount = async () => {
  //     const toastId = toast.loading("Updating charge...");
  //     console.log(account_id);
  //     try {
  //         const { accountHolderName, accountNumber, confirmAccountNumber, phoneNumber, ifsc } = formData;
  //         const response = await apiconnector<any>('PATCH', `${EDIT_BANK_ACCOUNT}/${account_id}`, { accountHolderName, accountNumber, confirmAccountNumber, phoneNumber, ifsc })
  //         console.log(response);
  //         if(response.data.status){
  //             toast.success('Account updated successfully!');
  //             toast.dismiss(toastId);
  //             getBankAccount()
  //             setModalOpen(false)
  //         }else{
  //             toast.error(response.data.message);
  //             toast.dismiss(toastId);
  //         }
  //     } catch (error) {
  //         console.log(error);
  //     }
  //     toast.dismiss(toastId);
  // }

  const handleCreateRecharge = async () => {
    const toastId = toast.loading("Generating charge...");
    try {
      const { bankAccountId, amount, contactNumber, remarks } = formData;
      if (contactNumber.length !== 10) {
        toast.error("Please enter a valid phone number");
        toast.dismiss(toastId);
        return;
      }

      if (
        bankAccountId === "" ||
        amount === 0 ||
        contactNumber === "" ||
        remarks === ""
      ) {
        toast.error("Please fill all the fields");
        toast.dismiss(toastId);

        return;
      }
      const imageFormData = new FormData();
      imageFormData.append("file", newAttachment!);
      const uploadImage2 = await apiconnector<any>(
        "POST",
        NEW_FILE_UPLOAD_URL,
        imageFormData,
        {
          Authorization: `Bearer ${token}`,
          ContentType: "multipart/form-data",
        }
      );
      formData.attachment = uploadImage2.data.data.path;

      const response = await apiconnector<any>(
        "POST",
        `${CREATE_RECHARGE}?bankAccountId=${bankAccountId}&amount=${Number(
          amount
        )}&attachment=${
          formData.attachment
        }&contactNumber=${contactNumber}&remarks=${remarks}`,
        {},
        {
          Authorization: `Bearer ${token}`,
        }
      );
      if (response.data.status) {
        toast.success("Recharge created successfully!");
        toast.dismiss(toastId);
        getRechargeData();
        setModalOpen(false);
      } else {
        toast.error(response.data.message);
        toast.dismiss(toastId);
      }
    } catch (error) {
      console.error("Error creating account:", error);
    }
    toast.dismiss(toastId);
  };


  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm rounded-xl bg-black/20">
      <div className="bg-white rounded-md w-[460px] p-6 py-10 relative shadow-lg">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-semibold  flex items-center">
            <BiMoney className="mr-2" /> Add a new Recharge Request
          </h2>
          <button
            onClick={() => {
              setModalOpen(false);
              setedit({});
            }}
            className="text-sm text-gray-400"
          >
            X
          </button>
        </div>

        <form
          action=""
          onSubmit={(e) => {
            e.preventDefault();
            handleCreateRecharge();
          }}
          className="mt-10"
        >
          <select
            name="bankAccountId"
            onChange={(e) =>
              setformData({ ...formData, bankAccountId: e.target.value })
            }
            className="w-full px-4 py-2 border rounded-md mb-4"
            id=""
          >
            <option value="">Select bank account</option>
            {bankData
              .filter((bank) => bank.isVerified === "true")
              .map((bank) => (
                <option
                  value={bank._id}
                  key={bank._id}
                >{`${bank.accountHolderName} - ${bank.accountNumber}`}</option>
              ))}
          </select>

          <div className=" flex  flex-col space-y-1">
            <label htmlFor="amount" className=" text-sm">
              Enter amount
            </label>
            <input
              type="number"
              placeholder="Enter amount"
              min={1}
              value={formData.amount}
              onChange={(e) =>
                setformData({
                  ...formData,
                  amount: e.target.value as unknown as number,
                })
              }
              className="w-full px-4 py-2 border rounded-md mb-4"
            />
          </div>

          <div className=" flex  flex-col space-y-1 mt-3">
            <label htmlFor="contactNumber" className=" text-sm">
              Contact number
            </label>

            <input
              type="text"
              placeholder="Add phone number"
              value={formData.contactNumber}
              min={1}
              onChange={(e) =>
                setformData({
                  ...formData,
                  contactNumber: e.target.value as unknown as string,
                })
              }
              className="w-full px-4 py-2 border rounded-md mb-4"
            />
          </div>

          <div className=" flex  flex-col space-y-1 w-full items-center justify-center">
            <span>Add Attachment</span>
            <label
              htmlFor="logo-upload"
              className="w-40 h-32 border-dashed border-2 border-gray-300 rounded-md py-6 flex flex-col items-center justify-center text-center mb-4 cursor-pointer"
            >
              {!newAttachment ? (
                <>
                  <div className="text-3xl mb-2">☁️</div>
                  <p className="text-sm text-gray-500">
                    Upload from computer
                    <br />
                    (JPG, PNG,PDF)
                  </p>
                </>
              ) : newAttachment.type.startsWith("image/") || newAttachment.type.startsWith("application/pdf") ? (
                <img
                  src={URL.createObjectURL(newAttachment)}
                  alt="Logo Preview"
                  className="h-20 object-contain"
                />
              ) : (
                <p className="text-sm text-gray-600">{newAttachment.name}</p>
              )}
            </label>
            <input
              id="logo-upload"
              type="file"
              accept=".jpg, .jpeg, .png, .pdf"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setnewAttachment(file);
              }}
              className="hidden"
            />
          </div>

          <div className=" flex  flex-col space-y-1 mt-3">
            <label htmlFor="remarks" className=" text-sm">
              Remarks
            </label>

            <input
              type="string"
              placeholder="Add remarks"
              value={formData.remarks}
              onChange={(e) =>
                setformData({ ...formData, remarks: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-md mb-4"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r mt-6 from-blue-950 via-blue-900 to-blue-600  text-white py-2 rounded-full font-medium"
          >
            Add recharge
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddRecharge;
