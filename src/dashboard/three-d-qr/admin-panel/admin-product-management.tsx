import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  FaEdit,
  FaTrash,
  FaPlus,
  FaQrcode,
  FaBox,
  FaSearch,
  FaTh,
  FaList,
  FaTag,
} from "react-icons/fa";
import { Package, Sparkles, Layers, ShieldCheck } from "lucide-react";
import ProductModal, { type Product } from "../../product-management/product-modal";
import { apiconnector } from "../../../utils/apiconnector";
import { PRODUCT_URL } from "../../../apis/all-api";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import DeleteModal from "../../Delete_modal/deletemodal";
import { formattedDate } from "../../../utils/date-formatter";

const PRODUCT_COLORS = [
  "from-blue-500 to-indigo-600",
  "from-emerald-500 to-teal-600",
  "from-violet-500 to-purple-600",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-600",
  "from-cyan-500 to-blue-600",
];

const getProductColor = (name: string) =>
  PRODUCT_COLORS[name.charCodeAt(0) % PRODUCT_COLORS.length];

const AdminProductManagement = () => {
  const navigate = useNavigate();
  const [modalOpen, setModalOpen] = useState(false);
  const [assignModal, setAssignModal] = useState<Product | null>(null);
  const { GET_PRODUCTS_URL, DELETE_PRODUCT_URL } = PRODUCT_URL;
  const token = Cookies.get("access_token");
  const [products, setProducts] = useState<Product[]>([]);
  const [edit, setEdit] = useState<Product | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const getProducts = async () => {
    setLoading(true);
    try {
      const response = await apiconnector<any>(
        "GET",
        `${GET_PRODUCTS_URL}?limit=50&page=1`,
        {},
        { Authorization: `Bearer ${token}` }
      );
      const data = response?.data?.data;
      if (Array.isArray(data)) setProducts(data);
      else if (data?.data?.[0]?.data) setProducts(data.data[0].data);
      else setProducts([]);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getProducts();
  }, []);

  const filteredProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          (p.sku || "").toLowerCase().includes(search.toLowerCase()) ||
          (p.description || "").toLowerCase().includes(search.toLowerCase())
      ),
    [products, search]
  );

  const stats = useMemo(() => {
    const withSku = products.filter((p) => p.sku?.trim()).length;
    const recent = products.filter((p) => {
      if (!p.createdAt) return false;
      const diff = Date.now() - new Date(p.createdAt).getTime();
      return diff < 7 * 24 * 60 * 60 * 1000;
    }).length;
    return {
      total: products.length,
      withSku,
      recent,
      qrReady: products.length,
    };
  }, [products]);

  const handleDelete = async () => {
    if (!deleteId) return;
    const toastId = toast.loading("Deleting product...");
    try {
      await apiconnector<any>(
        "DELETE",
        `${DELETE_PRODUCT_URL}/${deleteId}`,
        {},
        { Authorization: `Bearer ${token}` }
      );
      toast.success("Product deleted successfully");
      getProducts();
    } catch {
      toast.error("Failed to delete product");
    }
    toast.dismiss(toastId);
    setConfirmDelete(false);
    setDeleteId(null);
  };

  const statCards = [
    {
      label: "Total Products",
      value: stats.total,
      icon: FaBox,
      gradient: "from-blue-600 to-indigo-700",
    },
    {
      label: "With SKU",
      value: stats.withSku,
      icon: FaTag,
      gradient: "from-emerald-500 to-teal-600",
    },
    {
      label: "Added This Week",
      value: stats.recent,
      icon: Layers,
      gradient: "from-violet-500 to-purple-600",
    },
    {
      label: "QR Ready",
      value: stats.qrReady,
      icon: FaQrcode,
      gradient: "from-amber-500 to-orange-600",
    },
  ];

  const openAdd = () => {
    setEdit(null);
    setModalOpen(true);
  };

  return (
    <>
      <div className="space-y-8">
        {/* Hero */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-emerald-950 to-teal-900 p-8 text-white shadow-xl">
          <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-emerald-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 left-1/4 h-40 w-40 rounded-full bg-teal-400/20 blur-3xl" />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur-sm">
                <Sparkles size={12} className="text-emerald-300" />
                Product Catalog
              </div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Product Management
              </h2>
              <p className="mt-2 max-w-lg text-sm text-emerald-100/80">
                Add, edit, and manage your product catalog. Link encrypted QR
                codes to each product for authenticity verification.
              </p>
            </div>

            <button
              onClick={openAdd}
              className="inline-flex items-center gap-2 self-start rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/30 transition hover:brightness-110 lg:self-center"
            >
              <FaPlus size={14} />
              Add Product
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((card, i) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${card.gradient} p-5 text-white shadow-lg`}
            >
              <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/10" />
              <card.icon className="mb-3 text-2xl opacity-80" />
              <p className="text-3xl font-bold tabular-nums">
                {card.value.toLocaleString()}
              </p>
              <p className="mt-1 text-sm text-white/80">{card.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <FaSearch
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              size={14}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, SKU or description..."
              className="w-full rounded-xl border border-gray-200 py-3 pl-11 pr-4 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">
              {filteredProducts.length} product
              {filteredProducts.length !== 1 ? "s" : ""}
            </span>
            <div className="flex rounded-lg border border-gray-200 p-0.5">
              <button
                onClick={() => setViewMode("grid")}
                className={`rounded-md p-2 transition ${
                  viewMode === "grid"
                    ? "bg-emerald-600 text-white"
                    : "text-gray-400 hover:text-gray-600"
                }`}
              >
                <FaTh size={14} />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`rounded-md p-2 transition ${
                  viewMode === "list"
                    ? "bg-emerald-600 text-white"
                    : "text-gray-400 hover:text-gray-600"
                }`}
              >
                <FaList size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-gray-200 bg-white py-20">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600" />
            <p className="mt-4 text-sm text-gray-500">Loading products...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/50 py-20">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100">
              <Package className="text-3xl text-emerald-600" />
            </div>
            <p className="text-sm font-medium text-gray-600">
              {search ? "No products match your search" : "No products yet"}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              {search
                ? "Try a different search term"
                : "Add your first product to get started"}
            </p>
            {!search && (
              <button
                onClick={openAdd}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
              >
                <FaPlus size={12} /> Add Product
              </button>
            )}
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product, i) => (
              <motion.div
                key={product._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:border-emerald-200 hover:shadow-lg"
              >
                <div
                  className={`relative flex h-28 items-center justify-center bg-gradient-to-br ${getProductColor(product.name)}`}
                >
                  <div className="absolute inset-0 bg-black/10" />
                  <span className="relative text-4xl font-bold text-white/90">
                    {product.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                    <ShieldCheck size={10} />
                    Verified
                  </div>
                </div>

                <div className="p-5">
                  <h3 className="truncate text-base font-semibold text-gray-800">
                    {product.name}
                  </h3>
                  {product.sku && (
                    <span className="mt-1 inline-block rounded-md bg-gray-100 px-2 py-0.5 font-mono text-xs text-gray-600">
                      {product.sku}
                    </span>
                  )}
                  <p className="mt-3 line-clamp-2 text-sm text-gray-500">
                    {product.description || "No description provided"}
                  </p>
                  <p className="mt-3 text-xs text-gray-400">
                    {product.createdAt
                      ? `Added ${formattedDate(product.createdAt)}`
                      : "—"}
                  </p>

                  <div className="mt-4 flex items-center gap-2 border-t border-gray-100 pt-4">
                    <button
                      onClick={() => setAssignModal(product)}
                      title="Assign QR"
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-purple-50 py-2 text-xs font-medium text-purple-700 transition hover:bg-purple-100"
                    >
                      <FaQrcode size={12} /> Assign QR
                    </button>
                    <button
                      onClick={() => {
                        setEdit(product);
                        setModalOpen(true);
                      }}
                      className="rounded-xl bg-blue-50 p-2 text-blue-600 transition hover:bg-blue-100"
                      title="Edit"
                    >
                      <FaEdit size={14} />
                    </button>
                    <button
                      onClick={() => {
                        setDeleteId(product._id);
                        setConfirmDelete(true);
                      }}
                      className="rounded-xl bg-red-50 p-2 text-red-600 transition hover:bg-red-100"
                      title="Delete"
                    >
                      <FaTrash size={14} />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="grid grid-cols-12 gap-2 border-b bg-gradient-to-r from-gray-50 to-emerald-50/30 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <div className="col-span-4">Product</div>
              <div className="col-span-2">SKU</div>
              <div className="col-span-3">Description</div>
              <div className="col-span-1">Created</div>
              <div className="col-span-2 text-right">Actions</div>
            </div>
            {filteredProducts.map((product) => (
              <div
                key={product._id}
                className="grid grid-cols-12 items-center gap-2 border-b px-5 py-4 text-sm last:border-0 transition hover:bg-emerald-50/20"
              >
                <div className="col-span-4 flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${getProductColor(product.name)} text-sm font-bold text-white`}
                  >
                    {product.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="truncate font-medium text-gray-800">
                    {product.name}
                  </span>
                </div>
                <div className="col-span-2 truncate font-mono text-xs text-gray-600">
                  {product.sku || "—"}
                </div>
                <div
                  className="col-span-3 truncate text-gray-500"
                  title={product.description}
                >
                  {product.description || "—"}
                </div>
                <div className="col-span-1 text-xs text-gray-400">
                  {product.createdAt ? formattedDate(product.createdAt) : "—"}
                </div>
                <div className="col-span-2 flex justify-end gap-1">
                  <button
                    onClick={() => setAssignModal(product)}
                    className="rounded-lg bg-purple-50 p-2 text-purple-600 hover:bg-purple-100"
                    title="Assign QR"
                  >
                    <FaQrcode size={14} />
                  </button>
                  <button
                    onClick={() => {
                      setEdit(product);
                      setModalOpen(true);
                    }}
                    className="rounded-lg bg-blue-50 p-2 text-blue-600 hover:bg-blue-100"
                  >
                    <FaEdit size={14} />
                  </button>
                  <button
                    onClick={() => {
                      setDeleteId(product._id);
                      setConfirmDelete(true);
                    }}
                    className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100"
                  >
                    <FaTrash size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <ProductModal
          edit={edit}
          onClose={() => {
            setModalOpen(false);
            setEdit(null);
          }}
          onSaved={getProducts}
        />
      )}
      {confirmDelete && (
        <DeleteModal
          handler={handleDelete}
          onClose={() => {
            setConfirmDelete(false);
            setDeleteId(null);
          }}
          setid={setDeleteId}
        />
      )}
      {assignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-5 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
                  <FaQrcode />
                </div>
                <div>
                  <h3 className="font-semibold">Assign QR Codes</h3>
                  <p className="text-sm text-purple-100">{assignModal.name}</p>
                </div>
              </div>
            </div>
            <div className="p-6">
              <p className="text-sm text-gray-600">
                Generate unique encrypted QR codes and link them to{" "}
                <strong>{assignModal.name}</strong> from QR Code Management.
              </p>
              <div className="mt-5 flex gap-3">
                <button
                  onClick={() => setAssignModal(null)}
                  className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setAssignModal(null);
                    navigate("/dashboard/3d-qr/qr-codes");
                  }}
                  className="flex-1 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 py-2.5 text-sm font-medium text-white hover:brightness-110"
                >
                  Go to QR Codes
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
};

export default AdminProductManagement;
