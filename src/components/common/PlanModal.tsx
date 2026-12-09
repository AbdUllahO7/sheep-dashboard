"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { FeaturePlanItem, FeaturePlanFormData } from "@/features/settings/types";
import { X, XCircle, AlertCircle } from "lucide-react";
import { useTranslation } from "@/i18n";
import { cn } from "@/core/utils/cn";

export interface PlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: FeaturePlanFormData, id?: string | number) => Promise<void>;
  plan?: FeaturePlanItem | null;
}

export function PlanModal({ isOpen, onClose, onSave, plan }: PlanModalProps) {
  const { isRTL, tr } = useTranslation();
  const [mounted, setMounted] = useState(false);
  const [formData, setFormData] = useState<FeaturePlanFormData>({
    name: "",
    price: 0,
    duration_Value: 30,
    duration_Type: 1,
    type: 1,
    quantity_Limit: 5,
    is_Lifetime: false,
    description: "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (plan) {
      setFormData({
        name: plan.name || "",
        price: plan.price || 0,
        duration_Value: plan.duration_Value ?? (plan.durationInDays || 30),
        duration_Type: plan.duration_Type ?? 1,
        type: plan.type ?? 1,
        quantity_Limit: plan.quantity_Limit ?? (plan.maxAuctions || plan.maxProducts || 5),
        is_Lifetime: Boolean(plan.is_Lifetime),
        description: plan.description || "",
      });
    } else {
      setFormData({
        name: "",
        price: 0,
        duration_Value: 30,
        duration_Type: 1,
        type: 1,
        quantity_Limit: 5,
        is_Lifetime: false,
        description: "",
      });
    }
    setError(null);
  }, [plan, isOpen]);

  if (!isOpen || !mounted) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError(tr("يرجى إدخال اسم الباقة", "Please enter the plan name"));
      return;
    }

    try {
      setSaving(true);
      setError(null);
      await onSave(formData, plan?.id);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tr("حدث خطأ أثناء حفظ الباقة", "An error occurred while saving the plan");
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 transition-opacity" onClick={onClose} />

      {/* Modal Box */}
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-2xl transform rounded-3xl bg-white p-6 sm:p-8 text-right shadow-2xl transition-all duration-300 max-h-[90vh] overflow-y-auto"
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

        {/* Modal Title */}
        <div className="text-center mb-6 pt-1">
          <h2 className="text-xl font-bold text-[#1B6B4A]">
            {plan ? tr("تعديل باقة الميزات", "Edit Feature Plan") : tr("إضافة باقة جديدة", "Add New Plan")}
          </h2>
          <p className="text-xs text-[#8E8E93] mt-1">
            {tr("تخصيص حدود المزادات والمنتجات والبث المباشر", "Configure auction, product, and live stream limits")}
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-600 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#1E1E2D] mb-1.5">{tr("اسم الباقة *", "Plan Name *")}</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder={tr("مثال: باقة المزادات الفضية", "e.g., Silver Auctions Plan")}
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs text-[#1E1E2D] placeholder-[#9CA3AF] outline-none focus:border-[#1B6B4A] transition-colors"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1E1E2D] mb-1.5">{tr("السعر *", "Price *")}</label>
              <input
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                placeholder={tr("مثال: 499", "e.g., 499")}
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs text-[#1E1E2D] placeholder-[#9CA3AF] outline-none focus:border-[#1B6B4A] transition-colors"
                required
                min={0}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#1E1E2D] mb-1.5">{tr("نوع الباقة *", "Plan Type *")}</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: Number(e.target.value) })}
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs text-[#1E1E2D] outline-none focus:border-[#1B6B4A] transition-colors cursor-pointer"
              >
                <option value={1}>{tr("1 - باقة مزاد", "1 - Auction Plan")}</option>
                <option value={2}>{tr("2 - باقة إعلان وتمييز منتج", "2 - Featured Ad Plan")}</option>
                <option value={3}>{tr("3 - باقة بث مباشر", "3 - Live Stream Plan")}</option>
                <option value={4}>{tr("4 - باقة منتجات", "4 - Product Package")}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1E1E2D] mb-1.5">{tr("الحد الأقصى للكمية *", "Quantity Limit *")}</label>
              <input
                type="number"
                value={formData.quantity_Limit}
                onChange={(e) => setFormData({ ...formData, quantity_Limit: Number(e.target.value) })}
                placeholder={tr("مثال: 10", "e.g., 10")}
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs text-[#1E1E2D] placeholder-[#9CA3AF] outline-none focus:border-[#1B6B4A] transition-colors"
                required
                min={0}
              />
            </div>
          </div>

          {!formData.is_Lifetime && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#1E1E2D] mb-1.5">{tr("قيمة المدة *", "Duration Value *")}</label>
                <input
                  type="number"
                  value={formData.duration_Value}
                  onChange={(e) => setFormData({ ...formData, duration_Value: Number(e.target.value) })}
                  placeholder={tr("مثال: 30", "e.g., 30")}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs text-[#1E1E2D] placeholder-[#9CA3AF] outline-none focus:border-[#1B6B4A] transition-colors"
                  required
                  min={1}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1E1E2D] mb-1.5">{tr("نوع المدة *", "Duration Unit *")}</label>
                <select
                  value={formData.duration_Type}
                  onChange={(e) => setFormData({ ...formData, duration_Type: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs text-[#1E1E2D] outline-none focus:border-[#1B6B4A] transition-colors cursor-pointer"
                >
                  <option value={1}>{tr("1 - يوم", "1 - Days")}</option>
                  <option value={2}>{tr("2 - أسبوع", "2 - Weeks")}</option>
                  <option value={3}>{tr("3 - شهر", "3 - Months")}</option>
                  <option value={4}>{tr("4 - سنة", "4 - Years")}</option>
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#1E1E2D] mb-1.5">{tr("وصف الباقة", "Plan Description")}</label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder={tr("نبذة مختصرة عن المستفيدين من هذه الباقة...", "Brief overview of who benefits from this plan...")}
              className="w-full rounded-xl border border-[#E5E7EB] bg-white p-3 text-xs text-[#1E1E2D] placeholder-[#9CA3AF] outline-none focus:border-[#1B6B4A] transition-colors resize-none"
            />
          </div>

          <div className="pt-1">
            <label className="flex items-center gap-2 text-xs font-bold text-[#1E1E2D] cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_Lifetime}
                onChange={(e) => setFormData({ ...formData, is_Lifetime: e.target.checked })}
                className="w-4 h-4 rounded text-[#1B6B4A] focus:ring-[#1B6B4A] accent-[#1B6B4A]"
              />
              <span>{tr("اشتراك دائم مدى الحياة", "Lifetime Subscription")}</span>
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#EDEEF2]">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-[#1B6B4A] bg-white px-8 py-2.5 text-xs font-bold text-[#1B6B4A] hover:bg-[#ECF7F1] transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
            >
              <XCircle className="h-3.5 w-3.5" />
              <span>{tr("إلغاء", "Cancel")}</span>
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#1B6B4A] px-8 py-2.5 text-xs font-bold text-white hover:bg-[#14553A] transition-colors cursor-pointer disabled:opacity-50 shadow-2xs flex items-center gap-2"
            >
              <span>{saving ? tr("جاري الحفظ...", "Saving...") : tr("حفظ الباقة", "Save Plan")}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
