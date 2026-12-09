"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Users,
  UserCheck,
  UserX,
  UserMinus,
  Check,
  Ban,
  X,
  Trash2,
  Gift,
} from "lucide-react";
import { listingsService } from "@/features/listings/services";
import {
  SuppliesSeller,
  SellersStats,
  SellerStatus,
  SellerFilterTabItem,
  SellerStatCardItem,
} from "@/features/listings/types";
import {
  sellerFilterTabs,
  sellerStatCardsConfig,
} from "@/features/listings/services";
import { useTranslation, TranslationKey } from "@/i18n";

const sellerCardLabelMap: Record<string, TranslationKey> = {
  total: "livestockSellers.totalSellers",
  active: "livestockSellers.activeSellers",
  inactive: "livestockSellers.inactiveSellers",
  blocked: "livestockSellers.blockedSellers",
};

const sellerTabLabelMap: Record<string, TranslationKey> = {
  all: "livestockSellers.allSellers",
  pending: "common.pending",
  active: "common.active",
  inactive: "common.inactive",
  blocked: "common.blocked",
};
import {
  StatCard,
  StatusBadge,
  Pagination,
  ConfirmModal,
  SuppliesSellerDetailsModal,
  GiftPointsModal,
  GiftPointsUserTarget,
  ConfirmModalVariant,
  DataTable,
  Column,
  TableToolbar,
  Breadcrumb,
} from "@/components";

type StatusTab = "all" | SellerStatus;

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Users,
  UserCheck,
  UserX,
  UserMinus,
};

interface ConfirmDialogState {
  isOpen: boolean;
  variant: ConfirmModalVariant;
  title: string;
  description: React.ReactNode;
  confirmText?: string;
  onConfirm: () => Promise<void> | void;
}

export default function SuppliesSellersPage() {
  const { t } = useTranslation();

  // State
  const [stats, setStats] = useState<SellersStats | null>(null);
  const [filterTabs, setFilterTabs] = useState<SellerFilterTabItem[]>(sellerFilterTabs);
  const [statCardsConfig, setStatCardsConfig] = useState<SellerStatCardItem[]>(sellerStatCardsConfig);
  const [sellers, setSellers] = useState<SuppliesSeller[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<StatusTab>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(4);

  // Modals state
  const [selectedSeller, setSelectedSeller] = useState<SuppliesSeller | null>(null);
  const [giftUser, setGiftUser] = useState<GiftPointsUserTarget | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>({
    isOpen: false,
    variant: "danger",
    title: "",
    description: "",
    onConfirm: () => {},
  });

  // Load KPI Stats, Filter Tabs, and Stat Cards config from service
  const loadMetadata = useCallback(async () => {
    try {
      const [statsRes, tabsRes, cardsRes] = await Promise.all([
        listingsService.getSuppliesSellersStats(),
        listingsService.getFilterTabs(),
        listingsService.getStatCardsConfig(),
      ]);
      if (statsRes.success && statsRes.data) setStats(statsRes.data);
      if (tabsRes.success && tabsRes.data) setFilterTabs(tabsRes.data);
      if (cardsRes.success && cardsRes.data) setStatCardsConfig(cardsRes.data);
    } catch (err) {
      console.error("Failed to load metadata:", err);
    }
  }, []);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  // Load Supplies Sellers Table Data from service
  const loadSellers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await listingsService.getSuppliesSellers({
        page: currentPage,
        limit: 10,
        statusTab: activeTab,
        search: searchQuery,
      });

      if (res.success && res.data) {
        setSellers(res.data.items);
        setTotalPages(res.data.pagination.totalPages || 4);
      }
    } catch (err) {
      console.error("Failed to load supplies sellers:", err);
    } finally {
      setLoading(false);
    }
  }, [activeTab, searchQuery, currentPage]);

  useEffect(() => {
    loadSellers();
  }, [loadSellers]);

  // Handlers for Actions
  const handleStatusChange = (seller: SuppliesSeller, newStatus: SellerStatus) => {
    if (newStatus === "blocked") {
      setConfirmDialog({
        isOpen: true,
        variant: "warning",
        title: t("common.confirmBlockUserTitle"),
        description: t("common.confirmBlockUserDesc", { name: seller.name }),
        confirmText: t("common.confirmBlock"),
        onConfirm: async () => {
          setActionLoading(true);
          try {
            await listingsService.updateSuppliesSellerStatus(seller.id, "blocked");
            setSellers((prev) =>
              prev.map((s) => (s.id === seller.id ? { ...s, status: "blocked" } : s))
            );
            if (selectedSeller?.id === seller.id) {
              setSelectedSeller((prev) => (prev ? { ...prev, status: "blocked" } : null));
            }
          } finally {
            setActionLoading(false);
            setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
          }
        },
      });
    } else if (newStatus === "active" && seller.status === "blocked") {
      setConfirmDialog({
        isOpen: true,
        variant: "unban",
        title: t("common.confirmUnblockUserTitle"),
        description: t("common.confirmUnblockUserDesc", { name: seller.name }),
        confirmText: t("common.confirmUnblock"),
        onConfirm: async () => {
          setActionLoading(true);
          try {
            await listingsService.updateSuppliesSellerStatus(seller.id, "active");
            setSellers((prev) =>
              prev.map((s) => (s.id === seller.id ? { ...s, status: "active" } : s))
            );
            if (selectedSeller?.id === seller.id) {
              setSelectedSeller((prev) => (prev ? { ...prev, status: "active" } : null));
            }
          } finally {
            setActionLoading(false);
            setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
          }
        },
      });
    } else {
      setSellers((prev) =>
        prev.map((s) => (s.id === seller.id ? { ...s, status: newStatus } : s))
      );
      if (selectedSeller?.id === seller.id) {
        setSelectedSeller((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
      listingsService.updateSuppliesSellerStatus(seller.id, newStatus);
    }
  };

  const handleDeleteSeller = (seller: SuppliesSeller) => {
    setConfirmDialog({
      isOpen: true,
      variant: "danger",
      title: t("common.confirmDeleteUserTitle"),
      description: t("common.confirmDeleteUserDesc", { name: seller.name }),
      confirmText: t("common.confirmDelete"),
      onConfirm: async () => {
        setActionLoading(true);
        try {
          await listingsService.deleteSuppliesSeller(seller.id);
          setSellers((prev) => prev.filter((s) => s.id !== seller.id));
          if (selectedSeller?.id === seller.id) {
            setSelectedSeller(null);
          }
        } finally {
          setActionLoading(false);
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        }
      },
    });
  };

  // Dynamic Columns Configuration for DataTable
  const columns: Column<SuppliesSeller>[] = [
    {
      key: "phone",
      header: t("suppliesSellers.phone", "رقم الهاتف"),
      sortable: true,
      align: "right",
      render: (seller) => (
        <span className="font-medium text-[#1E1E2D]" dir="ltr">{seller.phone}</span>
      ),
    },
    {
      key: "email",
      header: t("suppliesSellers.email", "بريد الكتروني"),
      sortable: true,
      align: "right",
      render: (seller) => (
        <span className="text-[#4A4E5A]">{seller.email}</span>
      ),
    },
    {
      key: "name",
      header: t("suppliesSellers.sellerName", "اسم البائع"),
      sortable: true,
      align: "right",
      render: (seller) => (
        <button
          type="button"
          onClick={() => setSelectedSeller(seller)}
          className="text-right font-bold text-[#1E1E2D] hover:text-[#1B6B4A] transition-colors cursor-pointer"
          title={t("livestockSellers.viewSellerDetails")}
        >
          {seller.name}
        </button>
      ),
    },
    {
      key: "status",
      header: t("common.status", "الحالة"),
      sortable: true,
      align: "center",
      render: (seller) => <StatusBadge status={seller.status} />,
    },
    {
      key: "productsCount",
      header: t("suppliesSellers.productsCount", "عدد المنتجات"),
      sortable: true,
      align: "center",
      render: (seller) => (
        <span className="font-bold text-[#1E1E2D]">{seller.productsCount}</span>
      ),
    },
    {
      key: "joinedDate",
      header: t("suppliesSellers.joinedDate", "تاريخ الانضمام"),
      sortable: true,
      align: "center",
      render: (seller) => (
        <span className="text-[#4A4E5A]">{seller.joinedDate}</span>
      ),
    },
    {
      key: "actions",
      header: t("common.actions", "الاجراءات"),
      align: "center",
      render: (seller) => (
        <div
          className="flex items-center justify-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Gift Points / Recharge Action */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setGiftUser({
                id: seller.id,
                name: seller.name,
                phone: seller.phone,
                role: t("suppliesSellers.roleLabel"),
              });
            }}
            title={t("common.giftPoints")}
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#237A55] hover:bg-[#ECF7F1] transition-colors cursor-pointer"
          >
            <Gift className="h-4 w-4" />
          </button>

          {/* Delete Action (Red Trash Modal) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteSeller(seller);
            }}
            title={t("livestockSellers.deleteSeller")}
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#1B6B4A] hover:bg-[#ECF7F1] transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>

          {/* Reject / Block Action (Gold Ban Modal) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleStatusChange(seller, "blocked");
            }}
            title={t("livestockSellers.blockSeller")}
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#F59E0B] hover:bg-amber-50 transition-colors cursor-pointer"
          >
            <Ban className="h-4 w-4" />
          </button>

          {/* Cancel / Inactive Action */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleStatusChange(seller, "inactive");
            }}
            title={t("common.deactivate")}
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#EF4444] hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Approve / Activate Action */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleStatusChange(seller, "active");
            }}
            title={t("livestockSellers.activateSeller")}
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#10B981] hover:bg-emerald-50 transition-colors cursor-pointer"
          >
            <Check className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Breadcrumb Header */}
      <Breadcrumb pageTitle={t("suppliesSellers.title", "بائعي المستلزمات")} />

      {/* 2. Top 4 Stat Cards from Service Config */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCardsConfig.map((card) => {
          const IconComponent = iconMap[card.iconName] || Users;
          const count = stats ? stats[card.countKey] : 0;
          return (
            <StatCard
              key={card.id}
              title={sellerCardLabelMap[card.id] ? t(sellerCardLabelMap[card.id]) : card.label}
              value={count}
              icon={IconComponent}
              loading={!stats}
              variant="gold"
            />
          );
        })}
      </div>

      {/* 2. Main Content Card */}
      <div className="rounded-2xl border border-[#EDEEF2] bg-white p-6 shadow-2xs">
        {/* Card Title */}
        <h2 className="text-lg font-bold text-[#1E1E2D] mb-6">
          {t("suppliesSellers.listTitle", "قائمة بائعي المستلزمات")}
        </h2>

        {/* Dynamic Reusable Table Toolbar */}
        <TableToolbar<StatusTab>
          searchQuery={searchQuery}
          onSearchChange={(query) => {
            setSearchQuery(query);
            setCurrentPage(1);
          }}
          searchPlaceholder={t("common.searchPlaceholder")}
          tabs={filterTabs.map((tab) => ({
            ...tab,
            label: sellerTabLabelMap[tab.id] ? t(sellerTabLabelMap[tab.id]) : tab.label,
          }))}
          activeTab={activeTab}
          onTabChange={(tabId) => {
            setActiveTab(tabId);
            setCurrentPage(1);
          }}
        />

        {/* 3. Reusable Dynamic Data Table with onRowClick */}
        <DataTable<SuppliesSeller>
          columns={columns}
          data={sellers}
          loading={loading}
          onRowClick={(seller) => setSelectedSeller(seller)}
          keyExtractor={(seller) => seller.id}
        />

        {/* 4. Pagination Component */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={(page) => setCurrentPage(page)}
          className="mt-6 border-t border-[#EDEEF2] pt-4"
        />
      </div>

      {/* Dynamic Reusable Confirm Modal */}
      <ConfirmModal
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDialog.onConfirm}
        title={confirmDialog.title}
        description={confirmDialog.description}
        variant={confirmDialog.variant}
        confirmText={confirmDialog.confirmText}
        loading={actionLoading}
      />

      {/* Dynamic Reusable Supplies Seller Details Modal */}
      <SuppliesSellerDetailsModal
        isOpen={Boolean(selectedSeller)}
        onClose={() => setSelectedSeller(null)}
        seller={selectedSeller}
        onStatusChange={(id, status) => {
          const s = sellers.find((x) => x.id === id);
          if (s) handleStatusChange(s, status);
        }}
        onGiftPoints={(s) => {
          setGiftUser({
            id: s.id,
            name: s.name,
            phone: s.phone,
            role: t("suppliesSellers.roleLabel"),
          });
        }}
      />

      {/* Gift Points / Recharge Modal */}
      <GiftPointsModal
        isOpen={Boolean(giftUser)}
        user={giftUser}
        onClose={() => setGiftUser(null)}
        onSuccess={() => {
          loadSellers();
        }}
      />
    </div>
  );
}
