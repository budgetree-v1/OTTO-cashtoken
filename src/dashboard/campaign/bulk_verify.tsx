import  { useState } from 'react';
import QrScanner from './qr_scanner';

const BulkVerify = () => {
  const [quantity, setquantity] = useState(0);
  const [amount, setamount] = useState(0);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br  p-4">
      <div className="w-full max-w-lg backdrop-blur-lg bg-white/70 shadow-xl rounded-2xl p-8 border border-blue-100">
        <h1 className="text-2xl font-bold text-center text-blue-900 mb-6">Bulk QR Verification</h1>

        <div className="flex items-center justify-between mb-6">
          <div className="flex flex-col text-center w-1/2">
            <p className="text-sm text-gray-500">Quantity</p>
            <p className="text-2xl font-semibold text-blue-800">{quantity}</p>
          </div>
          <div className="flex flex-col text-center w-1/2">
            <p className="text-sm text-gray-500">Amount</p>
            <p className="text-2xl font-semibold text-blue-800">₹ {amount}</p>
          </div>
        </div>

        <div className="mb-6">
          <QrScanner
            quantity={quantity}
            setQuantity={setquantity}
            amount={amount}
            setAmount={setamount}
          />
        </div>

        <button
          className="w-full bg-gradient-to-r from-blue-900 via-blue-700 to-blue-500 hover:from-blue-800 hover:to-blue-400 transition duration-300 text-white py-3 rounded-full font-semibold shadow-lg"
        >
          Proceed
        </button>
      </div>
    </div>
  );
};

export default BulkVerify;
