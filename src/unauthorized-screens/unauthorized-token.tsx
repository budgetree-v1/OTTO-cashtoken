
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react'; // Optional icon package

const UnauthorizedToken = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full text-center">
        <div className="flex justify-center mb-4">
          <Lock className="w-12 h-12 text-red-500" />
        </div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Unauthorized Access</h2>
        <p className="text-gray-600 mb-6">
          Your token is invalid or has expired. Please login again to continue.
        </p>
        <button
          onClick={() => navigate('https://www.budgetree.in')}
          className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition duration-200"
        >
          Go back
        </button>
      </div>
    </div>
  );
};

export default UnauthorizedToken;
