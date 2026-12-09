import { apiClient } from "@/core/services/apiClient";
import { apiConfig } from "@/config/api.config";
import { ApiResponse } from "@/types/api";
import {
  ComplaintReviewItem,
  ReviewsStats,
  ReviewStatCardItem,
  ReviewFilterTabItem,
  ReviewFilterParams,
  ReviewsPaginationResponse,
  ComplaintStatus,
} from "./types";

const isPhoneNumber = (val?: unknown): boolean => {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  return trimmed.startsWith("+") || /^[0-9\s\-+()]{7,}$/.test(trimmed);
};

export const customerDetailsCache = new Map<string, { name: string; phone?: string }>();
export const sellerDetailsCache = new Map<string, { storeName: string; sellerName?: string; phone?: string }>();

async function enrichMissingUserDetails(items: Record<string, unknown>[]) {
  const missingUserIds = Array.from(
    new Set(
      items
        .map((item) => String(item?.user_Id || item?.userId || item?.customerId || item?.customer_Id || (item?.user as any)?.id || ""))
        .filter((uid) => uid && !customerDetailsCache.has(uid))
    )
  );

  const missingSellerIds = Array.from(
    new Set(
      items
        .map((item) => String(item?.seller_Id || item?.sellerId || item?.seller_id || item?.store_Id || item?.storeId || (item?.seller as any)?.id || ""))
        .filter((sid) => sid && !sellerDetailsCache.has(sid))
    )
  );

  await Promise.allSettled([
    ...missingUserIds.map(async (uid) => {
      try {
        const uRes = await apiClient.get<Record<string, unknown>>(
          apiConfig.endpoints.users.customerDetails,
          { params: { userId: uid } }
        );
        const uData = (uRes?.data || uRes) as Record<string, unknown>;
        const profile = (uData?.data || uData?.value || uData) as Record<string, unknown>;
        if (profile && typeof profile === "object") {
          const name = String(profile.fullName || profile.full_Name || profile.name || profile.userName || profile.user_Name || "").trim();
          const phone = String(profile.phoneNumber || profile.phone_Number || profile.phone || "").trim();
          if (name && !isPhoneNumber(name)) {
            customerDetailsCache.set(uid, { name, phone: phone || undefined });
          } else if (phone) {
            customerDetailsCache.set(uid, { name: "مستخدم المنصة", phone });
          }
        }
      } catch {
        // Ignore background fetch error
      }
    }),
    ...missingSellerIds.map(async (sid) => {
      try {
        // Try business profile details first
        const bRes = await apiClient.get<Record<string, unknown>>(
          apiConfig.endpoints.users.businessDetails,
          { params: { userId: sid } }
        );
        const bData = (bRes?.data || bRes) as Record<string, unknown>;
        const bProfile = (bData?.data || bData?.value || bData) as Record<string, unknown>;
        if (bProfile && typeof bProfile === "object" && (bProfile.storeName || bProfile.store_Name || bProfile.fullName || bProfile.full_Name || bProfile.name)) {
          const storeName = String(bProfile.storeName || bProfile.store_Name || "").trim();
          const sellerName = String(bProfile.fullName || bProfile.full_Name || bProfile.name || "").trim();
          const phone = String(bProfile.phoneNumber || bProfile.phone_Number || bProfile.phone || bProfile.whatsapp_Number || "").trim();
          sellerDetailsCache.set(sid, {
            storeName: storeName || sellerName || "متجر مسجل",
            sellerName: sellerName || storeName,
            phone: phone || undefined,
          });
          return;
        }

        // Fallback to customer details if not a store profile
        const uRes = await apiClient.get<Record<string, unknown>>(
          apiConfig.endpoints.users.customerDetails,
          { params: { userId: sid } }
        );
        const uData = (uRes?.data || uRes) as Record<string, unknown>;
        const profile = (uData?.data || uData?.value || uData) as Record<string, unknown>;
        if (profile && typeof profile === "object") {
          const name = String(profile.fullName || profile.full_Name || profile.name || profile.userName || profile.user_Name || "").trim();
          const phone = String(profile.phoneNumber || profile.phone_Number || profile.phone || "").trim();
          if (name && !isPhoneNumber(name)) {
            sellerDetailsCache.set(sid, { storeName: name, sellerName: name, phone: phone || undefined });
          }
        }
      } catch {
        // Ignore background fetch error
      }
    }),
  ]);
}

export const reviewFilterTabs: ReviewFilterTabItem[] = [
  { id: "all", label: "الكل" },
  { id: "complaint", label: "شكاوى" },
  { id: "review", label: "تقييمات" },
];

export const reviewStatCardsConfig: ReviewStatCardItem[] = [
  {
    id: "total",
    label: "إجمالي الشكاوى",
    countKey: "totalComplaints",
    iconName: "HelpCircle",
  },
  {
    id: "resolved",
    label: "تم الحل",
    countKey: "resolvedComplaints",
    iconName: "CheckCircle2",
  },
  {
    id: "pending",
    label: "قيد المراجعة",
    countKey: "pendingComplaints",
    iconName: "Clock",
  },
  {
    id: "waiting",
    label: "قيد الانتظار",
    countKey: "waitingComplaints",
    iconName: "AlertCircle",
  },
];

class ReviewsService {
  /**
   * Get KPI Stats
   */
  async getReviewsStats(): Promise<ApiResponse<ReviewsStats>> {
    try {
      const compRes = await apiClient.get<unknown>(apiConfig.endpoints.complaints.list);
      let list: Record<string, unknown>[] = [];
      if (compRes && compRes.data) {
        if (Array.isArray(compRes.data)) list = compRes.data as Record<string, unknown>[];
        else if (typeof compRes.data === "object") {
          const obj = compRes.data as Record<string, unknown>;
          if (Array.isArray(obj.items)) list = obj.items as Record<string, unknown>[];
          else if (Array.isArray(obj.data)) list = obj.data as Record<string, unknown>[];
        }
      }

      let total = list.length;
      let resolved = 0;
      let pending = 0;
      let waiting = 0;

      list.forEach((item) => {
        const s = item.status;
        if (s === 3 || s === "resolved") resolved++;
        else if (s === 1 || s === "pending") pending++;
        else if (s === 2 || s === "in_progress" || s === "waiting") waiting++;
        else pending++;
      });

      return {
        success: true,
        data: {
          totalComplaints: total,
          resolvedComplaints: resolved,
          pendingComplaints: pending,
          waitingComplaints: waiting,
        },
        message: "Complaints stats loaded",
      };
    } catch {
      return {
        success: true,
        data: {
          totalComplaints: 0,
          resolvedComplaints: 0,
          pendingComplaints: 0,
          waitingComplaints: 0,
        },
        message: "Stats initialized",
      };
    }
  }

  async getStatCardsConfig(): Promise<ApiResponse<ReviewStatCardItem[]>> {
    return {
      success: true,
      data: reviewStatCardsConfig,
    };
  }

  async getFilterTabs(): Promise<ApiResponse<ReviewFilterTabItem[]>> {
    return {
      success: true,
      data: reviewFilterTabs,
    };
  }

  /**
   * Get Reviews & Complaints Table from API
   * Endpoints: GET /api/Complaints/GetAll & GET /api/Reviews/GetAllReviews
   */
  async getReviewsTable(
    params: ReviewFilterParams = {}
  ): Promise<ApiResponse<ReviewsPaginationResponse>> {
    const page = params.page || 1;
    const limit = params.limit || 10;
    const shouldFetchComplaints = !params.tab || params.tab === "all" || params.tab === "complaint";
    const shouldFetchReviews = !params.tab || params.tab === "all" || params.tab === "review";

    let combinedItems: ComplaintReviewItem[] = [];

    try {
      const promises: Promise<unknown>[] = [];

      if (shouldFetchComplaints) {
        promises.push(
          apiClient.get<unknown>(apiConfig.endpoints.complaints.list).catch(() => ({ data: [] }))
        );
      }

      if (shouldFetchReviews) {
        promises.push(
          apiClient
            .get<unknown>(apiConfig.endpoints.reviews.list, {
              params: {
                PageNumber: 1,
                PageSize: 50,
                Search: params.search || undefined,
              },
            })
            .catch(() => ({ data: [] }))
        );
      }

      const results = await Promise.all(promises);

      // Parse raw lists
      let compList: Record<string, unknown>[] = [];
      if (shouldFetchComplaints && results[0]) {
        const compRes = results[0] as { data?: unknown };
        if (compRes && compRes.data) {
          if (Array.isArray(compRes.data)) compList = compRes.data as Record<string, unknown>[];
          else if (typeof compRes.data === "object") {
            const obj = compRes.data as Record<string, unknown>;
            if (Array.isArray(obj.items)) compList = obj.items as Record<string, unknown>[];
            else if (Array.isArray(obj.data)) compList = obj.data as Record<string, unknown>[];
          }
        }
      }

      const revIdx = shouldFetchComplaints ? 1 : 0;
      let revList: Record<string, unknown>[] = [];
      if (shouldFetchReviews && results[revIdx]) {
        const revRes = results[revIdx] as { data?: unknown };
        if (revRes && revRes.data) {
          if (Array.isArray(revRes.data)) revList = revRes.data as Record<string, unknown>[];
          else if (typeof revRes.data === "object") {
            const obj = revRes.data as Record<string, unknown>;
            if (Array.isArray(obj.items)) revList = obj.items as Record<string, unknown>[];
            else if (Array.isArray(obj.data)) revList = obj.data as Record<string, unknown>[];
          }
        }
      }

      // Enrich user and seller names from API in parallel
      await enrichMissingUserDetails([...compList, ...revList]);

      // Map complaints
      if (compList.length > 0) {
        const mappedComplaints: ComplaintReviewItem[] = compList.map((c, i) => {
          const id = String(c.id ?? c.complaintId ?? `COMP-${i + 1}`);
          const subject = String(c.title ?? c.subject ?? "شكوى بخصوص المزاد");
          const description = String(c.description ?? c.content ?? "");
          const rawStatus = c.status;
          let status: ComplaintStatus = "pending";
          let statusLabel = "قيد المراجعة";
          if (rawStatus === 3 || rawStatus === "resolved") {
            status = "resolved";
            statusLabel = "تم الحل";
          } else if (rawStatus === 2 || rawStatus === "in_progress") {
            status = "waiting";
            statusLabel = "قيد المعالجة";
          } else if (rawStatus === 4 || rawStatus === "rejected") {
            status = "rejected";
            statusLabel = "مرفوضة";
          }

          // Seller extraction
          const sellerId = c.seller_Id ? String(c.seller_Id) : (c.sellerId ? String(c.sellerId) : (c.seller_id ? String(c.seller_id) : undefined));
          const cachedSeller = sellerId ? sellerDetailsCache.get(sellerId) : undefined;

          let rawSellerStore = String(
            c.sellerStore ??
            c.seller_Store ??
            c.storeName ??
            c.store_Name ??
            (typeof c.seller === "object" && c.seller ? (c.seller as any).storeName ?? (c.seller as any).store_Name : "") ??
            ""
          ).trim();

          let rawSellerName = String(
            c.sellerName ??
            c.seller_Name ??
            c.sellerFullName ??
            c.seller_FullName ??
            (typeof c.seller === "object" && c.seller ? (c.seller as any).fullName ?? (c.seller as any).name ?? (c.seller as any).userName : "") ??
            ""
          ).trim();

          if (rawSellerName === "بائع") rawSellerName = "";
          if (rawSellerStore === "بائع") rawSellerStore = "";

          const sellerStore = rawSellerStore || cachedSeller?.storeName || undefined;
          const sellerName = rawSellerName || cachedSeller?.sellerName || cachedSeller?.storeName || sellerStore || (sellerId ? `بائع #${sellerId.slice(0, 6)}` : "—");

          // Customer extraction
          const customerId = c.user_Id ? String(c.user_Id) : (c.userId ? String(c.userId) : (c.customerId ? String(c.customerId) : (c.customer_Id ? String(c.customer_Id) : undefined)));
          const cachedCustomer = customerId ? customerDetailsCache.get(customerId) : undefined;

          let rawCustomerName = String(
            c.customerName ??
            c.customer_Name ??
            c.fullName ??
            c.full_Name ??
            c.userName ??
            c.user_Name ??
            c.name ??
            (typeof c.user === "object" && c.user ? (c.user as any).fullName ?? (c.user as any).name ?? (c.user as any).userName : "") ??
            ""
          ).trim();

          let customerPhone = String(
            c.phoneNumber ??
            c.phone_Number ??
            c.phone ??
            (typeof c.user === "object" && c.user ? (c.user as any).phoneNumber ?? (c.user as any).phone : "") ??
            cachedCustomer?.phone ??
            ""
          ).trim();

          if (rawCustomerName === "عميل") rawCustomerName = "";
          if (isPhoneNumber(rawCustomerName)) {
            if (!customerPhone) customerPhone = rawCustomerName;
            rawCustomerName = "";
          }

          const customerName = rawCustomerName || cachedCustomer?.name || (customerPhone ? "مستخدم المنصة" : (customerId ? `عميل #${customerId.slice(0, 6)}` : "—"));

          const joinedDate = c.createdAt ? String(c.createdAt).split("T")[0] : new Date().toISOString().split("T")[0];

          return {
            id,
            type: "complaint",
            typeLabel: "شكوى",
            subject,
            sellerId,
            sellerName,
            sellerStore,
            customerId,
            customerName,
            customerPhone: customerPhone || undefined,
            status,
            statusLabel,
            rating: null,
            joinedDate,
            description,
          };
        });

        combinedItems.push(...mappedComplaints);
      }

      // Map reviews
      if (revList.length > 0) {
        const mappedReviews: ComplaintReviewItem[] = revList.map((r, i) => {
          const id = String(r.id ?? r.reviewId ?? `REV-${i + 1}`);
          const rating = Number(r.rate ?? r.rating ?? r.stars ?? 5);
          const comment = String(r.comment ?? r.review ?? r.content ?? "تقييم ممتاز");
          const subject = String(r.title ?? r.subject ?? `تقييم خدمة ${rating} نجوم`);

          const sellerId = r.seller_Id ? String(r.seller_Id) : (r.sellerId ? String(r.sellerId) : (r.seller_id ? String(r.seller_id) : undefined));
          const cachedSeller = sellerId ? sellerDetailsCache.get(sellerId) : undefined;

          let rawSellerStore = String(
            r.sellerStore ??
            r.seller_Store ??
            r.storeName ??
            r.store_Name ??
            (typeof r.seller === "object" && r.seller ? (r.seller as any).storeName ?? (r.seller as any).store_Name : "") ??
            ""
          ).trim();

          let rawSellerName = String(
            r.sellerName ??
            r.seller_Name ??
            r.sellerFullName ??
            r.seller_FullName ??
            (typeof r.seller === "object" && r.seller ? (r.seller as any).fullName ?? (r.seller as any).name ?? (r.seller as any).userName : "") ??
            ""
          ).trim();

          if (rawSellerName === "بائع") rawSellerName = "";
          if (rawSellerStore === "بائع") rawSellerStore = "";

          const sellerStore = rawSellerStore || cachedSeller?.storeName || undefined;
          const sellerName = rawSellerName || cachedSeller?.sellerName || cachedSeller?.storeName || sellerStore || (sellerId ? `بائع #${sellerId.slice(0, 6)}` : "—");

          const customerId = r.user_Id ? String(r.user_Id) : (r.userId ? String(r.userId) : (r.customerId ? String(r.customerId) : undefined));
          const cachedCustomer = customerId ? customerDetailsCache.get(customerId) : undefined;

          let rawCustomerName = String(
            r.customerName ??
            r.customer_Name ??
            r.fullName ??
            r.full_Name ??
            r.userName ??
            r.user_Name ??
            r.name ??
            (typeof r.user === "object" && r.user ? (r.user as any).fullName ?? (r.user as any).name ?? (r.user as any).userName : "") ??
            ""
          ).trim();

          let customerPhone = String(
            r.phoneNumber ??
            r.phone_Number ??
            r.phone ??
            (typeof r.user === "object" && r.user ? (r.user as any).phoneNumber ?? (r.user as any).phone : "") ??
            cachedCustomer?.phone ??
            ""
          ).trim();

          if (rawCustomerName === "عميل") rawCustomerName = "";
          if (isPhoneNumber(rawCustomerName)) {
            if (!customerPhone) customerPhone = rawCustomerName;
            rawCustomerName = "";
          }

          const customerName = rawCustomerName || cachedCustomer?.name || (customerPhone ? "مستخدم المنصة" : (customerId ? `عميل #${customerId.slice(0, 6)}` : "—"));

          const joinedDate = r.createdAt ? String(r.createdAt).split("T")[0] : new Date().toISOString().split("T")[0];

          return {
            id,
            type: "review",
            typeLabel: "تقييم",
            subject,
            sellerId,
            sellerName,
            sellerStore,
            customerId,
            customerName,
            customerPhone: customerPhone || undefined,
            status: "resolved",
            statusLabel: "تم النشر",
            rating,
            joinedDate,
            description: comment,
          };
        });

        combinedItems.push(...mappedReviews);
      }

      // Filter by search query if provided
      if (params.search) {
        const q = params.search.toLowerCase();
        combinedItems = combinedItems.filter(
          (item) =>
            item.subject.toLowerCase().includes(q) ||
            item.sellerName.toLowerCase().includes(q) ||
            item.customerName.toLowerCase().includes(q) ||
            item.description?.toLowerCase().includes(q)
        );
      }

      // Filter by status if provided
      if (params.status && params.status !== "all") {
        combinedItems = combinedItems.filter((item) => item.status === params.status);
      }

      const total = combinedItems.length;
      const totalPages = Math.ceil(total / limit) || 1;
      const start = (page - 1) * limit;
      const paginatedItems = combinedItems.slice(start, start + limit);

      return {
        success: true,
        data: {
          items: paginatedItems,
          pagination: {
            total,
            page,
            limit,
            totalPages,
          },
        },
        message: "Data loaded from API",
      };
    } catch (error) {
      console.error("Failed to load reviews/complaints:", error);
      return {
        success: false,
        data: {
          items: [],
          pagination: {
            total: 0,
            page: 1,
            limit: 10,
            totalPages: 1,
          },
        },
        message: "حدث خطأ ما أثناء جلب البيانات",
      };
    }
  }

  /**
   * Update Complaint Status
   * Endpoint: POST /api/Complaints/UpdateStatus?id={id}&status={status}
   */
  async updateComplaintStatus(
    id: string | number,
    status: number | string
  ): Promise<ApiResponse<void>> {
    try {
      const statusCode = typeof status === "number" ? status : status === "resolved" ? 3 : status === "rejected" ? 4 : 2;
      await apiClient.post<void>(apiConfig.endpoints.complaints.updateStatus, null, {
        params: { id, status: statusCode },
      });
      return {
        success: true,
        data: undefined as unknown as void,
        message: "تم تحديث حالة الشكوى بنجاح",
      };
    } catch (error: unknown) {
      console.error("Failed to update complaint status:", error);
      const err = error as { message?: string };
      return {
        success: false,
        data: undefined as unknown as void,
        message: err?.message ? `حدث خطأ ما: ${err.message}` : "حدث خطأ ما أثناء تحديث حالة الشكوى",
      };
    }
  }

  async resolveComplaint(id: string | number): Promise<ApiResponse<void>> {
    return this.updateComplaintStatus(id, 3);
  }

  async rejectComplaint(id: string | number): Promise<ApiResponse<void>> {
    return this.updateComplaintStatus(id, 4);
  }

  /**
   * Delete Review
   * Endpoint: POST /api/Reviews/Delete?id={id}
   */
  async deleteReview(id: string | number): Promise<ApiResponse<boolean>> {
    try {
      await apiClient.post<void>(apiConfig.endpoints.reviews.delete, null, {
        params: { id },
      });
      return {
        success: true,
        data: true,
        message: "تم حذف التقييم بنجاح",
      };
    } catch (error: unknown) {
      console.error("Failed to delete review:", error);
      const err = error as { message?: string };
      return {
        success: false,
        data: false,
        message: err?.message ? `حدث خطأ ما: ${err.message}` : "حدث خطأ ما أثناء حذف التقييم",
      };
    }
  }
}

export const reviewsService = new ReviewsService();
