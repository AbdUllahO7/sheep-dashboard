"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { cn } from "@/core/utils/cn";
import { useTranslation } from "@/i18n";
import { AuctionTableItem, AuctionDetailsData } from "@/features/auctions/types";
import { auctionsService } from "@/features/auctions/services";
import { StatusBadge } from "./StatusBadge";
import { X, Gavel, Calendar, User, Phone, Radio, DollarSign, MapPin, History, Trash2, CheckCircle2, ShieldAlert } from "lucide-react";

export interface AuctionDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  auction: AuctionTableItem | null;
  onAccept?: (auction: AuctionTableItem) => void;
  onStop?: (auction: AuctionTableItem) => void;
  onToggleLive?: (auction: AuctionTableItem) => void;
  errorMessage?: string | null;
  onClearError?: () => void;
  className?: string;
}

export function AuctionDetailsModal({
  isOpen,
  onClose,
  auction,
  onAccept,
  onStop,
  onToggleLive,
  errorMessage,
  onClearError,
  className,
}: AuctionDetailsModalProps) {
  const { isRTL, tr } = useTranslation();
  const [details, setDetails] = useState<AuctionDetailsData | null>(null);
  const [loadingDetails, setLoadingDetails] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen && auction) {
      setLoadingDetails(true);
      auctionsService
        .getAuctionById(auction.id)
        .then((res) => {
          if (res.success && res.data) {
            setDetails(res.data);
          } else {
            setDetails(auction as unknown as AuctionDetailsData);
          }
        })
        .catch(() => {
          setDetails(auction as unknown as AuctionDetailsData);
        })
        .finally(() => {
          setLoadingDetails(false);
        });
    } else {
      setDetails(null);
    }
  }, [isOpen, auction]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !auction) return null;

  const activeData = details || (auction as unknown as AuctionDetailsData);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Modal Box */}
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "relative z-10 w-full max-w-3xl transform overflow-hidden rounded-3xl bg-white p-6 sm:p-8 text-right shadow-2xl transition-all duration-300 max-h-[90vh] overflow-y-auto",
          className
        )}
      >
        {/* Top Close Button */}
        <button
          onClick={onClose}
          aria-label={tr("إغلاق", "Close")}
          className={cn(
            "absolute top-6 flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#1E1E2D] transition-colors cursor-pointer",
            isRTL ? "left-6" : "right-6"
          )}
        >
          <X className="h-4 w-4" />
        </button>

        {/* 1. Header: Auction Title, Badge & Date */}
        <div className="text-center mb-6 pt-1">
          <div className="flex items-center justify-center gap-3">
            <h2 className="text-xl sm:text-2xl font-bold text-[#1B6B4A]">{activeData.title}</h2>
            <StatusBadge status={activeData.status} />
          </div>
          <p className="text-xs text-[#8E8E93] mt-1.5 font-medium">
            {tr("تاريخ الإنشاء:", "Created Date:")} {activeData.createdAt}
          </p>
        </div>

        {/* Error Alert Banner inside Modal */}
        {errorMessage && (
          <div className="flex items-center justify-between rounded-2xl bg-rose-50 border border-rose-200 p-4 mb-6 text-xs font-semibold text-rose-800 animate-in fade-in">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            {onClearError && (
              <button
                type="button"
                onClick={onClearError}
                className="text-rose-500 hover:text-rose-700 font-bold px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        )}

        {/* 2. Top Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="rounded-2xl bg-[#ECF7F1] p-3.5 text-center border border-[#BBE0CD]">
            <p className="text-xs text-[#8E8E93] font-medium">{tr("إجمالي المزايدات", "Total Bids")}</p>
            <p className="text-xl font-bold text-[#237A55] mt-1">{activeData.totalBids}</p>
          </div>
          <div className="rounded-2xl bg-[#ECF6ED] p-3.5 text-center border border-[#A7F3D0]">
            <p className="text-xs text-[#8E8E93] font-medium">{tr("أعلى سعر حالي", "Current Highest Bid")}</p>
            <p className="text-xl font-bold text-[#10B981] mt-1">
              {activeData.currentBid?.toLocaleString() || "0"} 
            </p>
          </div>
          <div className="rounded-2xl bg-[#EBF3FC] p-3.5 text-center border border-[#CBD5E1]">
            <p className="text-xs text-[#8E8E93] font-medium">{tr("سعر البداية", "Starting Price")}</p>
            <p className="text-xl font-bold text-[#2563EB] mt-1">
              {activeData.startingPrice?.toLocaleString() || "0"}
            </p>
          </div>
          <div className="rounded-2xl bg-[#EFF8F3] p-3.5 text-center border border-[#FDE68A]">
            <p className="text-xs text-[#8E8E93] font-medium">{tr("حالة المزاد", "Auction Status")}</p>
            <div className="mt-1.5 flex justify-center">
              <StatusBadge status={activeData.status} />
            </div>
          </div>
        </div>

        {/* 3. Images Gallery (if any) */}
        {activeData.images && activeData.images.length > 0 && (
          <div className="mb-6">
            <h4 className="text-xs font-bold text-[#1E1E2D] mb-3">{tr("صور المزاد", "Auction Photos")}</h4>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {activeData.images.map((imgUrl, i) => (
                <div
                  key={i}
                  className="relative h-28 w-28 shrink-0 rounded-2xl overflow-hidden border border-[#EDEEF2] bg-[#ECF7F1]"
                >
                  <img
                    src={imgUrl}
                    alt={`Auction ${i + 1}`}
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      if (target.src.includes("/img/")) {
                        target.src = target.src.replace("/img/", "/auctionImg/");
                      } else if (target.src.includes("/auctionImg/")) {
                        target.src = target.src.replace("/auctionImg/", "/");
                      } else {
                        target.src = "https://placehold.co/300x300/F5F1E8/B59E5F?text=Horse";
                      }
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. Details Container */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          {/* Information (7 cols) */}
          <div className="sm:col-span-7 rounded-2xl border border-[#EDEEF2] bg-white p-5 space-y-3">
            <h3 className="text-xs font-bold text-[#1E1E2D]">{tr("معلومات المزاد والبائع", "Auction & Seller Info")}</h3>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <User className="h-3.5 w-3.5 text-[#237A55]" />
                <span className="text-[#8E8E93]">{tr("اسم البائع:", "Seller Name:")}</span>
                <span className="font-semibold text-[#1E1E2D]">{activeData.sellerName}</span>
              </div>
              {activeData.sellerPhone && (
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-[#237A55]" />
                  <span className="text-[#8E8E93]">{tr("رقم الجوال:", "Phone:")}</span>
                  <span className="font-medium text-[#1E1E2D] dir-ltr text-right" dir="ltr">
                    {activeData.sellerPhone}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Gavel className="h-3.5 w-3.5 text-[#237A55]" />
                <span className="text-[#8E8E93]">{tr("التصنيف:", "Category:")}</span>
                <span className="font-semibold text-[#1E1E2D]">{activeData.category}</span>
              </div>
              {activeData.address && (
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-[#237A55]" />
                  <span className="text-[#8E8E93]">{tr("الموقع / العنوان:", "Location / Address:")}</span>
                  <span className="font-medium text-[#1E1E2D]">{activeData.address}</span>
                </div>
              )}
              {activeData.description && (
                <div className="pt-2 border-t border-[#F3F4F8]">
                  <span className="text-[#8E8E93] block mb-1">{tr("الوصف:", "Description:")}</span>
                  <p className="text-[#1E1E2D] bg-[#F8F9FA] p-3 rounded-xl leading-relaxed">
                    {activeData.description}
                  </p>
                </div>
              )}
            </div>

            {/* Bids History if available */}
            {activeData.bidsHistory && activeData.bidsHistory.length > 0 && (
              <div className="pt-3 border-t border-[#F3F4F8]">
                <div className="flex items-center gap-2 mb-2">
                  <History className="h-3.5 w-3.5 text-[#237A55]" />
                  <h4 className="text-xs font-bold text-[#1E1E2D]">{tr("سجل المزايدات الأخيرة", "Recent Bids History")}</h4>
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {activeData.bidsHistory.map((bid) => (
                    <div
                      key={bid.id}
                      className="flex items-center justify-between bg-[#ECF7F1] px-3 py-2 rounded-xl text-xs"
                    >
                      <span className="font-bold text-[#1E1E2D]">{bid.bidderName}</span>
                      <span className="font-bold text-[#10B981]">{bid.amount.toLocaleString()} </span>
                      <span className="text-[#8E8E93] text-[11px]">{bid.createdAt}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Admin Controls (5 cols) */}
          <div className="sm:col-span-5 rounded-2xl border border-[#EDEEF2] bg-white p-5 flex flex-col justify-between space-y-3">
            <div>
              <h3 className="text-xs font-bold text-[#1E1E2D] mb-3">{tr("إجراءات الإدارة", "Admin Actions")}</h3>
              <div className="space-y-2">
                {/* Accept Button: Only for upcoming auctions */}
                {activeData.status === "upcoming" && (
                  <button
                    type="button"
                    onClick={() => onAccept?.(auction)}
                    className="w-full rounded-xl py-2.5 px-3 text-xs font-bold bg-[#10B981] text-white hover:bg-[#059669] transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{tr("قبول واعتماد المزاد", "Approve & Publish Auction")}</span>
                  </button>
                )}

                {/* Stop Button: Only for active auctions */}
                {activeData.status === "active" && (
                  <button
                    type="button"
                    onClick={() => onStop?.(auction)}
                    className="w-full rounded-xl py-2.5 px-3 text-xs font-bold border border-[#F59E0B] text-[#D97706] bg-[#FFFBEB] hover:bg-[#FEF3C7] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>{tr("إيقاف المزاد", "Stop Auction")}</span>
                  </button>
                )}

                {/* Stopped Auction Info */}
                {activeData.status === "stopped" && (
                  <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] p-3 text-center">
                    <div className="flex items-center justify-center gap-1.5 text-[#D97706] text-xs font-bold mb-1">
                      <ShieldAlert className="h-4 w-4" />
                      <span>{tr("المزاد متوقف", "Auction Stopped")}</span>
                    </div>
                    <p className="text-[11px] text-[#92400E]">
                      {tr(
                        "تم إيقاف هذا المزاد. لا يتيح النظام إعادة فتح مزاد تم إيقافه.",
                        "This auction has been stopped and cannot be reopened."
                      )}
                    </p>
                  </div>
                )}

                {/* Completed Auction Info */}
                {activeData.status === "completed" && (
                  <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-3 text-center">
                    <div className="flex items-center justify-center gap-1.5 text-[#059669] text-xs font-bold mb-1">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{tr("المزاد مكتمل", "Auction Completed")}</span>
                    </div>
                    <p className="text-[11px] text-[#065F46]">
                      {tr("انتهت فترة المزاد واكتملت المزايدات بنجاح.", "The auction period ended and bidding completed successfully.")}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="text-[11px] text-[#8E8E93] text-center pt-2 border-t border-[#F3F4F8]">
              {tr("معرّف المزاد:", "Auction ID:")} #{auction.id}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
