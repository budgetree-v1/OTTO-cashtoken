import { AlertTriangle, X } from "lucide-react";

const DeleteModal = ({ handler, onClose, setid }: any) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-[#e5ebe8] w-full max-w-sm overflow-hidden">
        <div className="h-1 bg-red-500" />
        <div className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
                <AlertTriangle size={20} className="text-red-500" />
              </div>
              <h2 className="text-lg font-bold text-gray-800">Confirm Deletion</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                setid(null);
              }}
              className="text-gray-400 hover:text-gray-600 transition"
            >
              <X size={18} />
            </button>
          </div>
          <p className="text-sm text-gray-500 mb-6 leading-relaxed">
            Are you sure you want to delete this record? This action cannot be undone.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                setid(null);
              }}
              className="flex-1 py-2.5 rounded-xl border border-[#e5ebe8] text-sm font-semibold text-gray-600 hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                handler();
                onClose();
              }}
              className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeleteModal;
