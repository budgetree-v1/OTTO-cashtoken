import { ArrowLeft } from "lucide-react";
import type { ScannedProduct } from "../types";

const ProductDetailsScreen = ({
  product,
  onBack,
}: {
  product: ScannedProduct;
  onBack: () => void;
}) => (
  <div className="flex h-full flex-col bg-gray-50">
    <div className="flex items-center gap-3 bg-blue-700 px-4 py-4 text-white">
      <button onClick={onBack} className="rounded-full p-1 hover:bg-white/10">
        <ArrowLeft size={20} />
      </button>
      <h2 className="text-sm font-semibold">Product Details</h2>
    </div>

    <div className="flex-1 overflow-auto p-4">
      <div className="mb-4 flex h-40 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-blue-50">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className="h-full w-full rounded-xl object-cover"
          />
        ) : (
          <div className="text-center">
            <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-blue-200 text-2xl">
              📦
            </div>
            <p className="text-xs text-gray-500">Product Image</p>
          </div>
        )}
      </div>

      <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
        {[
          { label: "Product Name", value: product.name },
          { label: "Brand", value: product.brand },
          { label: "Batch Number", value: product.batchNumber },
          { label: "Manufacturing Date", value: product.manufacturingDate },
          { label: "Description", value: product.description },
        ].map((field) => (
          <div key={field.label} className="border-b border-gray-100 pb-3 last:border-0">
            <p className="text-xs text-gray-500">{field.label}</p>
            <p className="text-sm font-medium text-gray-800">{field.value}</p>
          </div>
        ))}
      </div>
    </div>
  </div>
);

export default ProductDetailsScreen;
