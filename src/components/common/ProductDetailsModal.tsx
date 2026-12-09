"use client";

import React, { useEffect, useState } from "react";
import { cn } from "@/core/utils/cn";
import { useTranslation } from "@/i18n";
import { ProductItem } from "@/features/listings/types";
import { listingsService } from "@/features/listings/services";
import { X, Tag, DollarSign, Calendar, User, Phone, MapPin, Trash2, Package, ChevronLeft, ChevronRight } from "lucide-react";

export interface ProductDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: ProductItem | null;
  onDelete?: (product: ProductItem) => void;
  className?: string;
}

export function ProductDetailsModal({
  isOpen,
  onClose,
  product,
  onDelete,
  className,
}: ProductDetailsModalProps) {
  const { isRTL, tr } = useTranslation();
  const [activeImageIdx, setActiveImageIdx] = useState<number>(0);
  const [detailedProduct, setDetailedProduct] = useState<ProductItem | null>(product);

  useEffect(() => {
    setDetailedProduct(product);
    setActiveImageIdx(0);
    if (!isOpen || !product?.id) return;

    listingsService
      .getProductById(product.id)
      .then((res) => {
        if (res.success && res.data) {
          setDetailedProduct(res.data);
        }
      })
      .catch(() => {});
  }, [isOpen, product]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !product) return null;

  const activeData = detailedProduct || product;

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
          "relative z-10 w-full max-w-2xl transform overflow-hidden rounded-3xl bg-white p-6 sm:p-8 text-right shadow-2xl transition-all duration-300 max-h-[90vh] overflow-y-auto",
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

        {/* 1. Header */}
        <div className="text-center mb-6 pt-1">
          <h2 className="text-xl sm:text-2xl font-bold text-[#1B6B4A]">{activeData.name}</h2>
          <p className="text-xs text-[#8E8E93] mt-1 font-medium">
            {tr("تاريخ الإضافة:", "Date Added:")} {activeData.createdAt}
          </p>
        </div>

        {/* 2. Top Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
          <div className="rounded-2xl bg-[#ECF6ED] p-3.5 text-center border border-[#A7F3D0]">
            <p className="text-xs text-[#8E8E93] font-medium">{tr("السعر", "Price")}</p>
            <p className="text-xl font-bold text-[#10B981] mt-1">
              {activeData.price.toLocaleString()} {tr("ر.س", "SAR")}
            </p>
          </div>
          <div className="rounded-2xl bg-[#ECF7F1] p-3.5 text-center border border-[#BBE0CD]">
            <p className="text-xs text-[#8E8E93] font-medium">{tr("التصنيف", "Category")}</p>
            <p className="text-sm font-bold text-[#237A55] mt-2">
              {activeData.categoryName || tr("مستلزمات", "Supplies")}
            </p>
          </div>
          <div className="rounded-2xl bg-[#EBF3FC] p-3.5 text-center border border-[#CBD5E1]">
            <p className="text-xs text-[#8E8E93] font-medium">{tr("الحالة", "Status")}</p>
            <p className="text-sm font-bold text-[#2563EB] mt-2">
              {activeData.isActive ? tr("معروض للبيع 🟢", "For Sale 🟢") : tr("غير نشط ⚪", "Inactive ⚪")}
            </p>
          </div>
        </div>

        {/* 3. Product Images Gallery */}
        {activeData.images && activeData.images.length > 0 && (
          <div className="mb-6 space-y-3">
            <h4 className="text-xs font-bold text-[#1E1E2D]">
              {tr(`صور المنتج (${activeData.images.length})`, `Product Photos (${activeData.images.length})`)}
            </h4>
            
            {/* Main Preview Image */}
            <div className="relative h-64 sm:h-72 w-full rounded-2xl overflow-hidden border border-[#EDEEF2] bg-[#ECF7F1] flex items-center justify-center">
              <img
                src={activeData.images[activeImageIdx] || activeData.images[0]}
                alt={`${activeData.name} - ${activeImageIdx + 1}`}
                className="h-full w-full object-contain p-2"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  if (target.src.includes("/img/Products/")) {
                    target.src = target.src.replace("/img/Products/", "/Products/");
                  } else {
                    target.src = "https://placehold.co/600x400/F5F1E8/B59E5F?text=Product";
                  }
                }}
              />
              {activeData.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImageIdx((prev) => (prev > 0 ? prev - 1 : activeData.images.length - 1))
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/70 transition-colors cursor-pointer"
                    aria-label={tr("الصورة السابقة", "Previous image")}
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImageIdx((prev) => (prev < activeData.images.length - 1 ? prev + 1 : 0))
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/70 transition-colors cursor-pointer"
                    aria-label={tr("الصورة التالية", "Next image")}
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Navigation */}
            {activeData.images.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {activeData.images.map((imgUrl, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActiveImageIdx(i)}
                    className={cn(
                      "relative h-16 w-16 shrink-0 rounded-xl overflow-hidden border transition-all cursor-pointer bg-[#ECF7F1]",
                      activeImageIdx === i
                        ? "border-[#1B6B4A] ring-2 ring-[#1B6B4A]/30"
                        : "border-[#EDEEF2] opacity-70 hover:opacity-100"
                    )}
                  >
                    <img
                      src={imgUrl}
                      alt={`Thumbnail ${i + 1}`}
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          "https://placehold.co/100x100/F5F1E8/B59E5F?text=Thumb";
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 4. Details Information */}
        <div className="rounded-2xl border border-[#EDEEF2] bg-white p-5 space-y-3 mb-6">
          <h3 className="text-xs font-bold text-[#1E1E2D]">{tr("تفاصيل المنتج", "Product Details")}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="flex items-center gap-2">
              <User className="h-3.5 w-3.5 text-[#237A55]" />
              <span className="text-[#8E8E93]">{tr("اسم البائع / المتجر:", "Seller / Store:")}</span>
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
            {activeData.breedName && (
              <div className="flex items-center gap-2">
                <Tag className="h-3.5 w-3.5 text-[#237A55]" />
                <span className="text-[#8E8E93]">{tr("السلالة:", "Breed:")}</span>
                <span className="font-semibold text-[#1E1E2D]">{activeData.breedName}</span>
              </div>
            )}
            {activeData.age !== undefined && (
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-[#237A55]" />
                <span className="text-[#8E8E93]">{tr("العمر:", "Age:")}</span>
                <span className="font-semibold text-[#1E1E2D]">{activeData.age} {tr("سنة", "yrs")}</span>
              </div>
            )}
            {activeData.weight !== undefined && (
              <div className="flex items-center gap-2">
                <Package className="h-3.5 w-3.5 text-[#237A55]" />
                <span className="text-[#8E8E93]">{tr("الوزن:", "Weight:")}</span>
                <span className="font-semibold text-[#1E1E2D]">{activeData.weight} {tr("كجم", "kg")}</span>
              </div>
            )}
            {activeData.address && (
              <div className="flex items-center gap-2 sm:col-span-2">
                <MapPin className="h-3.5 w-3.5 text-[#237A55]" />
                <span className="text-[#8E8E93]">{tr("العنوان / الموقع:", "Address / Location:")}</span>
                <span className="font-medium text-[#1E1E2D]">{activeData.address}</span>
              </div>
            )}
          </div>

          {activeData.description && (
            <div className="pt-3 border-t border-[#F3F4F8]">
              <span className="text-[#8E8E93] block mb-1">{tr("الوصف:", "Description:")}</span>
              <p className="text-[#1E1E2D] bg-[#F8F9FA] p-3 rounded-xl leading-relaxed text-xs">
                {activeData.description}
              </p>
            </div>
          )}
        </div>

        {/* 5. Actions */}
        <div className="flex items-center justify-between pt-2">
          <span className="text-[11px] text-[#8E8E93]">
            {tr("معرّف المنتج:", "Product ID:")} #{activeData.id}
          </span>
          <button
            type="button"
            onClick={() => onDelete?.(activeData)}
            className="rounded-xl border border-[#EF4444] text-[#EF4444] bg-[#FEF2F2] hover:bg-[#FEE2E2] px-5 py-2.5 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{tr("حذف المنتج", "Delete Product")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
