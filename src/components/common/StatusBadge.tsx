import React from "react";
import { cn } from "@/core/utils/cn";
import { SellerStatus } from "@/features/listings/types";
import { useTranslation, TranslationKey } from "@/i18n";

export interface StatusBadgeProps {
  status: SellerStatus | string;
  customLabel?: string;
  className?: string;
}

const statusConfig: Record<
  string,
  { labelKey: TranslationKey; bg: string; text: string; border: string }
> = {
  active: {
    labelKey: "common.active",
    bg: "bg-[#E8F8F0]",
    text: "text-[#10B981]",
    border: "border-[#A7F3D0]",
  },
  resolved: {
    labelKey: "common.resolved",
    bg: "bg-[#E8F8F0]",
    text: "text-[#10B981]",
    border: "border-[#A7F3D0]",
  },
  approved: {
    labelKey: "common.approved",
    bg: "bg-[#E8F8F0]",
    text: "text-[#10B981]",
    border: "border-[#A7F3D0]",
  },
  blocked: {
    labelKey: "common.blocked",
    bg: "bg-[#FEF2F2]",
    text: "text-[#EF4444]",
    border: "border-[#FECACA]",
  },
  rejected: {
    labelKey: "common.rejected",
    bg: "bg-[#FEF2F2]",
    text: "text-[#EF4444]",
    border: "border-[#FECACA]",
  },
  stopped: {
    labelKey: "common.stopped",
    bg: "bg-[#FEF2F2]",
    text: "text-[#EF4444]",
    border: "border-[#FECACA]",
  },
  pending: {
    labelKey: "common.pending",
    bg: "bg-[#F0F5FA]",
    text: "text-[#64748B]",
    border: "border-[#CBD5E1]",
  },
  reviewing: {
    labelKey: "common.reviewing",
    bg: "bg-[#F0F5FA]",
    text: "text-[#64748B]",
    border: "border-[#CBD5E1]",
  },
  waiting: {
    labelKey: "common.waiting",
    bg: "bg-[#FFFBEB]",
    text: "text-[#F59E0B]",
    border: "border-[#FDE68A]",
  },
  inactive: {
    labelKey: "common.inactive",
    bg: "bg-[#F3F4F6]",
    text: "text-[#6B7280]",
    border: "border-[#E5E7EB]",
  },
  completed: {
    labelKey: "common.completed",
    bg: "bg-[#F0F5FA]",
    text: "text-[#64748B]",
    border: "border-[#CBD5E1]",
  },
};

export function StatusBadge({ status, customLabel, className }: StatusBadgeProps) {
  const { t } = useTranslation();
  const normalizedStatus = String(status || "inactive").toLowerCase();
  const config = statusConfig[normalizedStatus] || statusConfig.inactive;
  const displayLabel = customLabel || t(config.labelKey);

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full border px-4 py-1 text-xs font-semibold tracking-wide transition-colors",
        config.bg,
        config.text,
        config.border,
        className
      )}
    >
      {displayLabel}
    </span>
  );
}
