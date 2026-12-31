// API base URL comes from the environment (see .env.example). Never hardcode it here.
const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

if (!BASE_URL) {
  throw new Error("VITE_API_BASE_URL is not set. Copy .env.example to .env and configure it.");
}

export const AUTH_URL = {
  REGISTER_URL: BASE_URL + "/auth/register",
  SIGNIN_URL: BASE_URL + "/auth/signIn",
};

export const USER_URL = {
  GET_USER_URL: BASE_URL + "/user",
  CREATE_USER_URL: BASE_URL + "/user/create",
  UPDATE_USER_URL: BASE_URL + "/user",
  DELETE_USER_URL: BASE_URL + "/user",
  GET_USER_BY_ID : BASE_URL + "/user",
};

export const PRODUCT_URL = {
  GET_PRODUCTS_URL: BASE_URL + "/product",
  CREATE_PRODUCT_URL: BASE_URL + "/product",
  UPDATE_PRODUCT_URL: BASE_URL + "/product",
  DELETE_PRODUCT_URL: BASE_URL + "/product",
  DOWNLOAD_TEMPLATE_URL: BASE_URL + "/product/template/download",
  BULK_REVIEW_URL: BASE_URL + "/product/bulk/review",
  BULK_CONFIRM_URL: BASE_URL + "/product/bulk/confirm",
};

export const TRANSACTION_URL = {
  TRANSACTION_GET_URL: BASE_URL + "/transactions",
  EXPORT_URL: BASE_URL + "/transactions/export",
  GET_BY_USER_URL: BASE_URL + "/transactions/by-user",
};

export const CUSTOMERS = {
  LIST: BASE_URL + "/customers",
  EXPORT: BASE_URL + "/customers/export",
};

export const FILE_UPLOAD_URL = {
  NEW_FILE_UPLOAD_URL: BASE_URL + "/upload/file",
};

export const ALL_QRS_URL = {
  GENERATE_QRCODE: BASE_URL + "/qr/generate-qr",
  GET_ALL_QRS: BASE_URL + "/qr/orders",
  EXPORT_CAMPAIGNS: BASE_URL + "/qr/orders/export",
  PREVIEW_CAMPAIGN: BASE_URL + "/qr/preview",
  GET_QR_BY_ID: BASE_URL + "/qr/{orderId}",
  VERIFY_QR: BASE_URL + "/qr/verify-qr",
  EXPORT_INTO_EXCEL: BASE_URL + "/qr/excelsheet",
  VERIFICATION_QR_ASSETS: BASE_URL + "/qr/status",
  GET_ALL_ORDERS_IN_DB: BASE_URL + "/qr/get-all-qrs",
  DEACTIVATE_ALL_QRS: BASE_URL + "/qr/order",
  UPDATE_ORDER_BASE_AMOUNT: BASE_URL + "/qr/order",
  DISABLE_PARTICULAR_QR: BASE_URL + "/qr/qr",
  SEND_TO_MAIL_QR: BASE_URL + "/qr/export-order-qrs",
  STATUS_BY_SERIAL_RANGE: BASE_URL + "/qr/status-by-serial-range",
  ORDER_QRS_STATUS: BASE_URL + "/qr/order",
};

export const BALANCE = {
  WALLET_BALANCE: BASE_URL + "/wallet/available-balance",
};

export const FUND_REQUESTS = {
  LIST: BASE_URL + "/fund-requests",
  PAYMENT_OPTIONS: BASE_URL + "/fund-requests/payment-options",
};

export const BANK_ACCOUNT_API = {
  GET_DETAILS: `${BASE_URL}/bank/accounts`,
  CREATE_BANK: `${BASE_URL}/bank`,
  EDIT_BANK_ACCOUNT: `${BASE_URL}/bank/account`,
  DELETE_BANK_ACCOUNT: `${BASE_URL}/bank/account`,
};

export const RECHARGE_API = {
  GET_RECHARGE: `${BASE_URL}/bank`,
  CREATE_RECHARGE: `${BASE_URL}/bank/recharge-wallet`,
  UPDATE_RECHARGE: `${BASE_URL}/recharge`,
  DELETE_RECHARGE: `${BASE_URL}/recharge/`,
};

export const PAYOUT_API = {
  GET_PAYOUT: `${BASE_URL}/payout`,
  CREATE_PAYOUT: `${BASE_URL}/payout`,
  UPDATE_PAYOUT: `${BASE_URL}/payout`,
  DELETE_PAYOUT: `${BASE_URL}/payout`,
  GET_PAYOUT_STATUS: `${BASE_URL}/payout/status`,
};



export const OTP_API = {
  SEND_OTP: `${BASE_URL}/auth/send-otp`,
  SEND_OTP_QR: `${BASE_URL}/auth/send-otp-qr`,
  VERIFY_OTP: `${BASE_URL}/auth/verify-otp`,
  // Accepts either email or phoneNumber
  VERIFY_OTP_LOGIN: `${BASE_URL}/auth/verify-otp-login`,
};


export const QR_SCANNER_API = {
  SCAN_QR: `${BASE_URL}/qr/scan-qr`,
};


export const NOTIFICATIONS = {
  LIST: `${BASE_URL}/notifications`,
  MARK_READ: `${BASE_URL}/notifications/read`,
};

export const STATIC_DATA = {
  GET_STATIC_DATA: `${BASE_URL}/statics`,
  GET_QR_STATISTICS: `${BASE_URL}/statics/qr-statistics`,
  GET_CHARGE_SATISTICS: `${BASE_URL}/statics/charge-statistics`,
  GET_SCAN_LOCATIONS: `${BASE_URL}/statics/scan-locations`,
  GET_SCAN_MIX: `${BASE_URL}/statics/scan-mix`,
};

export const REPORTS = {
  ANALYTICS: `${BASE_URL}/reports/analytics`,
  RECORDS: `${BASE_URL}/reports/records`,
  EXPORT: `${BASE_URL}/reports/export`,
};

export const THREE_D_QR_URL = {
  GET: `${BASE_URL}/three-d-qr`,
  GENERATE: `${BASE_URL}/three-d-qr/generate`,
};