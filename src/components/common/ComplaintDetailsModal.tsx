"use client";

import React, { useEffect, useState } from "react";
import { X, Check, Trash2, Star, User, Phone, Store } from "lucide-react";
import { ComplaintReviewItem } from "@/features/reviews/types";
import { apiClient } from "@/core/services/apiClient";
import { apiConfig } from "@/config/api.config";
import { customerDetailsCache, sellerDetailsCache } from "@/features/reviews/services";
import { StatusBadge } from "./StatusBadge";
import { useTranslation } from "@/i18n";

export interface ComplaintDetailsModalProps {
  complaint: ComplaintReviewItem | null;
  isOpen: boolean;
  onClose: () => void;
  onResolve?: (id: string | number) => Promise<void> | void;
  onReject?: (id: string | number) => Promise<void> | void;
  onDeleteReview?: (id: string | number) => Promise<void> | void;
  actionLoading?: boolean;
}

const isPhoneNumber = (val?: unknown): boolean => {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  return trimmed.startsWith("+") || /^[0-9\s\-+()]{7,}$/.test(trimmed);
};

const isGenericName = (val?: unknown): boolean => {
  if (!val || typeof val !== "string") return true;
  const trimmed = val.trim().toLowerCase();
  return (
    !trimmed ||
    trimmed === "بائع" ||
    trimmed === "عميل" ||
    trimmed === "مستخدم" ||
    trimmed === "user" ||
    trimmed === "seller" ||
    trimmed === "customer" ||
    trimmed === "admin" ||
    trimmed === "-" ||
    trimmed === "—"
  );
};

export function ComplaintDetailsModal({
  complaint,
  isOpen,
  onClose,
  onResolve,
  onReject,
  onDeleteReview,
  actionLoading = false,
}: ComplaintDetailsModalProps) {
  const { tr } = useTranslation();
  const [resolvedSeller, setResolvedSeller] = useState<{ storeName?: string; sellerName?: string } | null>(null);
  const [resolvedCustomer, setResolvedCustomer] = useState<{ name?: string; phone?: string } | null>(null);
  const [loadingDetails, setLoadingDetails] = useState<boolean>(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !complaint) {
      setResolvedSeller(null);
      setResolvedCustomer(null);
      setLoadingDetails(false);
      return;
    }

    const sellerId = complaint.sellerId;
    const customerId = complaint.customerId;

    // Check if initial names are already valid or in cache
    const cachedSeller = sellerId ? sellerDetailsCache.get(sellerId) : undefined;
    const cachedCustomer = customerId ? customerDetailsCache.get(customerId) : undefined;

    let initSellerStore = !isGenericName(complaint.sellerStore) ? complaint.sellerStore : cachedSeller?.storeName;
    let initSellerName = (!isGenericName(complaint.sellerName) && !complaint.sellerName.startsWith("بائع #")) ? complaint.sellerName : cachedSeller?.sellerName;

    let initCustomerName = (!isGenericName(complaint.customerName) && !complaint.customerName.startsWith("عميل #")) ? complaint.customerName : cachedCustomer?.name;
    let initCustomerPhone = complaint.customerPhone || cachedCustomer?.phone;

    setResolvedSeller({
      storeName: initSellerStore,
      sellerName: initSellerName || initSellerStore,
    });

    setResolvedCustomer({
      name: initCustomerName,
      phone: initCustomerPhone,
    });

    const needsSellerFetch = (!initSellerStore && !initSellerName) && Boolean(sellerId);
    const needsCustomerFetch = (!initCustomerName) && Boolean(customerId);

    if (needsSellerFetch || needsCustomerFetch) {
      setLoadingDetails(true);
      Promise.allSettled([
        needsSellerFetch && sellerId ? (async () => {
          try {
            const bRes = await apiClient.get<Record<string, unknown>>(
              apiConfig.endpoints.users.businessDetails,
              { params: { userId: sellerId } }
            );
            const bData = (bRes?.data || bRes) as Record<string, unknown>;
            const bProfile = (bData?.data || bData?.value || bData) as Record<string, unknown>;
            if (bProfile && typeof bProfile === "object" && (bProfile.storeName || bProfile.store_Name || bProfile.fullName || bProfile.name)) {
              const storeName = String(bProfile.storeName || bProfile.store_Name || "").trim();
              const sellerName = String(bProfile.fullName || bProfile.full_Name || bProfile.name || "").trim();
              const phone = String(bProfile.phoneNumber || bProfile.phone_Number || bProfile.phone || bProfile.whatsapp_Number || "").trim();
              sellerDetailsCache.set(sellerId, {
                storeName: storeName || sellerName || "متجر مسجل",
                sellerName: sellerName || storeName,
                phone: phone || undefined,
              });
              setResolvedSeller({ storeName: storeName || sellerName, sellerName: sellerName || storeName });
              return;
            }

            const uRes = await apiClient.get<Record<string, unknown>>(
              apiConfig.endpoints.users.customerDetails,
              { params: { userId: sellerId } }
            );
            const uData = (uRes?.data || uRes) as Record<string, unknown>;
            const profile = (uData?.data || uData?.value || uData) as Record<string, unknown>;
            if (profile && typeof profile === "object") {
              const name = String(profile.fullName || profile.full_Name || profile.name || profile.userName || "").trim();
              if (name && !isPhoneNumber(name)) {
                sellerDetailsCache.set(sellerId, { storeName: name, sellerName: name });
                setResolvedSeller({ storeName: name, sellerName: name });
              }
            }
          } catch {
            // Ignore error
          }
        })() : Promise.resolve(),
        needsCustomerFetch && customerId ? (async () => {
          try {
            const uRes = await apiClient.get<Record<string, unknown>>(
              apiConfig.endpoints.users.customerDetails,
              { params: { userId: customerId } }
            );
            const uData = (uRes?.data || uRes) as Record<string, unknown>;
            const profile = (uData?.data || uData?.value || uData) as Record<string, unknown>;
            if (profile && typeof profile === "object") {
              const name = String(profile.fullName || profile.full_Name || profile.name || profile.userName || "").trim();
              const phone = String(profile.phoneNumber || profile.phone_Number || profile.phone || "").trim();
              if (name && !isPhoneNumber(name)) {
                customerDetailsCache.set(customerId, { name, phone: phone || undefined });
                setResolvedCustomer({ name, phone: phone || undefined });
              } else if (phone) {
                customerDetailsCache.set(customerId, { name: "مستخدم المنصة", phone });
                setResolvedCustomer({ name: "مستخدم المنصة", phone });
              }
            }
          } catch {
            // Ignore error
          }
        })() : Promise.resolve(),
      ]).finally(() => {
        setLoadingDetails(false);
      });
    }
  }, [isOpen, complaint]);

  if (!isOpen || !complaint) return null;

  const isComplaint = complaint.type === "complaint";

  // Compute final seller display text
  const cleanSellerStore = !isGenericName(resolvedSeller?.storeName) ? resolvedSeller?.storeName : (!isGenericName(complaint.sellerStore) ? complaint.sellerStore : undefined);
  const cleanSellerName = !isGenericName(resolvedSeller?.sellerName) ? resolvedSeller?.sellerName : (!isGenericName(complaint.sellerName) ? complaint.sellerName : undefined);
  let sellerDisplayText = "";
  const unspecifiedText = tr("غير محدد", "Unspecified");
  if (cleanSellerStore && cleanSellerName && cleanSellerStore !== cleanSellerName) {
    sellerDisplayText = `${cleanSellerStore} (${cleanSellerName})`;
  } else {
    sellerDisplayText =
      cleanSellerStore ||
      cleanSellerName ||
      (complaint.sellerId ? `${tr("بائع", "Seller")} #${complaint.sellerId.slice(0, 8)}` : unspecifiedText);
  }

  // Compute final customer display text
  const cleanCustomerName = !isGenericName(resolvedCustomer?.name) ? resolvedCustomer?.name : (!isGenericName(complaint.customerName) ? complaint.customerName : undefined);
  const customerPhone = resolvedCustomer?.phone || complaint.customerPhone;
  const customerDisplayText =
    cleanCustomerName ||
    (customerPhone
      ? `${tr("مستخدم المنصة", "Platform User")} (${customerPhone})`
      : complaint.customerId
      ? `${tr("عميل", "Customer")} #${complaint.customerId.slice(0, 8)}`
      : unspecifiedText);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal Box */}
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-2xl transform overflow-hidden rounded-3xl bg-white p-6 sm:p-8 text-right shadow-2xl transition-all duration-300 max-h-[90vh] overflow-y-auto"
      >
        {/* Close Button Top Left (RTL) */}
        <button
          onClick={onClose}
          className="absolute top-6 left-6 flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#1E1E2D] transition-colors cursor-pointer"
          aria-label={tr("إغلاق", "Close")}
        >
          <X className="h-4 w-4" />
        </button>

        {/* Modal Header */}
        <div className="flex flex-col items-center justify-center text-center mt-2 mb-6">
          <div className="flex items-center gap-3">
            <h2 className="text-xl sm:text-2xl font-bold text-[#1B6B4A]">
              {complaint.subject}
            </h2>
            <StatusBadge status={complaint.status} />
          </div>
          <p className="text-xs text-[#8E8E93] mt-1.5 font-medium">
            {tr("تاريخ الإرسال:", "Submitted Date:")} {complaint.joinedDate}
          </p>
        </div>

        {/* Rating if review */}
        {complaint.rating && (
          <div className="flex items-center justify-center gap-1.5 mb-6 bg-[#ECF7F1] py-2.5 px-4 rounded-2xl w-fit mx-auto border border-[#BBE0CD]">
            <span className="font-bold text-[#1E1E2D] text-sm">
              {tr(`${complaint.rating} من 5`, `${complaint.rating} of 5`)}
            </span>
            <div className="flex text-[#F59E0B]">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`h-4 w-4 ${
                    i < Math.round(complaint.rating || 0)
                      ? "fill-[#F59E0B] text-[#F59E0B]"
                      : "text-gray-300"
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Cards Container */}
        <div className="space-y-4">
          {/* Top Card: Details & Actions */}
          <div className="rounded-2xl border border-[#EDEEF2] bg-white p-5 sm:p-6 shadow-2xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
              {/* Actions Column */}
              <div className="md:col-span-1 flex flex-col gap-2.5 order-2 md:order-1">
                <h4 className="text-xs font-bold text-[#1E1E2D] text-center mb-1">
                  {tr("الإجراءات", "Actions")}
                </h4>

                {isComplaint ? (
                  <>
                    <button
                      type="button"
                      disabled={actionLoading || complaint.status === "resolved"}
                      onClick={() => onResolve && onResolve(complaint.id)}
                      className="flex items-center justify-center gap-2 rounded-xl border border-[#10B981] bg-white px-3 py-2 text-xs font-bold text-[#10B981] hover:bg-[#E8F8F0] transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <Check className="h-4 w-4 text-[#10B981]" strokeWidth={2.2} />
                      <span>{tr("وضع علامة كمحلول", "Mark as Resolved")}</span>
                    </button>

                    <button
                      type="button"
                      disabled={actionLoading || complaint.status === "rejected"}
                      onClick={() => onReject && onReject(complaint.id)}
                      className="flex items-center justify-center gap-2 rounded-xl border border-[#EF4444] bg-white px-3 py-2 text-xs font-bold text-[#EF4444] hover:bg-[#FEF2F2] transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <X className="h-4 w-4 text-[#EF4444]" strokeWidth={2.2} />
                      <span>{tr("رفض الشكوى", "Reject Complaint")}</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => onDeleteReview && onDeleteReview(complaint.id)}
                    className="flex items-center justify-center gap-2 rounded-xl border border-[#EF4444] bg-[#FEF2F2] px-3 py-2 text-xs font-bold text-[#EF4444] hover:bg-[#FEE2E2] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4 text-[#EF4444]" strokeWidth={2} />
                    <span>{tr("حذف التقييم", "Delete Review")}</span>
                  </button>
                )}
              </div>

              {/* Text Details */}
              <div className="md:col-span-2 space-y-2 order-1 md:order-2">
                <h4 className="text-xs font-bold text-[#1E1E2D]">
                  {isComplaint ? tr("تفاصيل الشكوى", "Complaint Details") : tr("نص التقييم والملاحظات", "Review & Notes")}
                </h4>
                <p className="text-xs text-[#4A4E5A] leading-relaxed bg-[#F8F9FA] p-3.5 rounded-xl">
                  {complaint.description || tr("لا توجد تفاصيل إضافية مسجلة.", "No additional details recorded.")}
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Card: Related Information */}
          <div className="rounded-2xl border border-[#EDEEF2] bg-white p-5 sm:p-6 shadow-2xs">
            <h4 className="text-xs font-bold text-[#1E1E2D] mb-3">{tr("المعلومات ذات الصلة", "Related Information")}</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#4A4E5A]">
              <div className="flex items-center gap-2">
                <Store className="h-3.5 w-3.5 text-[#237A55]" />
                <span className="text-[#8E8E93]">{tr("اسم التاجر / المتجر:", "Seller / Store:")}</span>
                <span className="font-semibold text-[#1E1E2D]">
                  {loadingDetails && sellerDisplayText === unspecifiedText ? (
                    <span className="inline-block w-24 h-3.5 bg-gray-200 animate-pulse rounded" />
                  ) : (
                    sellerDisplayText
                  )}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <User className="h-3.5 w-3.5 text-[#237A55]" />
                <span className="text-[#8E8E93]">{tr("اسم العميل:", "Customer Name:")}</span>
                <span className="font-semibold text-[#1E1E2D]">
                  {loadingDetails && customerDisplayText === unspecifiedText ? (
                    <span className="inline-block w-24 h-3.5 bg-gray-200 animate-pulse rounded" />
                  ) : (
                    customerDisplayText
                  )}
                </span>
              </div>
              {customerPhone && (
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-[#237A55]" />
                  <span className="text-[#8E8E93]">{tr("رقم الجوال:", "Phone:")}</span>
                  <span dir="ltr" className="font-medium text-[#1E1E2D]">
                    {customerPhone}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

