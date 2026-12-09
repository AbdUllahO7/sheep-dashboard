"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Gift, AlertCircle, CheckCircle2, User, Phone, Sparkles } from "lucide-react";
import { cn } from "@/core/utils/cn";
import { useTranslation } from "@/i18n";
import { usersService } from "@/features/users/services";

export interface GiftPointsUserTarget {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  role?: string;
}

export interface GiftPointsModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: GiftPointsUserTarget | null;
  onSuccess?: () => void;
  className?: string;
}

const PRESET_AMOUNTS = [10, 50, 100, 250, 500, 1000];

export function GiftPointsModal({
  isOpen,
  onClose,
  user,
  onSuccess,
  className,
}: GiftPointsModalProps) {
  const { isRTL, tr } = useTranslation();
  const presetReasons = [
    tr("شحن رصيد إداري", "Admin balance top-up"),
    tr("مكافأة نشاط", "Activity reward"),
    tr("تعويض رصيد", "Balance compensation"),
    tr("بونص ترويجي", "Promotional bonus"),
  ];
  const [mounted, setMounted] = useState(false);
  const [amount, setAmount] = useState<number | string>("");
  const [reason, setReason] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setAmount("");
      setReason("");
      setError(null);
      setSuccess(null);
      setLoading(false);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, loading]);

  if (!isOpen || !user || !mounted) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);

    if (!numAmount || numAmount <= 0) {
      setError(tr("يرجى إدخال مبلغ صحيح أكبر من الصفر", "Please enter a valid amount greater than zero"));
      return;
    }

    if (!reason.trim()) {
      setError(tr("يرجى كتابة سبب الإهداء / الشحن", "Please enter a reason for gifting/top-up"));
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const res = await usersService.giftPoints({
        userId: user.id,
        amount: numAmount,
        reason: reason.trim(),
      });

      if (res.success !== false) {
        setSuccess(
          tr(
            `تم شحن رصيد (${numAmount}) بنجاح لحساب ${user.name}`,
            `Successfully credited (${numAmount}) points to ${user.name}`
          )
        );
        setTimeout(() => {
          onSuccess?.();
          onClose();
        }, 1200);
      } else {
        setError(res.message || tr("فشل إرسال النقاط، يرجى المحاولة لاحقاً", "Failed to send points, please try again later"));
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : tr("حدث خطأ غير متوقع أثناء إهداء النقاط", "An unexpected error occurred while gifting points");
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 transition-opacity animate-in fade-in duration-200"
        onClick={() => !loading && onClose()}
      />

      {/* Modal Box */}
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "relative z-10 w-full max-w-lg transform overflow-hidden rounded-3xl bg-white p-6 sm:p-8 text-right shadow-2xl transition-all duration-300 max-h-[90vh] overflow-y-auto",
          className
        )}
      >
        {/* Top Close Button */}
        <button
          onClick={onClose}
          disabled={loading}
          aria-label={tr("إغلاق", "Close")}
          className={cn(
            "absolute top-6 flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#1E1E2D] transition-colors cursor-pointer disabled:opacity-50",
            isRTL ? "left-6" : "right-6"
          )}
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header with Icon */}
        <div className="text-center mb-6 pt-1">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECF7F1] text-[#237A55] border border-[#BBE0CD] mb-3 shadow-2xs">
            <Gift className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-[#1E1E2D]">
            {tr("إهداء نقاط / شحن رصيد", "Gift Points / Top-up Balance")}
          </h2>
          <p className="text-xs text-[#8E8E93] mt-1">
            {tr("إيداع نقاط أو رصيد مباشر في محفظة المستخدم", "Credit points or balance directly to the user's wallet")}
          </p>
        </div>

        {/* User Card */}
        <div className="rounded-2xl bg-[#F8F9FA] border border-[#EDEEF2] p-4 mb-5 text-xs">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-[#237A55]" />
              <span className="font-bold text-[#1E1E2D]">{user.name}</span>
            </div>
            {user.role && (
              <span className="rounded-full bg-[#ECF7F1] px-2.5 py-0.5 text-[11px] font-semibold text-[#237A55] border border-[#BBE0CD]">
                {user.role}
              </span>
            )}
          </div>
          {user.phone && (
            <div className="flex items-center gap-2 text-[#6B7280]">
              <Phone className="h-3.5 w-3.5 text-[#8E8E93]" />
              <span dir="ltr">{user.phone}</span>
            </div>
          )}
        </div>

        {/* Success Alert */}
        {success && (
          <div className="mb-4 flex items-center gap-2 rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-800 animate-in fade-in">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="font-medium">{success}</span>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-800 animate-in fade-in">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Amount Field */}
          <div>
            <label className="block text-xs font-bold text-[#1E1E2D] mb-1.5">
              {tr("المبلغ / عدد النقاط", "Amount / Points")} <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type="number"
                min="1"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={tr("أدخل المبلغ المطلوب شحنه", "Enter amount to credit")}
                disabled={loading}
                className="w-full rounded-xl border border-[#EDEEF2] bg-white px-4 py-2.5 text-xs text-[#1E1E2D] placeholder-[#8E8E93] focus:border-[#237A55] focus:outline-none focus:ring-1 focus:ring-[#237A55]"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#237A55]">
                {tr("نقاط", "pts")}
              </span>
            </div>

            {/* Quick Amount Buttons */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {PRESET_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmount(val)}
                  disabled={loading}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer border",
                    Number(amount) === val
                      ? "bg-[#ECF7F1] text-[#237A55] border-[#237A55]"
                      : "bg-[#F8F9FA] text-[#6B7280] border-[#EDEEF2] hover:bg-gray-100"
                  )}
                >
                  +{val}
                </button>
              ))}
            </div>
          </div>

          {/* Reason Field */}
          <div>
            <label className="block text-xs font-bold text-[#1E1E2D] mb-1.5">
              {tr("سبب الإهداء / الشحن", "Reason for Gift / Top-up")} <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={tr("مثال: شحن رصيد إداري، مكافأة تميز، تعويض...", "e.g., Admin top-up, reward, compensation...")}
              disabled={loading}
              className="w-full rounded-xl border border-[#EDEEF2] bg-white px-4 py-2.5 text-xs text-[#1E1E2D] placeholder-[#8E8E93] focus:border-[#237A55] focus:outline-none focus:ring-1 focus:ring-[#237A55]"
            />

            {/* Quick Reason Chips */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {presetReasons.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  disabled={loading}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer border",
                    reason === r
                      ? "bg-[#ECF7F1] text-[#237A55] border-[#237A55]"
                      : "bg-[#F8F9FA] text-[#6B7280] border-[#EDEEF2] hover:bg-gray-100"
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="w-1/3 rounded-xl border border-[#EDEEF2] bg-white py-2.5 px-4 text-xs font-bold text-[#6B7280] hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              {tr("إلغاء", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={loading || !amount || !reason.trim()}
              className="w-2/3 flex items-center justify-center gap-2 rounded-xl border border-[#1B6B4A] bg-[#ECF7F1] py-2.5 px-4 text-xs font-bold text-[#237A55] hover:bg-[#D3ECDE] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-2xs"
            >
              {loading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#237A55] border-t-transparent" />
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>{tr("تأكيد الإهداء والشحن", "Confirm Gift & Top-up")}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
