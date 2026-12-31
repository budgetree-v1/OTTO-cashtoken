import CashTokenClaim from "./cash-token-claim";

const PhoneVerify = ({
  onClose,
  qrId,
}: any) => {
  return (
    <CashTokenClaim
      tokenParam={qrId}
      onDone={onClose}
    />
  );
};

export default PhoneVerify;
