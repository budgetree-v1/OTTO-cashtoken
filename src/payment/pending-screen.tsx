import { useEffect, useState } from 'react';
import { FaCheckCircle, FaSpinner } from 'react-icons/fa';
import { PAYOUT_API } from '../apis/all-api';
import { apiconnector } from '../utils/apiconnector';
import Cookies from 'js-cookie';
import toast from 'react-hot-toast';

const PendingScreen = ({ onclose, transactionId }: any) => {
    const [seconds, setSeconds] = useState(20);
    const { GET_PAYOUT_STATUS } = PAYOUT_API
    const token = Cookies.get('access_token') || Cookies.get('token');
    const [showSuccessMessage, setshowSuccessMessage] = useState(false)

    useEffect(() => {
        if (seconds === 0) return;
        const timer = setInterval(() => setSeconds((prev) => prev - 1), 1000);
        return () => clearInterval(timer);
    }, [seconds]);

    useEffect(() => {
        if (seconds === 10) {
            const fetchData = async () => {
                try {
                    const response = await apiconnector<any>('GET', `${GET_PAYOUT_STATUS}/${encodeURIComponent(transactionId)}`, { transactionId }, {
                        Authorization: `Bearer ${token}`,
                    })
                    if (response.data.data.status) {
                        setshowSuccessMessage(true)
                        setTimeout(() => {
                            onclose()
                            window.open("https://www.budgetree.in", "_self");

                        }, 2000);

                    } else {
                        toast.error(response.data.message)
                        onclose()
                    }
                } catch (error) {
                    console.log(error)
                }
            }
            fetchData()
        };
    }, [seconds]);

    return (
        <div className=" fixed top-0 left-0 right-0 bottom-0 flex items-center justify-center bg-gray-900 bg-opacity-50 backdrop-blur-sm z-[9999]">
            {
                showSuccessMessage ? (

                    <div className=" p-6 bg-white rounded-2xl shadow-xl text-center  flex flex-col items-center">
                        <div className="text-green-500 text-5xl mb-4">
                            <FaCheckCircle />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-800 mb-2">Payment Successful</h2>
                        <p className="text-gray-600">
                            Your transaction has been completed successfully. <br />
                            Thank you for your purchase!
                        </p>
                    </div>

                ) : (
                    <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-md w-full">
                        <div className="text-purple-600 mb-4  mx-auto text-center w-full flex items-center justify-center" >
                            <FaSpinner className=' animate-spin' size={40} />
                        </div>
                        <h2 className="text-xl font-semibold mb-2">We are processing your transaction...</h2>
                        <p className="text-gray-600 mb-4">Please wait a moment.</p>
                        <div className="text-2xl font-bold text-blue-700 mb-4">
                            {seconds} sec{seconds !== 1 && 's'}
                        </div>
                        <p className="text-sm text-red-600 font-medium">⚠️ Do not refresh or exit this screen</p>
                    </div>
                )
            }
        </div>
    );
};

export default PendingScreen;
