"use client";

import React from "react";
import { Search, ArrowUpDown } from "lucide-react";
import { cn } from "@/core/utils/cn";
import { useTranslation } from "@/i18n";

export interface FilterTab<T = string> {
  id: T;
  label: string;
  count?: number;
}

export interface TableToolbarProps<T = string> {
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  searchPlaceholder?: string;
  showSearch?: boolean;
  onSortClick?: () => void;
  sortLabel?: string;
  showSort?: boolean;
  tabs?: FilterTab<T>[];
  activeTab?: T;
  onTabChange?: (tabId: T) => void;
  extraActions?: React.ReactNode;
  className?: string;
}

export function TableToolbar<T = string>({
  searchQuery = "",
  onSearchChange,
  searchPlaceholder,
  showSearch = true,
  onSortClick,
  sortLabel,
  showSort = true,
  tabs,
  activeTab,
  onTabChange,
  extraActions,
  className,
}: TableToolbarProps<T>) {
  const { t, isRTL } = useTranslation();
  const resolvedSearchPlaceholder = searchPlaceholder || t("common.searchPlaceholder", "ابحث هنا...");
  const resolvedSortLabel = sortLabel || t("common.filter", "فرز");
  return (
    <div
      className={cn(
        "flex flex-col-reverse lg:flex-row items-stretch lg:items-center justify-between gap-4 mb-6",
        className
      )}
    >
      {/* Right Side: Search & Sort Controls */}
      <div className="flex items-center gap-2.5">
        {showSort && (
          <button
            type="button"
            onClick={onSortClick}
            title={t("common.sortResults")}
            className="flex items-center gap-1.5 rounded-xl border border-[#C1DFCE] bg-[#E6F4EC] px-3.5 py-2 text-xs font-bold text-[#15573B] hover:bg-[#CBE7D8] transition-colors cursor-pointer shadow-2xs"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>{resolvedSortLabel}</span>
          </button>
        )}

        {showSearch && (
          <div className="relative w-full sm:w-64">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder={resolvedSearchPlaceholder}
              className="w-full rounded-xl border border-[#D5E8DD] bg-white py-2 pr-3.5 pl-9 text-xs text-[#132A20] placeholder-[#647D70] outline-none focus:border-[#15573B] focus:ring-2 focus:ring-[#15573B]/15 transition-all shadow-2xs"
            />
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#647D70]" />
          </div>
        )}

        {extraActions}
      </div>

      {/* Left Side: Filter Tabs */}
      {tabs && tabs.length > 0 && (
        <div className="flex items-center flex-wrap gap-2">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                type="button"
                key={String(tab.id)}
                onClick={() => onTabChange?.(tab.id)}
                className={cn(
                  "px-4 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer whitespace-nowrap shadow-2xs",
                  isActive
                    ? "bg-[#15573B] text-white border-[#15573B] shadow-xs"
                    : "border-[#D5E8DD] bg-white text-[#3B5246] hover:bg-[#EFF9F4] hover:text-[#15573B]"
                )}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={cn(
                      "mr-1.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold",
                      isActive ? "bg-white/20 text-white" : "bg-[#EFF9F4] text-[#15573B]"
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
