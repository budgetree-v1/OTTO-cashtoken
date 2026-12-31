import { ArrowLeft } from "lucide-react";

const SettingsScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="flex h-full flex-col bg-gray-50">
    <div className="flex items-center gap-3 bg-blue-700 px-4 py-4 text-white">
      <button onClick={onBack} className="rounded-full p-1 hover:bg-white/10">
        <ArrowLeft size={20} />
      </button>
      <h2 className="text-sm font-semibold">Settings / About</h2>
    </div>

    <div className="flex-1 overflow-auto p-4">
      <div className="mb-4 rounded-xl border border-gray-200 bg-white p-4">
        <h3 className="mb-2 text-sm font-semibold text-gray-800">App Info</h3>
        <p className="text-xs text-gray-600">3D QR Verify v1.0.0</p>
        <p className="mt-1 text-xs text-gray-500">
          Product authenticity verification powered by Budgetree
        </p>
      </div>

      {[
        {
          title: "Privacy Policy",
          content:
            "We collect scan data to verify product authenticity. Your personal information is never shared with third parties without consent.",
        },
        {
          title: "Terms & Conditions",
          content:
            "By using this app you agree to scan only genuine product QR codes. Misuse of the reporting system may result in account suspension.",
        },
      ].map((section) => (
        <div
          key={section.title}
          className="mb-3 rounded-xl border border-gray-200 bg-white p-4"
        >
          <h3 className="mb-2 text-sm font-semibold text-blue-700">
            {section.title}
          </h3>
          <p className="text-xs leading-relaxed text-gray-600">
            {section.content}
          </p>
        </div>
      ))}
    </div>
  </div>
);

export default SettingsScreen;
