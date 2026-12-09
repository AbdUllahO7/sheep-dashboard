"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  Eye,
  Package,
  Tag,
  Store,
  Trash2,
  CheckCircle2,
  DollarSign,
  Search,
  LayoutGrid,
  List,
  Filter,
  Calendar,
  Layers,
  MapPin,
  RefreshCw,
  UserCheck,
  Users,
} from "lucide-react";
import { listingsService } from "@/features/listings/services";
import { ProductItem } from "@/features/listings/types";
import { categoriesService } from "@/features/categories/services";
import { CategoryItem } from "@/features/categories/types";
import { useTranslation } from "@/i18n";
import {
  Breadcrumb,
  StatCard,
  Pagination,
  ConfirmModal,
  DataTable,
  Column,
  ProductDetailsModal,
  ConfirmModalVariant,
} from "@/components";

interface ConfirmDialogState {
  isOpen: boolean;
  variant: ConfirmModalVariant;
  title: string;
  description: React.ReactNode;
  confirmText?: string;
  onConfirm: () => Promise<void> | void;
}

type TabFilter = "all" | "active" | "inactive";
type ViewMode = "grid" | "table";

export default function ProductsPage() {
  const { t } = useTranslation();

  // State
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<TabFilter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalProductsCount, setTotalProductsCount] = useState<number>(0);

  // Modals state
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>({
    isOpen: false,
    variant: "danger",
    title: "",
    description: "",
    onConfirm: () => {},
  });

  // Load Categories for dropdown filter
  useEffect(() => {
    async function fetchCategories() {
      try {
        const res = await categoriesService.getCategories({ limit: 100 });
        if (res.success && res.data?.items) {
          setCategories(res.data.items);
        }
      } catch (err) {
        console.error("Failed to load categories:", err);
      }
    }
    fetchCategories();
  }, []);

  // Load Products list
  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      const isActiveParam =
        activeTab === "active" ? true : activeTab === "inactive" ? false : undefined;

      const res = await listingsService.getProducts({
        page: currentPage,
        limit: 12,
        search: searchQuery.trim() || undefined,
        categoryId: selectedCategory !== "all" ? Number(selectedCategory) : undefined,
        isActive: isActiveParam,
      });

      if (res.success && res.data) {
        setProducts(res.data.items || []);
        if (res.data.pagination) {
          setTotalPages(res.data.pagination.totalPages || 1);
          setTotalProductsCount(res.data.pagination.totalItems ?? res.data.items.length);
        }
      }
    } catch (err) {
      console.error("Failed to load products:", err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchQuery, selectedCategory, activeTab]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Handle Search Input Change
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  // Handle Tab Change
  const handleTabChange = (tab: TabFilter) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  // Handle Category Change
  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedCategory(e.target.value);
    setCurrentPage(1);
  };

  // Handle Delete Confirmation
  const confirmDelete = (product: ProductItem) => {
    setConfirmDialog({
      isOpen: true,
      variant: "danger",
      title: t("products.confirmDeleteTitle"),
      description: t("products.confirmDeleteDesc", { name: product.name }),
      confirmText: t("common.confirmDelete"),
      onConfirm: async () => {
        try {
          setActionLoading(true);
          await listingsService.deleteProduct(product.id);
          setProducts((prev) => prev.filter((p) => p.id !== product.id));
          setTotalProductsCount((prev) => Math.max(0, prev - 1));
          if (selectedProduct?.id === product.id) {
            setSelectedProduct(null);
          }
        } catch (err) {
          console.error("Failed to delete product:", err);
        } finally {
          setActionLoading(false);
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        }
      },
    });
  };

  // Computed KPI Stats
  const stats = useMemo(() => {
    const total = totalProductsCount;
    const active = products.filter((p) => p.isActive).length;
    const inactive = products.filter((p) => !p.isActive).length;
    const sellersCount = new Set(
      products.map((p) => p.sellerName).filter(Boolean)
    ).size;

    return { total, active, inactive, sellersCount };
  }, [products, totalProductsCount]);

  // Define Table Columns
  const columns: Column<ProductItem>[] = [
    {
      key: "name",
      header: t("products.productCol"),
      sortable: true,
      align: "right",
      render: (product) => (
        <div className="flex items-center gap-3">
          <div className="relative h-12 w-12 shrink-0 rounded-xl overflow-hidden border border-[#EDEEF2] bg-[#ECF7F1] flex items-center justify-center">
            {product.images && product.images.length > 0 ? (
              <img
                src={product.images[0]}
                alt={product.name}
                className="h-full w-full object-cover"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  if (target.src.includes("/img/Products/")) {
                    target.src = target.src.replace("/img/Products/", "/Products/");
                  } else {
                    target.src = "https://placehold.co/100x100/F5F1E8/B59E5F?text=Product";
                  }
                }}
              />
            ) : (
              <Package className="h-5 w-5 text-[#1B6B4A]" />
            )}
            {product.images && product.images.length > 1 && (
              <span className="absolute bottom-0.5 right-0.5 bg-black/70 text-white text-[9px] px-1 rounded-sm font-bold">
                +{product.images.length - 1}
              </span>
            )}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-bold text-[#1E1E2D] truncate max-w-[200px]" title={product.name}>
              {product.name}
            </span>
            <span className="text-[11px] text-[#8E8E93]">{t("products.idPrefix", { id: product.id })}</span>
          </div>
        </div>
      ),
    },
    {
      key: "categoryName",
      header: t("products.categoryAndBreedCol"),
      sortable: true,
      align: "right",
      render: (product) => (
        <div className="flex flex-col">
          <span className="text-xs font-semibold text-[#1E1E2D]">
            {product.categoryName || t("products.suppliesFallback")}
          </span>
          {product.breedName && (
            <span className="text-[11px] text-[#8E8E93]">{product.breedName}</span>
          )}
        </div>
      ),
    },
    {
      key: "sellerName",
      header: t("products.sellerCol"),
      sortable: true,
      align: "right",
      render: (product) => (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#1E1E2D]">
            <Store className="h-3 w-3 text-[#1B6B4A]" />
            <span>{product.sellerName}</span>
          </div>
          {product.sellerPhone && (
            <span className="text-[11px] text-[#8E8E93] dir-ltr text-right" dir="ltr">
              {product.sellerPhone}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "price",
      header: t("products.priceCol"),
      sortable: true,
      align: "right",
      render: (product) => (
        <span className="text-xs font-bold text-[#10B981]">
          {product.price.toLocaleString()} {t("common.currencySar")}
        </span>
      ),
    },
    {
      key: "isActive",
      header: t("common.status"),
      sortable: true,
      align: "center",
      render: (product) => (
        <span
          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${
            product.isActive
              ? "bg-[#ECF6ED] text-[#10B981] border-[#A7F3D0]"
              : "bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]"
          }`}
        >
          {product.isActive ? t("products.forSale") : t("common.inactive")}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: t("products.createdAtCol"),
      sortable: true,
      align: "right",
      render: (product) => (
        <span className="text-xs text-[#8E8E93]">{product.createdAt}</span>
      ),
    },
    {
      key: "actions",
      header: t("common.actions"),
      align: "center",
      render: (product) => (
        <div className="flex items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedProduct(product)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EDEEF2] bg-white text-[#1B6B4A] hover:bg-[#ECF7F1] transition-colors cursor-pointer"
            title={t("products.viewFullDetails")}
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => confirmDelete(product)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#FEE2E2] bg-white text-[#EF4444] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
            title={t("products.deleteProduct")}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Breadcrumb */}
      <Breadcrumb
        items={[
          { label: t("common.adminPanel"), href: "/" },
          { label: t("products.breadcrumb") },
        ]}
      />

      {/* 2. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E1E2D]">
            {t("products.title")}
          </h1>
          <p className="text-xs text-[#8E8E93] mt-1 font-medium">
            {t("products.subtitle")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadProducts()}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-xl border border-[#EDEEF2] bg-white px-3.5 py-2 text-xs font-semibold text-[#1E1E2D] hover:bg-[#ECF7F1] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#1B6B4A] ${loading ? "animate-spin" : ""}`} />
            <span>{t("common.refreshData")}</span>
          </button>
        </div>
      </div>

      {/* 3. KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={t("products.totalProducts")}
          value={stats.total.toLocaleString()}
          icon={Package}
          variant="gold"
        />
        <StatCard
          title={t("products.activeProducts")}
          value={stats.active.toLocaleString()}
          icon={CheckCircle2}
          variant="emerald"
        />
        <StatCard
          title={t("products.inactiveProducts")}
          value={stats.inactive.toLocaleString()}
          icon={Package}
          variant="amber"
        />
        <StatCard
          title={t("products.featuredSellers")}
          value={stats.sellersCount.toLocaleString()}
          icon={Users}
          variant="blue"
        />
      </div>

      {/* 4. Filter Toolbar & Tabs */}
      <div className="flex flex-col gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-[#EDEEF2] shadow-2xs">
        {/* Top Row: Tabs and View Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDEEF2] pb-4">
          {/* Status Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => handleTabChange("all")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === "all"
                  ? "bg-[#1B6B4A] text-white shadow-xs"
                  : "bg-[#F8F9FA] text-[#8E8E93] hover:text-[#1E1E2D]"
              }`}
            >
              {t("products.allCount", { count: totalProductsCount })}
            </button>
            <button
              type="button"
              onClick={() => handleTabChange("active")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === "active"
                  ? "bg-[#10B981] text-white shadow-xs"
                  : "bg-[#F8F9FA] text-[#8E8E93] hover:text-[#1E1E2D]"
              }`}
            >
              {t("products.forSale")} 🟢
            </button>
            <button
              type="button"
              onClick={() => handleTabChange("inactive")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === "inactive"
                  ? "bg-[#6B7280] text-white shadow-xs"
                  : "bg-[#F8F9FA] text-[#8E8E93] hover:text-[#1E1E2D]"
              }`}
            >
              {t("common.inactive")} ⚪
            </button>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 bg-[#F8F9FA] p-1 rounded-xl border border-[#EDEEF2]">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === "grid"
                  ? "bg-white text-[#1B6B4A] shadow-2xs"
                  : "text-[#8E8E93] hover:text-[#1E1E2D]"
              }`}
              title={t("common.gridView")}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t("common.grid")}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === "table"
                  ? "bg-white text-[#1B6B4A] shadow-2xs"
                  : "text-[#8E8E93] hover:text-[#1E1E2D]"
              }`}
              title={t("common.tableView")}
            >
              <List className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t("common.table")}</span>
            </button>
          </div>
        </div>

        {/* Bottom Row: Search & Category Dropdown */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 w-full">
            <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8E8E93]" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder={t("products.searchPlaceholder")}
              className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-[#EDEEF2] bg-[#F8F9FA] text-xs text-[#1E1E2D] placeholder-[#8E8E93] focus:border-[#1B6B4A] focus:bg-white focus:outline-none transition-colors"
            />
          </div>

          {/* Category Dropdown */}
          <div className="w-full sm:w-56 shrink-0">
            <select
              value={selectedCategory}
              onChange={handleCategoryChange}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#EDEEF2] bg-[#F8F9FA] text-xs text-[#1E1E2D] focus:border-[#1B6B4A] focus:bg-white focus:outline-none transition-colors cursor-pointer"
            >
              <option value="all">{t("products.allCategories")}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 5. Main Content: Grid vs Table */}
      {viewMode === "table" ? (
        <DataTable
          columns={columns}
          data={products}
          loading={loading}
          emptyMessage={t("products.emptyTable")}
        />
      ) : (
        <div>
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-[#EDEEF2] bg-white p-4 space-y-3 animate-pulse"
                >
                  <div className="h-44 w-full bg-gray-200 rounded-xl" />
                  <div className="h-4 w-3/4 bg-gray-200 rounded" />
                  <div className="h-3 w-1/2 bg-gray-200 rounded" />
                  <div className="h-6 w-full bg-gray-100 rounded" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-[#EDEEF2] bg-white p-12 text-center space-y-3">
              <div className="h-12 w-12 rounded-full bg-[#ECF7F1] text-[#1B6B4A] flex items-center justify-center mx-auto">
                <Package className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-bold text-[#1E1E2D]">{t("products.emptyGridTitle")}</h3>
              <p className="text-xs text-[#8E8E93] max-w-sm mx-auto">
                {t("products.emptyGridDesc")}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("all");
                  setActiveTab("all");
                  setCurrentPage(1);
                }}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#ECF7F1] text-[#1B6B4A] text-xs font-bold hover:bg-[#BBE0CD] transition-colors cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{t("common.resetFilters")}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {products.map((product) => {
                const primaryImage =
                  product.images && product.images.length > 0
                    ? product.images[0]
                    : null;

                return (
                  <div
                    key={product.id}
                    className="group flex flex-col justify-between rounded-2xl border border-[#EDEEF2] bg-white overflow-hidden shadow-2xs hover:shadow-md hover:border-[#1B6B4A]/40 transition-all duration-200"
                  >
                    {/* Top Image Section */}
                    <div className="relative h-48 w-full bg-[#ECF7F1] overflow-hidden flex items-center justify-center">
                      {primaryImage ? (
                        <img
                          src={primaryImage}
                          alt={product.name}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            if (target.src.includes("/img/Products/")) {
                              target.src = target.src.replace("/img/Products/", "/Products/");
                            } else {
                              target.src = "https://placehold.co/400x300/F5F1E8/B59E5F?text=Product";
                            }
                          }}
                        />
                      ) : (
                        <Package className="h-12 w-12 text-[#1B6B4A]/50" />
                      )}

                      {/* Status Badge */}
                      <span
                        className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-xs ${
                          product.isActive
                            ? "bg-[#10B981] text-white"
                            : "bg-[#6B7280] text-white"
                        }`}
                      >
                        {product.isActive ? t("products.forSale") : t("common.inactive")}
                      </span>

                      {/* Images Count Pill */}
                      {product.images && product.images.length > 1 && (
                        <span className="absolute bottom-2.5 left-2.5 bg-black/70 text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 backdrop-blur-xs">
                          <Layers className="h-3 w-3" />
                          <span>{t("products.imagesCount", { count: product.images.length })}</span>
                        </span>
                      )}

                      {/* Category Pill */}
                      <span className="absolute top-2.5 left-2.5 bg-white/90 text-[#1B6B4A] border border-[#BBE0CD] text-[10px] font-bold px-2 py-0.5 rounded-md shadow-2xs backdrop-blur-xs">
                        {product.categoryName || t("products.suppliesFallback")}
                      </span>
                    </div>

                    {/* Content Section */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        {/* Title & Breed */}
                        <h3
                          className="text-xs font-bold text-[#1E1E2D] line-clamp-1 group-hover:text-[#1B6B4A] transition-colors"
                          title={product.name}
                        >
                          {product.name}
                        </h3>

                        {product.breedName && (
                          <div className="flex items-center gap-1 mt-1 text-[11px] text-[#8E8E93]">
                            <Tag className="h-3 w-3 text-[#237A55]" />
                            <span>{product.breedName}</span>
                            {product.age !== undefined && (
                              <span>• {t("products.ageYears", { age: product.age })}</span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Price & Seller Info */}
                      <div className="pt-2 border-t border-[#F3F4F8] space-y-2">
                        <div className="flex items-baseline justify-between">
                          <span className="text-[11px] text-[#8E8E93]">{t("products.askingPrice")}</span>
                          <span className="text-sm font-bold text-[#10B981]">
                            {product.price.toLocaleString()} {t("common.currencySar")}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-[#4A4E5A]">
                          <div className="flex items-center gap-1.5 truncate">
                            <Store className="h-3 w-3 text-[#1B6B4A] shrink-0" />
                            <span className="truncate font-medium">{product.sellerName}</span>
                          </div>
                          <span className="text-[10px] text-[#8E8E93] shrink-0">
                            #{product.id}
                          </span>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2 pt-2 border-t border-[#F3F4F8]">
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-[#1B6B4A] bg-[#ECF7F1] py-2 text-xs font-bold text-[#1B6B4A] hover:bg-[#1B6B4A] hover:text-white transition-all cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>{t("common.details")}</span>
                        </button>
                       
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 6. Pagination */}
      {!loading && products.length > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={(page) => setCurrentPage(page)}
        />
      )}

      {/* 7. Product Details Modal */}
      <ProductDetailsModal
        isOpen={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        product={selectedProduct}
        onDelete={(prod) => {
          confirmDelete(prod);
        }}
      />

      {/* 8. Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmDialog.isOpen}
        variant={confirmDialog.variant}
        title={confirmDialog.title}
        description={confirmDialog.description}
        confirmText={confirmDialog.confirmText}
        onClose={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDialog.onConfirm}
        loading={actionLoading}
      />
    </div>
  );
}
