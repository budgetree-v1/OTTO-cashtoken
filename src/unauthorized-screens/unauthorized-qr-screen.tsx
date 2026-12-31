
import { useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react'; // or any icon you prefer

const UnauthorizedQrCode = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="bg-white p-8 rounded-xl shadow-md max-w-md text-center">
        <div className="flex justify-center mb-4">
          <AlertTriangle className="w-12 h-12 text-red-500" />
        </div>
        <h2 className="text-2xl font-semibold text-gray-800 mb-2">
          QR Code Invalid or Unauthorized
        </h2>
        <p className="text-gray-600 mb-6">
          The QR code you're trying to access is either expired, unauthorized, or doesn't exist.
        </p>
        <button
          onClick={() => navigate(-1)}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Go Back
        </button>
      </div>
    </div>
  );
};

export default UnauthorizedQrCode;
