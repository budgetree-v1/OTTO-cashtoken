import { Route, Routes, useLocation, Navigate, useNavigate } from "react-router-dom";
import Login from "./authentication/Login";
import Dashboard from "./dashboard/dasboard-page";
import UserPage from "./dashboard/user-page";
import Customers from "./dashboard/customers";
import Transaction from "./dashboard/transaction";
import CampaignPage from "./dashboard/campaign";
import Reports from "./dashboard/reports";

import PrivateRoute from "./secure/protected-route";
import { useEffect } from "react";
import Cookies from "js-cookie";
import { HOME_PATH } from "./utils/routes";
import VerificationModal from "./dashboard/campaign/verification-modal";
import PhoneVerify from "./payment/phone-verify";
import BankAccount from "./dashboard/bank-account";
import UnauthorizedQrCode from "./unauthorized-screens/unauthorized-qr-screen";
import UnauthorizedToken from "./unauthorized-screens/unauthorized-token";
import AlreadyUsedQrScreen from "./unauthorized-screens/already-used-qr-screen";
import BulkVerify from "./dashboard/campaign/bulk_verify";
import DashboardMain from "./dashboard/dashboard_main";
import ProductManagement from "./dashboard/product-management";
import ThreeDQR from "./dashboard/three-d-qr";

const App = () => {
  const token = Cookies.get("access_token");
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (
      token != undefined &&
      (location.pathname === "/" || location.pathname === "/sign-up")
    ) {
      navigate(HOME_PATH, { replace: true });
    }
  }, [token, location.pathname, navigate]);
  return (
    <Routes>
      <Route path='/' element={<Login />} />
      <Route path='/qr-verify' element={<VerificationModal />} />
      <Route path='/qr-verify/bulk-verify' element={<BulkVerify />} />
      <Route path='/phone-verify' element={<PhoneVerify />} />
      <Route path='/unauthorized-token' element={<UnauthorizedToken />} />
      <Route path='/unauthorized-qr-code' element={<UnauthorizedQrCode />} />
      <Route path='/already-used-qr-code' element={<AlreadyUsedQrScreen />} />
      <Route 
        path='/dashboard'
        element={
          <PrivateRoute>
            <Dashboard />
          </PrivateRoute>
        }
      >
         <Route
          path='/dashboard/main'
          element={
            <PrivateRoute>
              <DashboardMain />
            </PrivateRoute>
          }
        />
        <Route
          path='/dashboard/product-management'
          element={
            <PrivateRoute>
              <ProductManagement />
            </PrivateRoute>
          }
        />
        <Route
          path='/dashboard/user'
          element={
            <PrivateRoute adminOnly>
              <UserPage />
            </PrivateRoute>
          }
        />
        <Route
          path='/dashboard/customers'
          element={
            <PrivateRoute>
              <Customers />
            </PrivateRoute>
          }
        />
        <Route
          path='/dashboard/transactions'
          element={
            <PrivateRoute>
              <Transaction />
            </PrivateRoute>
          }
        />
        <Route
          path='/dashboard/campaign'
          element={
            <PrivateRoute>
              <CampaignPage />
            </PrivateRoute>
          }
        />
        {/* <Route
          path='/dashboard/recharge-request'
          element={
            <PrivateRoute adminOnly>
              <RechargeRequest />
            </PrivateRoute>
          }
        /> */}
        <Route
          path='/dashboard/bank-account'
          element={
            <PrivateRoute adminOnly>
              <BankAccount />
            </PrivateRoute>
          }
        />
        <Route
          path='/dashboard/reports'
          element={
            <PrivateRoute>
              <Reports />
            </PrivateRoute>
          }
        />
        <Route
          path='/dashboard/3d-qr'
          element={<Navigate to='/dashboard/3d-qr/dashboard' replace />}
        />
        <Route
          path='/dashboard/3d-qr/:screen'
          element={
            <PrivateRoute>
              <ThreeDQR />
            </PrivateRoute>
          }
        />
      </Route>
    </Routes>
  );
};

export default App;
