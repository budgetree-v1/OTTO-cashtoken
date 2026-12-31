import { useCallback, useState } from "react";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import { Boxes, CheckCircle2, Download, Package, PauseCircle, Search, Upload } from "lucide-react";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import { PRODUCT_URL } from "../apis/all-api";
import ScrollTable, { type Column } from "../components/scroll-table";
import StatCards from "../components/stat-cards";
import Toggle from "../components/toggle";
import { api, cleanParams, errorMessage } from "../utils/api";
import { axiosInstance } from "../utils/apiconnector";
import { formattedDate } from "../utils/date-formatter";
import { NA } from "../utils/format";
import { safeUrl } from "../utils/safe-url";
import { useDebounced } from "../utils/use-debounced";
import { useInfiniteList } from "../utils/use-infinite-list";
import DeleteModal from "./Delete_modal/deletemodal";
import BulkUploadModal from "./product-management/bulk-upload-modal";
import ProductModal, { type Product } from "./product-management/product-modal";

type Summary = { total: number; inactive: number };

const ProductManagement = () => {
  const { GET_PRODUCTS_URL, DELETE_PRODUCT_URL, DOWNLOAD_TEMPLATE_URL } = PRODUCT_URL;
  const token = Cookies.get("access_token");
  /** null: closed, "new": adding */
  const [form, setForm] = useState<Product | "new" | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const closeBulk = useCallback(() => setBulkOpen(false), []);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const [filters, setFilters] = useState({ search: "", status: "" });
  const applied = useDebounced(filters);
  const closeForm = useCallback(() => setForm(null), []);

  const load = useCallback(
    async (page: number, limit: number) => {
      const { data } = await api<{
        data: { data: Product[]; metadata: { total: number }[]; summary: Summary[] }[];
      }>("GET", GET_PRODUCTS_URL, { params: { ...cleanParams(applied), page, limit } });
      const [result] = data;
      return {
        items: result.data,
        total: result.metadata[0]?.total ?? 0,
        extra: result.summary[0],
      };
    },
    [GET_PRODUCTS_URL, applied]
  );
  const { reload, ...list } = useInfiniteList<Product, Summary>(load, (product) => product._id);
  const inactive = list.extra?.inactive ?? 0;
  const count = (value: number) => value.toLocaleString("en-IN");

  const handleDelete = async () => {
    try {
      await api("DELETE", `${DELETE_PRODUCT_URL}/${deleteId}`);
      toast.success("Product deleted successfully");
      reload();
    } catch (error) {
      toast.error(errorMessage(error, "Failed to delete product"));
    }
  };

  const toggleStatus = async (product: Product) => {
    const active = product.active === false;
    setToggling(product._id);
    try {
      await api("PATCH", `${PRODUCT_URL.UPDATE_PRODUCT_URL}/${product._id}`, { body: { active } });
      toast.success(`${product.name} is now ${active ? "active" : "inactive"}`);
      await reload();
    } catch (error) {
      toast.error(errorMessage(error, "The status could not be changed"));
    } finally {
      setToggling(null);
    }
  };

  const handleDownloadTemplate = async () => {
    const toastId = toast.loading("Downloading template...");
    try {
      const response = await axiosInstance({
        method: "GET",
        url: DOWNLOAD_TEMPLATE_URL,
        headers: { Authorization: `Bearer ${token}` },
        responseType: "blob",
      });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "product_template.xlsx";
      link.click();
      URL.revokeObjectURL(url);
      toast.success("Template downloaded");
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Failed to download template");
    }
    toast.dismiss(toastId);
  };

  const columns: Column<Product>[] = [
    { header: "S.No", cell: (_, index) => index + 1 },
    {
      header: "Product",
      cell: (product) => {
        const image = safeUrl(product.imageUrl);
        return (
          <div className="flex items-center gap-3 min-w-[180px]">
            {image ? (
              <img src={image} alt="" loading="lazy" className="w-10 h-10 rounded-lg object-contain bg-white border border-[#e5ebe8] shrink-0" />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-emerald-100 text-[#065f46] flex items-center justify-center shrink-0">
                <Package size={16} />
              </div>
            )}
            <span className="font-semibold text-gray-800">{product.name}</span>
          </div>
        );
      },
    },
    { header: "SKU", className: "font-mono text-xs whitespace-nowrap", cell: (product) => product.sku || NA },
    {
      header: "Description",
      className: "max-w-[260px] truncate",
      cell: (product) => <span title={product.description}>{product.description || NA}</span>,
    },
    {
      header: "Rating Link",
      cell: (product) => {
        const link = safeUrl(product.ratingUrl);
        return link ? (
          <a href={link} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#065f46] hover:underline">
            Open
          </a>
        ) : (
          NA
        );
      },
    },
    {
      header: "Created",
      className: "text-xs whitespace-nowrap",
      cell: (product) => (product.createdAt ? formattedDate(product.createdAt) : NA),
    },
    {
      header: "Status",
      cell: (product) => (
        <span className={`text-xs font-semibold ${product.active === false ? "text-gray-500" : "text-[#059669]"}`}>
          {product.active === false ? "Inactive" : "Active"}
        </span>
      ),
    },
    {
      header: "Actions",
      cell: (product) => (
        <div className="flex items-center gap-2">
          <Toggle
            on={product.active !== false}
            label={`${product.name} active`}
            disabled={toggling !== null}
            onChange={() => toggleStatus(product)}
          />
          <button
            type="button"
            onClick={() => setForm(product)}
            aria-label={`Edit ${product.name}`}
            className="p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#065f46] transition-colors"
          >
            <FaEdit size={14} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteId(product._id)}
            aria-label={`Delete ${product.name}`}
            className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors"
          >
            <FaTrash size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5 pb-6">
      <StatCards
        cards={[
          { label: "Products", value: count(list.total), icon: Package },
          { label: "Active", value: count(list.total - inactive), icon: CheckCircle2 },
          { label: "Inactive", value: count(inactive), icon: PauseCircle },
        ]}
      />

      <div className="dash-page-card overflow-hidden">
        <div className="p-6 sm:p-7 border-b border-[#e5ebe8]">
          <h1 className="text-xl sm:text-2xl font-bold text-[#064e3b]">Product Management</h1>
          <p className="text-sm text-gray-500 mt-1 mb-5">
            Inactive products can't be picked for new campaigns. Existing campaigns keep working.
          </p>
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#059669]" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                placeholder="Search by name, SKU or description..."
                aria-label="Search products"
                className="dash-search-input w-full pl-10 pr-4 py-2.5 text-sm"
              />
            </div>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              aria-label="Status"
              className="dash-search-input px-3 py-2.5 text-sm"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="flex items-center justify-center gap-2 px-5 py-2.5 text-sm shrink-0 rounded-lg border border-[#e5ebe8] bg-white text-gray-600 hover:bg-emerald-50 hover:border-[#86efac] hover:text-[#065f46] transition font-semibold"
            >
              <Download size={14} />
              Download Template
            </button>
            <button
              type="button"
              onClick={() => setBulkOpen(true)}
              className="flex items-center justify-center gap-2 px-5 py-2.5 text-sm shrink-0 rounded-lg border border-[#e5ebe8] bg-white text-gray-600 hover:bg-emerald-50 hover:border-[#86efac] hover:text-[#065f46] transition font-semibold"
            >
              <Upload size={14} />
              Bulk Upload
            </button>
            <button
              type="button"
              onClick={() => setForm("new")}
              className="dash-btn-primary flex items-center justify-center gap-2 px-5 py-2.5 text-sm shrink-0"
            >
              <FaPlus size={14} />
              Add Product
            </button>
          </div>
        </div>
        <ScrollTable
          list={list}
          columns={columns}
          rowKey={(product) => product._id}
          noun="products"
          empty={
            <>
              <Boxes size={40} className="mx-auto text-emerald-200 mb-3" />
              {filters.search || filters.status
                ? "No products match these filters"
                : "Add your first product to get started"}
            </>
          }
        />
      </div>

      {form && (
        <ProductModal edit={form === "new" ? null : form} onClose={closeForm} onSaved={reload} />
      )}
      {bulkOpen && <BulkUploadModal onClose={closeBulk} onSaved={reload} />}
      {deleteId && (
        <DeleteModal
          setid={setDeleteId}
          handler={handleDelete}
          onClose={() => setDeleteId(null)}
        />
      )}
    </div>
  );
};

export default ProductManagement;
