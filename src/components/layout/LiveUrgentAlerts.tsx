"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, ShieldAlert, Volume2, VolumeX, ChevronDown, CheckCircle2, Clock } from "lucide-react";
import { accountsService } from "@/features/accounts/services";
import { reportsService } from "@/features/reports/services";
import { playNotificationChime } from "@/core/utils/soundAlert";
import { cn } from "@/core/utils/cn";
import { useTranslation } from "@/i18n";

export function LiveUrgentAlerts() {
  const { t, isRTL } = useTranslation();
  const [pendingVerificationsCount, setPendingVerificationsCount] = useState<number>(0);
  const [urgentReportsCount, setUrgentReportsCount] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const lastCountsRef = useRef<{ verifications: number; reports: number }>({ verifications: 0, reports: 0 });

  // Initialize sound preference from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem("sheep_admin_alert_sound");
      if (stored !== null) setSoundEnabled(stored === "true");
    } catch {
      // ignore
    }
  }, []);

  const toggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !soundEnabled;
    setSoundEnabled(next);
    try {
      localStorage.setItem("sheep_admin_alert_sound", String(next));
    } catch {
      // ignore
    }
    if (next) {
      playNotificationChime();
    }
  };

  const fetchUrgentCounts = useCallback(async () => {
    try {
      setLoading(true);
      const [accountsRes, reportsRes] = await Promise.allSettled([
        accountsService.getAccounts({ page: 1, limit: 10, status: "pending" }),
        reportsService.getReports({ page: 1, limit: 10 }),
      ]);

      let newVerifCount = 0;
      let newReportsCount = 0;

      if (accountsRes.status === "fulfilled" && accountsRes.value.success && accountsRes.value.data) {
        newVerifCount = accountsRes.value.data.pagination?.total ?? accountsRes.value.data.items?.length ?? 0;
      }

      if (reportsRes.status === "fulfilled" && reportsRes.value.success && reportsRes.value.data) {
        newReportsCount = reportsRes.value.data.pagination?.total ?? reportsRes.value.data.items?.length ?? 0;
      }

      // If new alerts arrived and sound enabled, trigger audio chime
      if (
        soundEnabled &&
        (newVerifCount > lastCountsRef.current.verifications ||
          newReportsCount > lastCountsRef.current.reports) &&
        (lastCountsRef.current.verifications > 0 || lastCountsRef.current.reports > 0)
      ) {
        playNotificationChime();
      }

      lastCountsRef.current = { verifications: newVerifCount, reports: newReportsCount };
      setPendingVerificationsCount(newVerifCount);
      setUrgentReportsCount(newReportsCount);
    } catch (err) {
      console.debug("Failed to check live urgent alerts:", err);
    } finally {
      setLoading(false);
    }
  }, [soundEnabled]);

  useEffect(() => {
    fetchUrgentCounts();
    // Poll gently every 40 seconds for live updates
    const timer = setInterval(fetchUrgentCounts, 40000);
    return () => clearInterval(timer);
  }, [fetchUrgentCounts]);

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const totalUrgent = pendingVerificationsCount + urgentReportsCount;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Bar */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            "flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer border shadow-2xs",
            totalUrgent > 0
              ? "bg-[#EFF9F4] border-[#C1DFCE] text-[#15573B] hover:bg-[#F5ECE0]"
              : "bg-white border-[#D5E8DD] text-[#647D70] hover:bg-[#F2F9F5]"
          )}
          title={t("alerts.tooltip")}
        >
          {/* Animated dot indicator */}
          <span className="relative flex h-2 w-2">
            {totalUrgent > 0 && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#36996E] opacity-75" />
            )}
            <span
              className={cn(
                "relative inline-flex rounded-full h-2 w-2",
                totalUrgent > 0 ? "bg-[#15573B]" : "bg-emerald-500"
              )}
            />
          </span>

          <span className="hidden md:inline text-[11px] font-bold">
            {totalUrgent > 0 ? t("alerts.urgentCount", { count: totalUrgent }) : t("alerts.systemStable")}
          </span>

          {/* Verification Pill */}
          {pendingVerificationsCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#15573B]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#15573B]">
              <ShieldCheck className="h-3 w-3" />
              <span>{t("alerts.verificationPill", { count: pendingVerificationsCount })}</span>
            </span>
          )}

          {/* Reports Pill */}
          {urgentReportsCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-600">
              <ShieldAlert className="h-3 w-3" />
              <span>{t("alerts.reportPill", { count: urgentReportsCount })}</span>
            </span>
          )}

          <ChevronDown
            className={cn("h-3 w-3 transition-transform text-[#647D70]", isOpen && "rotate-180")}
          />
        </button>

        {/* Audio notification toggle */}
        <button
          type="button"
          onClick={toggleSound}
          className={cn(
            "p-1.5 rounded-lg border text-xs transition-colors cursor-pointer",
            soundEnabled
              ? "border-[#C1DFCE] bg-[#EFF9F4] text-[#15573B] hover:bg-[#CBE7D8]"
              : "border-[#D5E8DD] bg-white text-[#647D70] hover:bg-[#F2F9F5]"
          )}
          title={soundEnabled ? t("alerts.muteSound") : t("alerts.enableSound")}
        >
          {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 opacity-60" />}
        </button>
      </div>

      {/* Flyout / Dropdown Menu */}
      {isOpen && (
        <div
          className={cn(
            "absolute top-11 start-0 z-50 w-76 sm:w-84 rounded-2xl border border-[#D5E8DD] bg-white p-3 shadow-xl animate-fade-in",
            isRTL ? "text-right" : "text-left"
          )}
        >
          <div className="flex items-center justify-between pb-2.5 border-b border-[#D5E8DD] px-1">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-[#132A20]">{t("alerts.monitorTitle")}</span>
              <span className="text-[10px] rounded-full bg-[#EFF9F4] text-[#15573B] px-2 py-0.5 font-bold">
                {t("alerts.live")}
              </span>
            </div>
            <button
              onClick={() => fetchUrgentCounts()}
              disabled={loading}
              className="text-[10px] font-semibold text-[#15573B] hover:underline cursor-pointer disabled:opacity-50"
            >
              {loading ? t("alerts.refreshing") : t("alerts.refreshNow")}
            </button>
          </div>

          <div className="space-y-2 py-2">
            {/* Account Verifications Item */}
            <Link
              to="/accounts"
              onClick={() => setIsOpen(false)}
              className={cn(
                "group flex items-center justify-between p-2.5 rounded-xl border transition-all",
                pendingVerificationsCount > 0
                  ? "border-[#C1DFCE] bg-[#EFF9F4]/60 hover:bg-[#EFF9F4]"
                  : "border-transparent bg-[#F6FBF8] hover:bg-[#EFF7F2]"
              )}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                    pendingVerificationsCount > 0
                      ? "bg-[#15573B] text-white shadow-2xs"
                      : "bg-[#D5E8DD] text-[#647D70]"
                  )}
                >
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#132A20] group-hover:text-[#15573B] transition-colors">
                    {t("alerts.sellerVerifications")}
                  </p>
                  <p className="text-[10px] text-[#647D70]">
                    {pendingVerificationsCount > 0
                      ? t("alerts.pendingVerificationsDesc", { count: pendingVerificationsCount })
                      : t("alerts.allRequestsCompleted")}
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "px-2 py-0.5 rounded-md text-[11px] font-extrabold",
                  pendingVerificationsCount > 0
                    ? "bg-[#15573B] text-white"
                    : "bg-emerald-50 text-emerald-600"
                )}
              >
                {pendingVerificationsCount > 0 ? pendingVerificationsCount : "✓"}
              </span>
            </Link>

            {/* Reports & Tickets Item */}
            <Link
              to="/tickets"
              onClick={() => setIsOpen(false)}
              className={cn(
                "group flex items-center justify-between p-2.5 rounded-xl border transition-all",
                urgentReportsCount > 0
                  ? "border-rose-200 bg-rose-50/50 hover:bg-rose-50"
                  : "border-transparent bg-[#F6FBF8] hover:bg-[#EFF7F2]"
              )}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                    urgentReportsCount > 0
                      ? "bg-rose-600 text-white shadow-2xs"
                      : "bg-[#D5E8DD] text-[#647D70]"
                  )}
                >
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#132A20] group-hover:text-rose-700 transition-colors">
                    {t("alerts.reportsAndViolations")}
                  </p>
                  <p className="text-[10px] text-[#647D70]">
                    {urgentReportsCount > 0
                      ? t("alerts.pendingReportsDesc", { count: urgentReportsCount })
                      : t("alerts.noPendingReports")}
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "px-2 py-0.5 rounded-md text-[11px] font-extrabold",
                  urgentReportsCount > 0
                    ? "bg-rose-600 text-white"
                    : "bg-emerald-50 text-emerald-600"
                )}
              >
                {urgentReportsCount > 0 ? urgentReportsCount : "✓"}
              </span>
            </Link>
          </div>

          <div className="pt-2 border-t border-[#D5E8DD] flex items-center justify-between text-[10px] text-[#647D70]">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-[#15573B]" />
              <span>{t("alerts.autoCheck")}</span>
            </span>
            <span className="flex items-center gap-1 text-emerald-700 font-medium">
              <CheckCircle2 className="w-3 h-3" />
              <span>{t("alerts.continuousMonitoring")}</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
