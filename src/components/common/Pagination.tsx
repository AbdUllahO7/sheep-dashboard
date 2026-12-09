import React from "react";
import { cn } from "@/core/utils/cn";
import { useTranslation } from "@/i18n";

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems?: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  className,
}: PaginationProps) {
  const { t } = useTranslation();

  const safeTotalPages = Math.max(1, Math.ceil(totalPages || 1));
  const safeCurrentPage = Math.min(Math.max(1, currentPage || 1), safeTotalPages);

  // Generate pagination items with ellipses if many pages
  const getPageNumbers = (): (number | string)[] => {
    if (safeTotalPages <= 7) {
      return Array.from({ length: safeTotalPages }, (_, i) => i + 1);
    }

    const items: (number | string)[] = [1];

    if (safeCurrentPage > 3) {
      items.push("...");
    }

    const start = Math.max(2, safeCurrentPage - 1);
    const end = Math.min(safeTotalPages - 1, safeCurrentPage + 1);

    for (let i = start; i <= end; i++) {
      items.push(i);
    }

    if (safeCurrentPage < safeTotalPages - 2) {
      items.push("...");
    }

    items.push(safeTotalPages);
    return items;
  };

  const handlePageClick = (page: number) => {
    if (page >= 1 && page <= safeTotalPages && page !== safeCurrentPage) {
      onPageChange(page);
    }
  };

  return (
    <div
      className={cn(
        "flex flex-col sm:flex-row items-center justify-between gap-4 pt-5 text-xs font-medium text-[#8E8E93]",
        className
      )}
    >
      {/* 1. Page Count Info */}
      <div className="text-xs text-[#8E8E93]">
        <span>
          {t("common.pageOf", { current: safeCurrentPage, total: safeTotalPages })}
        </span>
      </div>

      {/* 2. Controls & Page Circular Pills */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Previous Button (Pill) */}
        <button
          type="button"
          onClick={() => handlePageClick(safeCurrentPage - 1)}
          disabled={safeCurrentPage <= 1}
          className="rounded-full border border-[#E2E4EB] bg-white px-4 sm:px-5 py-2 text-xs font-medium text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#1E1E2D] disabled:cursor-not-allowed disabled:opacity-40 transition-all cursor-pointer shadow-xs active:scale-95"
        >
          {t("common.previous")}
        </button>

        {/* Page numbers (Perfect Circles) */}
        {getPageNumbers().map((item, idx) => {
          if (item === "...") {
            return (
              <span
                key={`ellipsis-${idx}`}
                className="h-9 w-6 flex items-center justify-center text-xs text-[#8E8E93] select-none"
              >
                ...
              </span>
            );
          }

          const pageNum = Number(item);
          const isActive = pageNum === safeCurrentPage;

          return (
            <button
              type="button"
              key={`page-${pageNum}`}
              onClick={() => handlePageClick(pageNum)}
              className={cn(
                "h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold transition-all cursor-pointer active:scale-95",
                isActive
                  ? "bg-[#1B6B4A] text-white shadow-xs"
                  : "border border-[#E2E4EB] bg-white text-[#4A4E5A] hover:bg-[#F9FAFB] hover:text-[#1E1E2D]"
              )}
            >
              {pageNum}
            </button>
          );
        })}

        {/* Next Button (Pill) */}
        <button
          type="button"
          onClick={() => handlePageClick(safeCurrentPage + 1)}
          disabled={safeCurrentPage >= safeTotalPages}
          className="rounded-full border border-[#E2E4EB] bg-white px-4 sm:px-5 py-2 text-xs font-medium text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#1E1E2D] disabled:cursor-not-allowed disabled:opacity-40 transition-all cursor-pointer shadow-xs active:scale-95"
        >
          {t("common.next")}
        </button>
      </div>
    </div>
  );
}

