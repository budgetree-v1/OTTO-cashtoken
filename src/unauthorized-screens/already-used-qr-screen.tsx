import { useNavigate } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";

const AlreadyUsedQrScreen = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full text-center">
        <div className="flex justify-center mb-4">
          <CheckCircle2 className="w-14 h-14 text-amber-500" />
        </div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          QR Code Already Used
        </h2>
        <p className="text-gray-600 mb-6">
          This QR code has already been used for a transaction. Each QR code
          can only be used once.
        </p>
        <button
          onClick={() => navigate(-1)}
          className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition duration-200 font-medium"
        >
          Go Back
        </button>
        <p className="mt-6 text-xs text-center text-gray-500 font-medium">
          Customer care for token:{" "}
          <a
            href="tel:7969091023"
            className="text-blue-600 hover:underline"
          >
            7969091023
          </a>
          <br />
          <a
            href="mailto:info@budgetree.in"
            className="text-blue-600 hover:underline"
          >
            info@budgetree.in
          </a>
        </p>
      </div>
    </div>
  );
};

export default AlreadyUsedQrScreen;
