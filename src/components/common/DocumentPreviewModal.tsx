"use client";

import React, { useEffect, useState } from "react";
import { X, FileText, Download, Loader2, ExternalLink } from "lucide-react";
import { cn } from "@/core/utils/cn";
import { useTranslation } from "@/i18n";
import { accountsService } from "@/features/accounts/services";

export interface DocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  imageUrl?: string;
  fileId?: string;
  userName?: string;
  className?: string;
}

export function DocumentPreviewModal({
  isOpen,
  onClose,
  title,
  imageUrl,
  fileId,
  userName,
  className,
}: DocumentPreviewModalProps) {
  const { isRTL, tr } = useTranslation();
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isPdf, setIsPdf] = useState<boolean>(false);
  const [fileExt, setFileExt] = useState<string>("jpg");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    async function loadFile() {
      if (!isOpen) return;

      const target = fileId || imageUrl;
      if (!target) {
        setBlobUrl(null);
        setError(null);
        return;
      }

      const rawExt = target.split("?")[0].split(".").pop()?.toLowerCase();
      if (rawExt && rawExt.length <= 5) {
        setFileExt(rawExt);
      }

      // Check if it's already a blob/data URL or local static placeholder image
      if (target.startsWith("blob:") || target.startsWith("data:") || target.startsWith("/images/")) {
        setBlobUrl(target);
        setError(null);
        setIsPdf(target.includes("application/pdf"));
        return;
      }

      // Extract relative path for GET /api/Users/GetVerificationFile?path=...
      let pathToFetch = fileId || target;
      if (!fileId && (target.startsWith("http://") || target.startsWith("https://"))) {
        try {
          pathToFetch = new URL(target).pathname.replace(/^\/+/, "");
        } catch {
          pathToFetch = target;
        }
      } else {
        pathToFetch = pathToFetch.replace(/^\/+/, "");
      }

      setLoading(true);
      setError(null);
      try {
        const blob = await accountsService.getVerificationFileBlob(pathToFetch);
        if (!active) return;

        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
        const pdf = blob.type === "application/pdf" || target.toLowerCase().endsWith(".pdf");
        setIsPdf(pdf);
        if (pdf) setFileExt("pdf");
        else if (blob.type.includes("webp")) setFileExt("webp");
        else if (blob.type.includes("png")) setFileExt("png");
        else if (blob.type.includes("jpeg") || blob.type.includes("jpg")) setFileExt("jpg");
      } catch (err) {
        console.error("Failed to fetch verification file:", err);
        if (!active) return;
        setBlobUrl(null);
        setError(
          tr(
            "تعذر تحميل المستند من السيرفر، تأكد من صلاحية الجلسة أو مسار الملف",
            "Failed to load document from server. Please check session permissions or file path."
          )
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadFile();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [isOpen, imageUrl, fileId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Modal Box */}
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "relative z-10 w-full max-w-2xl transform overflow-hidden rounded-3xl bg-white p-6 sm:p-8 text-center shadow-2xl transition-all duration-300",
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

        {/* Title */}
        <h3 className="text-lg font-bold text-[#1E1E2D] mb-1">
          {title}
        </h3>
        {userName && (
          <p className="text-xs text-[#8E8E93] mb-3">
            {tr("المستخدم:", "User:")} <span className="font-semibold text-[#1E1E2D]">{userName}</span>
          </p>
        )}

        {/* Image / Document Container */}
        <div className="relative mx-auto mt-2 h-80 w-full overflow-hidden rounded-2xl border border-[#EDEEF2] bg-[#ECF7F1] flex items-center justify-center">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2 text-[#237A55]">
              <Loader2 className="w-8 h-8 animate-spin" />
              <span className="text-xs font-semibold">{tr("جاري تحميل المستند بأمان...", "Loading document securely...")}</span>
            </div>
          ) : error ? (
            <div className="p-4 text-center">
              <FileText className="w-10 h-10 text-red-400 mx-auto mb-2" />
              <p className="text-xs text-red-600 font-bold">{error}</p>
            </div>
          ) : blobUrl ? (
            isPdf ? (
              <iframe
                src={blobUrl}
                title={title}
                className="w-full h-full rounded-2xl border-0"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={blobUrl}
                alt={title}
                className="max-h-full max-w-full object-contain p-2"
              />
            )
          ) : (
            <div className="flex flex-col items-center justify-center text-center p-6 space-y-3">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white border border-[#BBE0CD] text-[#237A55] shadow-2xs">
                <FileText className="h-8 w-8" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#1E1E2D]">{title}</p>
                <p className="text-[11px] text-[#8E8E93] mt-1">
                  {tr("وثيقة الهوية الرسمية المسجلة في النظام (PDF / صورة)", "Official ID document registered in the system (PDF / Image)")}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="mt-5 flex items-center justify-center gap-3">
          {blobUrl && (
            <a
              href={blobUrl}
              download={`${userName ? `${userName}-` : ""}${title}.${fileExt}`}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] px-5 py-2 text-xs font-bold text-[#1E1E2D] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#237A55]" />
              <span>{tr("تحميل المستند", "Download Document")}</span>
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl bg-[#1B6B4A] px-8 py-2 text-xs font-bold text-white hover:bg-[#14553A] transition-colors cursor-pointer shadow-2xs"
          >
            {tr("إغلاق المعاينة", "Close Preview")}
          </button>
        </div>
      </div>
    </div>
  );
}
