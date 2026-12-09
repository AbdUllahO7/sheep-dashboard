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
import { usersService } from "@/features/users/services";
import {
  CustomerUser,
  CustomerStats,
  CustomerStatus,
  CustomerFilterTabItem,
  CustomerStatCardItem,
} from "@/features/users/types";
import {
  customerFilterTabs,
  customerStatCardsConfig,
} from "@/features/users/services";
import { useTranslation, TranslationKey } from "@/i18n";

const customerCardLabelMap: Record<string, TranslationKey> = {
  activeCustomers: "customers.activeCustomers",
  activeSellers: "customers.activeSellers",
  openAuctions: "customers.openAuctions",
  liveStreams: "customers.liveStreams",
};

const customerTabLabelMap: Record<string, TranslationKey> = {
  all: "customers.allCustomers",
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
  CustomerDetailsModal,
  GiftPointsModal,
  GiftPointsUserTarget,
  ConfirmModalVariant,
  DataTable,
  Column,
  TableToolbar,
  Breadcrumb,
} from "@/components";

type StatusTab = "all" | CustomerStatus;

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

export default function CustomersPage() {
  const { t } = useTranslation();

  // State
  const [stats, setStats] = useState<CustomerStats | null>(null);
  const [filterTabs, setFilterTabs] = useState<CustomerFilterTabItem[]>(customerFilterTabs);
  const [statCardsConfig, setStatCardsConfig] = useState<CustomerStatCardItem[]>(customerStatCardsConfig);
  const [customers, setCustomers] = useState<CustomerUser[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<StatusTab>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(4);

  // Modals state
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerUser | null>(null);
  const [detailedCustomer, setDetailedCustomer] = useState<CustomerUser | null>(null);
  const [detailsLoading, setDetailsLoading] = useState<boolean>(false);
  const [giftUser, setGiftUser] = useState<GiftPointsUserTarget | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>({
    isOpen: false,
    variant: "danger",
    title: "",
    description: "",
    onConfirm: () => {},
  });

  // Load KPI Stats, Filter Tabs, and Stat Cards from service
  useEffect(() => {
    async function loadMetadata() {
      try {
        const [statsRes, tabsRes, cardsRes] = await Promise.all([
          usersService.getCustomersStats(),
          usersService.getFilterTabs(),
          usersService.getStatCardsConfig(),
        ]);
        if (statsRes.success && statsRes.data) setStats(statsRes.data);
        if (tabsRes.success && tabsRes.data) setFilterTabs(tabsRes.data);
        if (cardsRes.success && cardsRes.data) setStatCardsConfig(cardsRes.data);
      } catch (err) {
        console.error("Failed to load customer metadata:", err);
      }
    }
    loadMetadata();
  }, []);

  // Load Customers Table Data from service
  const loadCustomers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await usersService.getCustomers({
        page: currentPage,
        limit: 10,
        statusTab: activeTab,
        search: searchQuery,
      });

      if (res.success && res.data) {
        setCustomers(res.data.items);
        setTotalPages(res.data.pagination.totalPages || 4);
      }
    } catch (err) {
      console.error("Failed to load customers:", err);
    } finally {
      setLoading(false);
    }
  }, [activeTab, searchQuery, currentPage]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  // Fetch full customer details when modal opens
  const openCustomerModal = useCallback(async (customer: CustomerUser) => {
    setSelectedCustomer(customer);
    setDetailedCustomer(customer); // show basic data immediately
    setDetailsLoading(true);
    try {
      const res = await usersService.getCustomerDetails(String(customer.id));
      if (res.success && res.data) {
        const raw = ((res.data as Record<string, unknown>).data ?? res.data) as Record<string, unknown>;
        const rawStatus =
          raw.accountStatus ??
          raw.account_Status ??
          raw.userStatus ??
          raw.status ??
          (raw.isApproved === false ? "pending" : undefined) ??
          raw.isActive;
        setDetailedCustomer({
          ...customer,
          name:              String(raw.fullName ?? raw.name ?? raw.userName ?? customer.name),
          email:             String(raw.email ?? raw.profile_Email ?? customer.email),
          phone:             String(raw.phoneNumber ?? raw.phone_Number ?? customer.phone),
          address:           raw.address ? String(raw.address) : customer.address,
          bidsCount:         Number(raw.auctionsParticipated ?? raw.bidsCount ?? raw.totalBids ?? raw.auctionsCount ?? 0),
          ordersCount:       Number(raw.wonAuctionsCount ?? raw.ordersCount ?? raw.totalOrders ?? 0),
          totalSpent:        Number(raw.walletBalance ?? raw.totalSpent ?? raw.totalPurchases ?? 0),
          interactionsCount: Number(raw.liveCommentsCount ?? raw.interactionsCount ?? raw.interactions ?? customer.interactionsCount ?? 0),
          status:            rawStatus !== undefined ? usersService.mapBackendToStatus(rawStatus) : customer.status,
          joinedDate:        raw.createdAt ? String(raw.createdAt) : customer.joinedDate,
        });
      }
    } catch (err) {
      console.error("Failed to load customer details:", err);
    } finally {
      setDetailsLoading(false);
    }
  }, []);


  // Handlers for Status and Actions
  const handleStatusChange = async (customer: CustomerUser, newStatus: CustomerStatus) => {
    if (newStatus === "blocked") {
      setConfirmDialog({
        isOpen: true,
        variant: "warning",
        title: t("common.confirmBlockUserTitle"),
        description: t("common.confirmBlockUserDesc", { name: customer.name }),
        confirmText: t("common.confirmBlock"),
        onConfirm: async () => {
          setActionLoading(true);
          try {
            await usersService.updateCustomerStatus(customer.id, "blocked");
            setCustomers((prev) =>
              prev.map((c) => (c.id === customer.id ? { ...c, status: "blocked" } : c))
            );
            if (selectedCustomer?.id === customer.id) {
              setSelectedCustomer((prev) => (prev ? { ...prev, status: "blocked" } : null));
            }
          } finally {
            setActionLoading(false);
            setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
          }
        },
      });
    } else if (newStatus === "active" && customer.status === "blocked") {
      setConfirmDialog({
        isOpen: true,
        variant: "unban",
        title: t("common.confirmUnblockUserTitle"),
        description: t("common.confirmUnblockUserDesc", { name: customer.name }),
        confirmText: t("common.confirmUnblock"),
        onConfirm: async () => {
          setActionLoading(true);
          try {
            await usersService.updateCustomerStatus(customer.id, "active");
            setCustomers((prev) =>
              prev.map((c) => (c.id === customer.id ? { ...c, status: "active" } : c))
            );
            if (selectedCustomer?.id === customer.id) {
              setSelectedCustomer((prev) => (prev ? { ...prev, status: "active" } : null));
            }
          } finally {
            setActionLoading(false);
            setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
          }
        },
      });
    } else {
      try {
        const res = await usersService.updateCustomerStatus(customer.id, newStatus);
        if (res.success !== false) {
          setCustomers((prev) =>
            prev.map((c) => (c.id === customer.id ? { ...c, status: newStatus } : c))
          );
          if (selectedCustomer?.id === customer.id) {
            setSelectedCustomer((prev) => (prev ? { ...prev, status: newStatus } : null));
          }
        } else {
          loadCustomers();
        }
      } catch {
        loadCustomers();
      }
    }
  };

  const handleDeleteCustomer = (customer: CustomerUser) => {
    setConfirmDialog({
      isOpen: true,
      variant: "danger",
      title: t("common.confirmDeleteUserTitle"),
      description: t("common.confirmDeleteUserDesc", { name: customer.name }),
      confirmText: t("common.confirmDelete"),
      onConfirm: async () => {
        setActionLoading(true);
        try {
          await usersService.deleteCustomer(customer.id);
          setCustomers((prev) => prev.filter((c) => c.id !== customer.id));
          if (selectedCustomer?.id === customer.id) {
            setSelectedCustomer(null);
          }
        } finally {
          setActionLoading(false);
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        }
      },
    });
  };

  // Dynamic Columns Configuration for DataTable
  const columns: Column<CustomerUser>[] = [
    {
      key: "phone",
      header: t("customers.phone", "رقم الهاتف"),
      sortable: true,
      align: "right",
      render: (customer) => (
        <span className="font-medium text-[#1E1E2D]" dir="ltr">{customer.phone}</span>
      ),
    },
    {
      key: "email",
      header: t("customers.email", "بريد الكتروني"),
      sortable: true,
      align: "right",
      render: (customer) => (
        <span className="text-[#4A4E5A]">{customer.email}</span>
      ),
    },
    {
      key: "name",
      header: t("customers.customerName", "اسم العميل"),
      sortable: true,
      align: "right",
      render: (customer) => (
        <button
          type="button"
          onClick={() => openCustomerModal(customer)}
          className="text-right font-bold text-[#1E1E2D] hover:text-[#1B6B4A] transition-colors cursor-pointer"
          title={t("customers.viewCustomerDetails")}
        >
          {customer.name}
        </button>
      ),
    },
    {
      key: "status",
      header: t("common.status", "الحالة"),
      sortable: true,
      align: "center",
      render: (customer) => <StatusBadge status={customer.status} />,
    },
    {
      key: "interactionsCount",
      header: t("customers.interactionsCount", "التفاعلات"),
      sortable: true,
      align: "center",
      render: (customer) => (
        <span className="font-bold text-[#1E1E2D]">{customer.interactionsCount}</span>
      ),
    },
    {
      key: "joinedDate",
      header: t("customers.joinedDate", "تاريخ الانضمام"),
      sortable: true,
      align: "center",
      render: (customer) => (
        <span className="text-[#4A4E5A]">{customer.joinedDate}</span>
      ),
    },
    {
      key: "actions",
      header: t("common.actions", "الاجراءات"),
      align: "center",
      render: (customer) => (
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
                id: customer.id,
                name: customer.name,
                phone: customer.phone,
                email: customer.email,
                role: t("customers.roleLabel"),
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
              handleDeleteCustomer(customer);
            }}
            title={t("customers.deleteCustomer")}
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#1B6B4A] hover:bg-[#ECF7F1] transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>

          {/* Reject / Block Action (Gold Ban Modal) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleStatusChange(customer, "blocked");
            }}
            title={t("customers.blockCustomer")}
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#F59E0B] hover:bg-amber-50 transition-colors cursor-pointer"
          >
            <Ban className="h-4 w-4" />
          </button>

          {/* Cancel / Inactive Action */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleStatusChange(customer, "inactive");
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
              handleStatusChange(customer, "active");
            }}
            title={t("customers.activateCustomer")}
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
      <Breadcrumb pageTitle={t("customers.title", "إدارة العملاء")} />

      {/* 2. Top 4 Stat Cards from Service Config */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCardsConfig.map((card) => {
          const IconComponent = iconMap[card.iconName] || Users;
          const count = stats ? stats[card.countKey] : 0;
          return (
            <StatCard
              key={card.id}
              title={customerCardLabelMap[card.id] ? t(customerCardLabelMap[card.id]) : card.label}
              value={count}
              icon={IconComponent}
              loading={!stats}
              variant="gold"
            />
          );
        })}
      </div>

      {/* 3. Main Content Card */}
      <div className="rounded-2xl border border-[#EDEEF2] bg-white p-6 shadow-2xs">
        {/* Card Title */}
        <h2 className="text-lg font-bold text-[#1E1E2D] mb-6">
          {t("customers.listTitle", "قائمة العملاء")}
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
            label: customerTabLabelMap[tab.id] ? t(customerTabLabelMap[tab.id]) : tab.label,
          }))}
          activeTab={activeTab}
          onTabChange={(tabId) => {
            setActiveTab(tabId);
            setCurrentPage(1);
          }}
        />

        {/* Reusable Dynamic Data Table with onRowClick */}
        <DataTable<CustomerUser>
          columns={columns}
          data={customers}
          loading={loading}
          onRowClick={(customer) => openCustomerModal(customer)}
          keyExtractor={(customer) => customer.id}
        />

        {/* Pagination Component */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={(page) => setCurrentPage(page)}
          className="mt-6 border-t border-[#EDEEF2] pt-4"
        />
      </div>

      {/* Customer Details Modal */}
      <CustomerDetailsModal
        isOpen={Boolean(selectedCustomer)}
        customer={detailedCustomer}
        loading={detailsLoading}
        onClose={() => {
          setSelectedCustomer(null);
          setDetailedCustomer(null);
        }}
        onStatusChange={(cust, status) => {
          handleStatusChange(cust, status);
        }}
        onDelete={(cust) => {
          handleDeleteCustomer(cust);
        }}
        onGiftPoints={(cust) => {
          setGiftUser({
            id: cust.id,
            name: cust.name,
            phone: cust.phone,
            email: cust.email,
            role: t("customers.roleLabel"),
          });
        }}
      />

      {/* Gift Points / Recharge Modal */}
      <GiftPointsModal
        isOpen={Boolean(giftUser)}
        user={giftUser}
        onClose={() => setGiftUser(null)}
        onSuccess={() => {
          loadCustomers();
          if (selectedCustomer && giftUser?.id === selectedCustomer.id) {
            openCustomerModal(selectedCustomer);
          }
        }}
      />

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
    </div>
  );
}
