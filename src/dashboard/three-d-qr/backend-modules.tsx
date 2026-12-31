import { AUTH_URL, ALL_QRS_URL, PRODUCT_URL, QR_SCANNER_API } from "../../apis/all-api";

const modules = [
  {
    title: "4.1 Authentication",
    endpoints: [
      { method: "POST", path: AUTH_URL.SIGNIN_URL, desc: "Admin login" },
      { method: "POST", path: "/auth/send-otp-qr", desc: "User OTP login (optional)" },
    ],
  },
  {
    title: "4.2 QR System",
    endpoints: [
      { method: "POST", path: ALL_QRS_URL.GENERATE_QRCODE, desc: "Unique encrypted QR generation" },
      { method: "POST", path: ALL_QRS_URL.VERIFY_QR, desc: "QR validation API" },
      { method: "PATCH", path: QR_SCANNER_API.SCAN_QR, desc: "Scan & validate QR" },
    ],
  },
  {
    title: "4.3 Product System",
    endpoints: [
      { method: "GET", path: PRODUCT_URL.GET_PRODUCTS_URL, desc: "List products" },
      { method: "POST", path: PRODUCT_URL.CREATE_PRODUCT_URL, desc: "Create product" },
      { method: "PUT", path: PRODUCT_URL.UPDATE_PRODUCT_URL, desc: "Update product" },
      { method: "DELETE", path: PRODUCT_URL.DELETE_PRODUCT_URL, desc: "Delete product" },
    ],
  },
  {
    title: "4.4 Scan System",
    endpoints: [
      { method: "PATCH", path: QR_SCANNER_API.SCAN_QR, desc: "Store scan logs" },
      { method: "GET", path: ALL_QRS_URL.VERIFICATION_QR_ASSETS, desc: "Detect duplicate scans" },
    ],
  },
  {
    title: "4.5 Report System",
    endpoints: [
      { method: "POST", path: "/report/fake-product", desc: "Fake product reporting API (local storage demo)" },
    ],
  },
];

const methodColor: Record<string, string> = {
  GET: "bg-green-100 text-green-700",
  POST: "bg-blue-100 text-blue-700",
  PUT: "bg-amber-100 text-amber-700",
  PATCH: "bg-purple-100 text-purple-700",
  DELETE: "bg-red-100 text-red-700",
};

const BackendModules = () => (
  <div>
    <h2 className="mb-1 text-xl font-bold text-gray-800">Backend Modules</h2>
    <p className="mb-6 text-sm text-gray-500">
      API reference for authentication, QR, product, scan & report systems
    </p>
    <div className="grid gap-4 md:grid-cols-2">
      {modules.map((mod) => (
        <div
          key={mod.title}
          className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
        >
          <h3 className="mb-4 text-sm font-semibold text-blue-700">
            {mod.title}
          </h3>
          <div className="space-y-3">
            {mod.endpoints.map((ep) => (
              <div
                key={ep.path + ep.method}
                className="rounded-lg border border-gray-100 bg-gray-50 p-3"
              >
                <div className="mb-1 flex items-center gap-2">
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-xs font-bold ${methodColor[ep.method]}`}
                  >
                    {ep.method}
                  </span>
                  <span className="truncate font-mono text-xs text-gray-600">
                    {ep.path}
                  </span>
                </div>
                <p className="text-xs text-gray-500">{ep.desc}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
);

export default BackendModules;
