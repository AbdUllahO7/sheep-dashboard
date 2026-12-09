"use client";

import React, { useEffect } from "react";
import { cn } from "@/core/utils/cn";
import { useTranslation } from "@/i18n";
import { LivestockSeller, SellerStatus } from "@/features/listings/types";
import { StatusBadge } from "./StatusBadge";
import { ToggleSwitch } from "./ToggleSwitch";
import { X, Gift } from "lucide-react";

export interface SellerDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  seller: LivestockSeller | null;
  onToggleAuctions?: (sellerId: string, enabled: boolean) => void;
  onToggleLiveStream?: (sellerId: string, enabled: boolean) => void;
  onStatusChange?: (sellerId: string, status: SellerStatus) => void;
  onGiftPoints?: (seller: LivestockSeller) => void;
  className?: string;
}

export function SellerDetailsModal({
  isOpen,
  onClose,
  seller,
  onToggleAuctions,
  onToggleLiveStream,
  onStatusChange,
  onGiftPoints,
  className,
}: SellerDetailsModalProps) {
  const { isRTL, tr } = useTranslation();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !seller) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div
        className={cn(
          "relative z-10 w-full max-w-[680px] rounded-[28px] bg-white p-7 sm:p-8 shadow-2xl transition-all animate-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto",
          className
        )}
      >
        {/* Top Close Button */}
        <button
          onClick={onClose}
          aria-label={tr("إغلاق", "Close")}
          className={cn(
            "absolute top-6 flex h-7 w-7 items-center justify-center rounded-full border border-[#1E1E2D] text-[#1E1E2D] hover:bg-stone-100 transition-colors cursor-pointer",
            isRTL ? "left-6" : "right-6"
          )}
        >
          <X className="h-4 w-4" strokeWidth={2.5} />
        </button>

        {/* 1. Header: Seller Title, Badge & Date */}
        <div className="text-center mb-6 pt-1">
          <div className="flex items-center justify-center gap-3">
            <h2 className="text-xl sm:text-2xl font-bold text-[#1B6B4A]">{seller.name}</h2>
            <StatusBadge status={seller.status} />
          </div>
          <p className="text-xs text-[#8E8E93] mt-1.5 font-medium">
            {tr("تاريخ الانضمام:", "Joined Date:")} {seller.createdAt || "—"}
          </p>
        </div>

        {/* 2. Top 3 Stat Cards in a row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-5">
          {/* Card 1: Total Auctions */}
          <div className="rounded-2xl bg-[#EBF3FC] p-4 text-center">
            <p className="text-xs text-[#4A4E5A] font-medium">{tr("إجمالي المزادات", "Total Auctions")}</p>
            <p className="text-2xl font-bold text-[#1E1E2D] mt-1">{seller.auctionsCount || 28}</p>
          </div>

          {/* Card 2: Active Auctions */}
          <div className="rounded-2xl bg-[#ECF6ED] p-4 text-center">
            <p className="text-xs text-[#4A4E5A] font-medium">{tr("المزادات النشطة", "Active Auctions")}</p>
            <p className="text-2xl font-bold text-[#10B981] mt-1">3458</p>
          </div>

          {/* Card 3: Completed Auctions */}
          <div className="rounded-2xl bg-[#EFF8F3] p-4 text-center">
            <p className="text-xs text-[#4A4E5A] font-medium">{tr("المزادات المكتملة", "Completed Auctions")}</p>
            <p className="text-2xl font-bold text-[#1B6B4A] mt-1">24</p>
          </div>
        </div>

        {/* 3. Middle Section: Related Info & Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 mb-5">
          {/* Right Box: Related Information (7 cols) */}
          <div className={cn("sm:col-span-7 rounded-2xl border border-[#EDEEF2] bg-white p-5 flex flex-col justify-between", isRTL ? "text-right" : "text-left")}>
            <h3 className="text-sm font-bold text-[#1E1E2D] mb-3">{tr("المعلومات ذات الصلة", "Related Information")}</h3>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-start gap-1">
                <span className="text-[#8E8E93]">{tr("البريد الإلكتروني:", "Email:")}</span>
                <span className="font-semibold text-[#1E1E2D]">{seller.email || "info@shepherdsupply.com"}</span>
              </div>
              <div className="flex items-center justify-start gap-1">
                <span className="text-[#8E8E93]">{tr("الهاتف:", "Phone:")}</span>
                <span className="font-semibold text-[#1E1E2D]" dir="ltr">{seller.phone || "+966 50 111 2222"}</span>
              </div>
              <div className="leading-relaxed">
                <span className="text-[#8E8E93] ml-1">{tr("العنوان:", "Address:")}</span>
                <span className="font-medium text-[#1E1E2D]">
                  {tr("شارع التجارة 456، المنطقة التجارية، المملكة العربية السعودية", "456 Trade St, Business District, Saudi Arabia")}
                </span>
              </div>
            </div>
          </div>

          {/* Left Box: Actions (5 cols) */}
          <div className="sm:col-span-5 rounded-2xl border border-[#EDEEF2] bg-white p-5 flex flex-col justify-between">
            <h3 className={cn("text-sm font-bold text-[#1E1E2D] mb-3", isRTL ? "text-right" : "text-left")}>
              {tr("الإجراءات", "Actions")}
            </h3>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onGiftPoints?.(seller)}
                className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-[#1B6B4A] bg-[#ECF7F1] py-2.5 px-4 text-xs font-bold text-[#237A55] hover:bg-[#D3ECDE] transition-colors cursor-pointer"
              >
                <Gift className="h-4 w-4" />
                {tr("إهداء نقاط / شحن رصيد", "Gift Points / Top-up")}
              </button>
              <button
                type="button"
                onClick={() => onStatusChange?.(seller.id, "inactive")}
                className="w-full rounded-xl border border-[#F87171] bg-white py-2.5 px-4 text-xs font-bold text-[#EF4444] hover:bg-rose-50 transition-colors cursor-pointer"
              >
                {tr("تعطيل مؤقت", "Temporary Deactivate")}
              </button>
              <button
                type="button"
                onClick={() => onStatusChange?.(seller.id, "blocked")}
                className="w-full rounded-xl border border-[#EF4444] bg-white py-2.5 px-4 text-xs font-bold text-[#DC2626] hover:bg-rose-50 transition-colors cursor-pointer"
              >
                {tr("إيقاف نهائي", "Permanent Ban")}
              </button>
            </div>
          </div>
        </div>

        {/* 4. Bottom Section: Feature Permissions Toggles */}
        <div className="space-y-3">
          {/* Row 1: Auctions Permission */}
          <div className="flex items-center justify-between rounded-2xl border border-[#EDEEF2] bg-white p-4">
            <div className={isRTL ? "text-right" : "text-left"}>
              <h4 className="text-xs font-bold text-[#1E1E2D]">{tr("المزادات", "Auctions")}</h4>
              <p className="text-[11px] text-[#8E8E93] mt-0.5">
                {tr("السماح لهذا البائع بإنشاء وإدارة المزادات", "Allow this seller to create and manage auctions")}
              </p>
            </div>
            <ToggleSwitch
              checked={seller.isAuctionsEnabled}
              onChange={(val) => onToggleAuctions?.(seller.id, val)}
              color="green"
            />
          </div>

          {/* Row 2: Live Stream Permission */}
          <div className="flex items-center justify-between rounded-2xl border border-[#EDEEF2] bg-white p-4">
            <div className={isRTL ? "text-right" : "text-left"}>
              <h4 className="text-xs font-bold text-[#1E1E2D]">{tr("البث المباشر", "Live Stream")}</h4>
              <p className="text-[11px] text-[#8E8E93] mt-0.5">
                {tr("السماح لهذا البائع بالبث المباشر", "Allow this seller to host live streams")}
              </p>
            </div>
            <ToggleSwitch
              checked={seller.isLiveStreamEnabled}
              onChange={(val) => onToggleLiveStream?.(seller.id, val)}
              color="green"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

