import { useLocation, useNavigate } from "react-router-dom";
import CashTokenClaim from "../../payment/cash-token-claim";

const VerificationModal = () => {
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const asset_token = queryParams.get("token");
  const navigate = useNavigate();

  return (
    <CashTokenClaim
      tokenParam={asset_token}
      onDone={() => navigate("/")}
    />
  );
};

export default VerificationModal;
