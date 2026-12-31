import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaDownload,
  FaQrcode,
  FaCopy,
  FaCheck,
  FaLayerGroup,
  FaShieldAlt,
  FaSearch,
  FaTh,
  FaList,
  FaSync,
} from "react-icons/fa";
import { Sparkles, Zap, Package, ChevronDown } from "lucide-react";
import toast from "react-hot-toast";
import { apiconnector } from "../../../utils/apiconnector";
import { PRODUCT_URL, STATIC_DATA, THREE_D_QR_URL } from "../../../apis/all-api";
import type { Product } from "../../product-management/product-modal";
import Cookies from "js-cookie";

interface GeneratedQr {
  id: string;
  serialId: string;
  status: "active" | "pending";
  createdAt: string;
  productId?: string;
  productName?: string;
}

const PRESETS = [10, 25, 50, 100, 500];

const buildQrList = (count: number, prefix = "QR"): GeneratedQr[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `${prefix}-${Date.now()}-${String(i).padStart(4, "0")}`,
    serialId: `SN-${String(10000 + i).padStart(6, "0")}`,
    status: "active" as const,
    createdAt: new Date().toISOString(),
  }));

const qrImageUrl = (data: string) =>
  `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(data)}&bgcolor=ffffff&color=1e3a8a`;

const parseProducts = (data: unknown): Product[] => {
  if (Array.isArray(data)) return data as Product[];
  const d = data as Record<string, unknown>;
  if (Array.isArray(d?.data)) {
    const nested = d.data as { data?: Product[] }[];
    return nested[0]?.data ?? [];
  }
  if (Array.isArray((d?.products as Product[]))) return d.products as Product[];
  return [];
};

const parseGeneratedQrs = (data: unknown, fallbackCount = 0): GeneratedQr[] => {
  const d = data as Record<string, unknown>;
  const nested = (d?.data as { data?: unknown[] }[])?.[0]?.data;
  const raw =
    (Array.isArray(nested) && nested) ||
    (Array.isArray(data) && data) ||
    (Array.isArray(d?.qrs) && d.qrs) ||
    (Array.isArray(d?.data) && d.data) ||
    (Array.isArray(d?.three_d_qr) && d.three_d_qr) ||
    [];

  if (raw.length > 0) {
    return raw.map((item, i) => {
      const q = item as Record<string, unknown>;
      const product = q.product as Record<string, unknown> | undefined;
      const id = String(
        q.qrID ?? q.qrId ?? q.qr_id ?? q.id ?? q._id ?? `QR-${Date.now()}-${i}`
      );
      const serialId = String(
        q.serialID ?? q.serialId ?? q.serial_id ?? `SN-${String(10000 + i).padStart(6, "0")}`
      );
      const isUsed = q.isUsed === true || q.is_used === true;
      const isActive = q.isActive !== false && q.is_active !== false && !isUsed;
      return {
        id,
        serialId,
        status: isActive ? "active" : "pending",
        createdAt: String(q.createdAt ?? q.created_at ?? new Date().toISOString()),
        productId: String(
          q.product_id ?? q.productId ?? product?._id ?? product?.id ?? ""
        ) || undefined,
        productName: String(
          q.product_name ?? q.productName ?? product?.name ?? ""
        ) || undefined,
      };
    });
  }

  return fallbackCount > 0 ? buildQrList(fallbackCount) : [];
};

const parseTotalPages = (data: unknown, listLength: number, limit: number): number => {
  const d = data as Record<string, unknown>;
  const nestedMeta = (d?.data as { metadata?: { maxPage?: number; totalPages?: number }[] }[])?.[0]
    ?.metadata?.[0];
  const meta =
    nestedMeta ??
    (d?.metadata as { maxPage?: number; totalPages?: number }[])?.[0] ??
    (d?.meta as { maxPage?: number; totalPages?: number });
  if (meta?.maxPage) return meta.maxPage;
  if (meta?.totalPages) return meta.totalPages;
  if (typeof d?.totalPages === "number") return d.totalPages as number;
  if (typeof d?.maxPage === "number") return d.maxPage as number;
  return Math.max(1, Math.ceil(listLength / limit));
};

const buildThreeDQrUrl = (params: {
  limit: number;
  page: number;
  search?: string;
  qrID?: string;
  product_id?: string;
}) => {
  const qs = new URLSearchParams();
  qs.set("limit", String(params.limit));
  qs.set("page", String(params.page));
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.qrID?.trim()) qs.set("qrID", params.qrID.trim());
  if (params.product_id?.trim()) qs.set("product_id", params.product_id.trim());
  return `${THREE_D_QR_URL.GET}?${qs.toString()}`;
};

const QrCodeManagement = () => {
  const token = Cookies.get("access_token");
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [quantity, setQuantity] = useState(25);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [generatedQrs, setGeneratedQrs] = useState<GeneratedQr[]>([]);
  const [qrsLoading, setQrsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [filterQrId, setFilterQrId] = useState("");
  const [filterQrIdInput, setFilterQrIdInput] = useState("");
  const [filterProductId, setFilterProductId] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [stats, setStats] = useState({
    totalQrs: 0,
    availableQrs: 0,
    scannedQrs: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await apiconnector<any>(
          "GET",
          STATIC_DATA.GET_QR_STATISTICS,
          {},
          { Authorization: `Bearer ${token}` }
        );
        const data = res?.data?.data;
        if (data) {
          setStats({
            totalQrs: data.totalQrs ?? 0,
            availableQrs: data.availableQRs ?? 0,
            scannedQrs: data.scannedQrs ?? 0,
          });
        }
      } catch {
        /* keep defaults */
      }
    };
    fetchStats();
  }, [token]);

  useEffect(() => {
    const fetchProducts = async () => {
      setProductsLoading(true);
      try {
        const response = await apiconnector<any>(
          "GET",
          `${PRODUCT_URL.GET_PRODUCTS_URL}?limit=100&page=1`,
          {},
          { Authorization: `Bearer ${token}` }
        );
        const list = parseProducts(response?.data?.data);
        setProducts(list);
        if (list.length > 0) {
          setSelectedProductId((prev) => prev || list[0]._id);
        }
      } catch {
        setProducts([]);
        toast.error("Failed to load products");
      } finally {
        setProductsLoading(false);
      }
    };
    fetchProducts();
  }, [token]);

  const selectedProduct = useMemo(
    () => products.find((p) => p._id === selectedProductId),
    [products, selectedProductId]
  );

  const fetchThreeDQrs = async () => {
    setQrsLoading(true);
    try {
      const url = buildThreeDQrUrl({
        limit,
        page,
        search,
        qrID: filterQrId,
        product_id: filterProductId,
      });
      const response = await apiconnector<any>(
        "GET",
        url,
        {},
        { Authorization: `Bearer ${token}` }
      );
      const payload = response?.data?.data ?? response?.data;
      const qrs = parseGeneratedQrs(payload);
      setGeneratedQrs(qrs);
      setTotalPages(parseTotalPages(payload, qrs.length, limit));
      setStats((s) => ({
        ...s,
        totalQrs: qrs.length || s.totalQrs,
        availableQrs: qrs.filter((q) => q.status === "active").length || s.availableQrs,
      }));
    } catch {
      setGeneratedQrs([]);
      setTotalPages(1);
    } finally {
      setQrsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setFilterQrId(filterQrIdInput);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput, filterQrIdInput]);

  useEffect(() => {
    fetchThreeDQrs();
  }, [token, page, limit, search, filterQrId, filterProductId]);

  const applyFilters = () => {
    setSearch(searchInput);
    setFilterQrId(filterQrIdInput);
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput("");
    setFilterQrIdInput("");
    setSearch("");
    setFilterQrId("");
    setFilterProductId("");
    setPage(1);
  };

  const simulateProgress = () => {
    setProgress(0);
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 95) {
          clearInterval(interval);
          return 95;
        }
        return p + Math.random() * 18;
      });
    }, 120);
    return interval;
  };

  const handleGenerate = async () => {
    if (!selectedProductId) {
      toast.error("Please select a product");
      return;
    }
    if (quantity < 1 || quantity > 1000) {
      toast.error("Quantity must be between 1 and 1000");
      return;
    }
    setGenerating(true);
    const progressInterval = simulateProgress();
    const toastId = toast.loading(
      `Generating ${quantity} QR codes for ${selectedProduct?.name ?? "product"}...`
    );

    try {
      const response = await apiconnector<any>(
        "POST",
        THREE_D_QR_URL.GENERATE,
        { product_id: selectedProductId, quantity },
        { Authorization: `Bearer ${token}` }
      );
      const ok = response.data?.status ?? response.data?.success;
      if (ok) {
        toast.success(`${quantity} QR codes generated successfully`);
        setPage(1);
        await fetchThreeDQrs();
      } else {
        throw new Error(response.data?.message || "Generation failed");
      }
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ||
        (err as Error)?.message ||
        "Failed to generate QR codes";
      toast.error(message);
    }

    clearInterval(progressInterval);
    setProgress(100);
    setTimeout(() => setProgress(0), 800);
    toast.dismiss(toastId);
    setGenerating(false);
  };

  const handleExport = (format: "csv" | "json") => {
    if (generatedQrs.length === 0) {
      toast.error("Generate QR codes first");
      return;
    }
    let content: string;
    let mime: string;
    let filename: string;

    if (format === "csv") {
      content = [
        "QR ID,Serial ID,Status,Created At",
        ...generatedQrs.map(
          (q) => `${q.id},${q.serialId},${q.status},${q.createdAt}`
        ),
      ].join("\n");
      mime = "text/csv";
      filename = "qr-codes-export.csv";
    } else {
      content = JSON.stringify(generatedQrs, null, 2);
      mime = "application/json";
      filename = "qr-codes-export.json";
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${generatedQrs.length} QR codes`);
  };

  const copyToClipboard = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const statCards = [
    {
      label: "Total QR Codes",
      value: stats.totalQrs,
      icon: FaQrcode,
      gradient: "from-blue-600 to-indigo-700",
    },
    {
      label: "Available",
      value: stats.availableQrs,
      icon: Package,
      gradient: "from-emerald-500 to-teal-600",
    },
    {
      label: "Scanned",
      value: stats.scannedQrs,
      icon: Zap,
      gradient: "from-violet-500 to-purple-600",
    },
    {
      label: "Current Batch",
      value: generatedQrs.length,
      icon: FaLayerGroup,
      gradient: "from-amber-500 to-orange-600",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-900 p-8 text-white shadow-xl">
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-indigo-400/20 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur-sm">
              <Sparkles size={12} className="text-amber-300" />
              Encrypted 3D QR Engine
            </div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              QR Code Management
            </h2>
            <p className="mt-2 max-w-lg text-sm text-blue-100/80">
              Generate unique encrypted QR codes at scale, manage bulk batches,
              and export ready-to-print assets for product authentication.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                fetchThreeDQrs();
                toast.success("QR list refreshed");
              }}
              disabled={qrsLoading}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-medium backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-50"
            >
              <FaSync className={qrsLoading ? "animate-spin" : ""} size={13} />
              Refresh
            </button>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-5 py-4 backdrop-blur-md">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-400 to-indigo-500 shadow-lg">
                <FaShieldAlt className="text-xl text-white" />
              </div>
              <div>
                <p className="text-xs text-blue-200">Security</p>
                <p className="text-sm font-semibold">AES-256 Encrypted</p>
              </div>
            </div>
          </div>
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

      {/* Generate + Export */}
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50/50 p-6 shadow-sm lg:col-span-3">
          <div className="absolute right-0 top-0 h-32 w-32 rounded-bl-full bg-blue-100/40" />
          <h3 className="relative mb-1 flex items-center gap-2 text-lg font-semibold text-gray-800">
            <FaQrcode className="text-blue-600" />
            Generate QR Codes
          </h3>
          <p className="relative mb-6 text-sm text-gray-500">
            Select a product and generate encrypted QR codes in bulk
          </p>

          <div className="relative mb-5">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Product
            </label>
            <div className="relative">
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                disabled={productsLoading || products.length === 0}
                className="w-full appearance-none rounded-xl border border-gray-200 bg-white px-4 py-3 pr-10 text-sm font-medium text-gray-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-gray-50"
              >
                {productsLoading ? (
                  <option value="">Loading products...</option>
                ) : products.length === 0 ? (
                  <option value="">No products available</option>
                ) : (
                  products.map((product) => (
                    <option key={product._id} value={product._id}>
                      {product.name}
                      {product.sku ? ` (${product.sku})` : ""}
                    </option>
                  ))
                )}
              </select>
              <ChevronDown
                size={18}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
            </div>
            {selectedProduct?.description && (
              <p className="mt-2 line-clamp-2 text-xs text-gray-500">
                {selectedProduct.description}
              </p>
            )}
          </div>

          <div className="relative mb-5">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">
                Quantity
              </label>
              <span className="rounded-lg bg-blue-700 px-3 py-1 text-sm font-bold text-white tabular-nums">
                {quantity}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={500}
              value={Math.min(quantity, 500)}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-full bg-blue-100 accent-blue-700"
            />
            <input
              type="number"
              min={1}
              max={1000}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="mt-3 w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="relative mb-6 flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset}
                onClick={() => setQuantity(preset)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                  quantity === preset
                    ? "bg-blue-700 text-white shadow-md"
                    : "bg-white text-gray-600 ring-1 ring-gray-200 hover:ring-blue-300"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <AnimatePresence>
            {generating && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="relative mb-4 overflow-hidden"
              >
                <div className="mb-1 flex justify-between text-xs text-gray-500">
                  <span>Generating encrypted codes...</span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-blue-100">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-500"
                    animate={{ width: `${progress}%` }}
                    transition={{ ease: "easeOut" }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            onClick={handleGenerate}
            disabled={generating || !selectedProductId || products.length === 0}
            className="relative w-full rounded-xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition hover:brightness-110 disabled:opacity-60"
          >
            {generating
              ? "Generating..."
              : `Generate ${quantity} QR Codes${selectedProduct ? ` for ${selectedProduct.name}` : ""}`}
          </button>
        </div>

        {localStorage.getItem("role") === "admin" && (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h3 className="mb-1 flex items-center gap-2 text-lg font-semibold text-gray-800">
            <FaDownload className="text-emerald-600" />
            Download / Export
          </h3>
          <p className="mb-6 text-sm text-gray-500">
            Export your batch for printing or distribution
          </p>

          <div className="space-y-3">
            <button
              onClick={() => handleExport("csv")}
              className="flex w-full items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/50 px-4 py-3.5 text-sm font-medium text-emerald-800 transition hover:bg-emerald-50"
            >
              <span>Export as CSV</span>
              <FaDownload />
            </button>
            <button
              onClick={() => handleExport("json")}
              className="flex w-full items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/50 px-4 py-3.5 text-sm font-medium text-indigo-800 transition hover:bg-indigo-50"
            >
              <span>Export as JSON</span>
              <FaDownload />
            </button>
          </div>

          <div className="mt-6 rounded-xl bg-gray-50 p-4">
            <p className="text-xs font-medium text-gray-500">Batch info</p>
            <p className="mt-1 text-2xl font-bold text-gray-800 tabular-nums">
              {generatedQrs.length}
            </p>
            <p className="text-xs text-gray-400">codes ready to export</p>
          </div>
        </div>
        )}
      </div>

      {/* QR List */}
      {qrsLoading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-gray-200 bg-white py-20">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
          <p className="mt-4 text-sm text-gray-500">Loading 3D QR codes...</p>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-gray-200 bg-white shadow-sm"
        >
          <div className="border-b border-gray-100 p-5">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">
                  Generated QR Codes
                </h3>
                <p className="text-sm text-gray-500">
                  Page {page} of {totalPages} · {generatedQrs.length} on this page
                </p>
              </div>
              <div className="flex rounded-lg border border-gray-200 p-0.5">
                <button
                  onClick={() => setViewMode("grid")}
                  className={`rounded-md p-2 ${viewMode === "grid" ? "bg-blue-700 text-white" : "text-gray-400"}`}
                >
                  <FaTh size={14} />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`rounded-md p-2 ${viewMode === "list" ? "bg-blue-700 text-white" : "text-gray-400"}`}
                >
                  <FaList size={14} />
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative sm:col-span-2">
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={12} />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && applyFilters()}
                  placeholder="Search..."
                  className="w-full rounded-xl border border-gray-200 py-2.5 pl-8 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="relative">
                <select
                  value={filterProductId}
                  onChange={(e) => {
                    setFilterProductId(e.target.value);
                    setPage(1);
                  }}
                  className="w-full appearance-none rounded-xl border border-gray-200 px-4 py-2.5 pr-9 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All products</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
              </div>
              <input
                type="text"
                value={filterQrIdInput}
                onChange={(e) => setFilterQrIdInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && applyFilters()}
                placeholder="Filter by QR ID"
                className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {[10, 25, 50, 100].map((n) => (
                  <option key={n} value={n}>
                    {n} per page
                  </option>
                ))}
              </select>
              <button
                onClick={applyFilters}
                className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
              >
                Apply filters
              </button>
              {(search || filterQrId || filterProductId) && (
                <button
                  onClick={clearFilters}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {generatedQrs.length > 0 ? (
            viewMode === "grid" ? (
              <div className="grid gap-4 p-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {generatedQrs.map((qr, i) => (
                <motion.div
                  key={qr.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className="group rounded-2xl border border-gray-100 bg-gradient-to-b from-white to-gray-50 p-4 shadow-sm transition hover:border-blue-200 hover:shadow-md"
                >
                  <div className="relative mx-auto mb-3 flex h-36 w-36 items-center justify-center overflow-hidden rounded-xl bg-white p-2 shadow-inner ring-1 ring-gray-100">
                    <img
                      src={qrImageUrl(qr.id)}
                      alt={`QR ${qr.serialId}`}
                      className="h-full w-full object-contain"
                      loading="lazy"
                    />
                  </div>
                  <p className="truncate text-center text-xs font-medium text-gray-700">
                    {qr.productName || "—"}
                  </p>
                  <p className="truncate text-center font-mono text-xs font-semibold text-gray-800">
                    {qr.serialId}
                  </p>
                  <p className="mt-0.5 truncate text-center font-mono text-[10px] text-gray-400">
                    {qr.id}
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium capitalize ${
                        qr.status === "active"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {qr.status}
                    </span>
                    <button
                      onClick={() => copyToClipboard(qr.id, qr.id)}
                      className="rounded-lg p-1.5 text-gray-400 transition hover:bg-blue-50 hover:text-blue-600"
                    >
                      {copiedId === qr.id ? (
                        <FaCheck size={12} className="text-green-600" />
                      ) : (
                        <FaCopy size={12} />
                      )}
                    </button>
                  </div>
                </motion.div>
              ))}
              </div>
            ) : (
            <div className="overflow-x-auto">
              <div className="grid min-w-[760px] grid-cols-12 gap-2 border-b bg-gray-50 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                <div className="col-span-1">QR</div>
                <div className="col-span-2">QR ID</div>
                <div className="col-span-2">Product</div>
                <div className="col-span-2">Serial ID</div>
                <div className="col-span-1">Status</div>
                <div className="col-span-3">Created</div>
                <div className="col-span-1" />
              </div>
              {generatedQrs.map((qr) => (
                <div
                  key={qr.id}
                  className="grid min-w-[760px] grid-cols-12 items-center gap-2 border-b px-5 py-3 text-sm last:border-0 hover:bg-blue-50/30"
                >
                  <div className="col-span-1">
                    <img
                      src={qrImageUrl(qr.id)}
                      alt=""
                      className="h-10 w-10 rounded-lg ring-1 ring-gray-100"
                    />
                  </div>
                  <div className="col-span-2 truncate font-mono text-xs text-blue-700">
                    {qr.id}
                  </div>
                  <div className="col-span-2 truncate text-xs text-gray-700">
                    {qr.productName || "—"}
                  </div>
                  <div className="col-span-2 font-mono text-xs text-gray-600">
                    {qr.serialId}
                  </div>
                  <div className="col-span-1">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs capitalize ${
                        qr.status === "active"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {qr.status}
                    </span>
                  </div>
                  <div className="col-span-3 text-xs text-gray-400">
                    {new Date(qr.createdAt).toLocaleString()}
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <button
                      onClick={() => copyToClipboard(qr.id, qr.id)}
                      className="rounded-lg p-2 text-gray-400 hover:bg-blue-100 hover:text-blue-600"
                    >
                      {copiedId === qr.id ? <FaCheck size={12} /> : <FaCopy size={12} />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            )
          ) : (
            <div className="py-16 text-center text-sm text-gray-500">
              No QR codes match your filters
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-2 border-t border-gray-100 p-5">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1 || qrsLoading}
                className="rounded-full border border-gray-200 px-4 py-2 text-sm disabled:opacity-50"
              >
                ← Prev
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  onClick={() => setPage(pageNum)}
                  className={`rounded-full px-4 py-2 text-sm transition ${
                    page === pageNum
                      ? "bg-blue-700 text-white"
                      : "border border-gray-200 hover:bg-blue-50"
                  }`}
                >
                  {pageNum}
                </button>
              ))}
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages || qrsLoading}
                className="rounded-full border border-gray-200 px-4 py-2 text-sm disabled:opacity-50"
              >
                Next →
              </button>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
};

export default QrCodeManagement;
