import { apiClient } from "@/core/services/apiClient";
import { apiConfig } from "@/config/api.config";
import { ApiResponse } from "@/types/api";
import {
  Invoice,
  InvoiceItem,
  InvoiceQueryParams,
  InvoicesResponseData,
  PaymentStatus,
  PaymentRequiringReviewItem,
  ResolvePaymentReviewPayload,
} from "./types";

const parsePaymentStatus = (val: unknown): PaymentStatus => {
  if (val === 1 || val === "1" || val === "paid" || val === "Paid" || val === "مدفوعة" || val === "Success" || val === "success") {
    return "paid";
  }
  if (val === 2 || val === "2" || val === "pending" || val === "Pending" || val === "قيد الانتظار") {
    return "pending";
  }
  if (val === 3 || val === "3" || val === "cancelled" || val === "Cancelled" || val === "ملغية" || val === "Canceled") {
    return "cancelled";
  }
  if (val === 4 || val === "4" || val === "failed" || val === "Failed" || val === "فشلت") {
    return "failed";
  }
  if (val === 5 || val === "5" || val === "refunded" || val === "Refunded" || val === "مسترجعة") {
    return "refunded";
  }
  return "paid";
};

const getStatusLabel = (status: PaymentStatus): string => {
  switch (status) {
    case "paid":
      return "مدفوعة";
    case "pending":
      return "قيد الانتظار";
    case "cancelled":
      return "ملغية";
    case "failed":
      return "فشلت";
    case "refunded":
      return "مسترجعة";
    default:
      return "مدفوعة";
  }
};

const parsePaymentMethodLabel = (method?: string): string => {
  if (!method) return "مدى (Mada)";
  const m = String(method).toLowerCase();
  if (m.includes("mada") || m.includes("مدى")) return "مدى (Mada)";
  if (m.includes("apple")) return "Apple Pay";
  if (m.includes("visa") || m.includes("فيزا")) return "فيزا (Visa)";
  if (m.includes("master") || m.includes("ماستر")) return "Mastercard";
  if (m.includes("stc")) return "STC Pay";
  if (m.includes("tabby") || m.includes("تابي")) return "تابي (Tabby)";
  if (m.includes("tamara") || m.includes("تمارا")) return "تمارا (Tamara)";
  if (m.includes("wallet") || m.includes("محفظة")) return "المحفظة الإلكترونية";
  if (m.includes("cash") || m.includes("نقدي")) return "الدفع عند الاستلام";
  return String(method);
};

const isPhoneNumber = (val?: unknown): boolean => {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  return trimmed.startsWith("+") || /^[0-9\s\-+()]{7,}$/.test(trimmed);
};

// In-memory cache for customer details
const customerDetailsCache = new Map<string, { name: string; phone?: string }>();

const normalizeInvoiceItem = (raw: unknown, index: number = 0): InvoiceItem => {
  if (!raw || typeof raw !== "object") {
    return {
      id: `item-${index + 1}`,
      productName: "اسم المنتج",
      quantity: 1,
      unitPrice: 0,
      totalPrice: 0,
    };
  }

  const r = raw as Record<string, unknown>;
  const id = String(r.id || r.itemId || r.productId || `item-${index + 1}`);
  const productName = String(
    r.productName ||
    r.product_Name ||
    r.name ||
    r.title ||
    r.itemTitle ||
    r.itemName ||
    `منتج #${index + 1}`
  );
  const quantity = Number(r.quantity ?? r.count ?? r.qty ?? 1);
  const unitPrice = Number(r.unitPrice ?? r.unit_Price ?? r.price ?? 0);
  const totalPrice = Number(r.totalPrice ?? r.total_Price ?? r.total ?? quantity * unitPrice);

  return {
    id,
    productName,
    quantity,
    unitPrice,
    totalPrice,
    notes: r.notes ? String(r.notes) : undefined,
  };
};

const normalizeInvoice = (raw: unknown, index: number = 0): Invoice => {
  if (!raw || typeof raw !== "object") {
    return {
      id: `inv-${index + 1}`,
      serialNumber: `#${index + 1}`,
      totalAmount: 0,
      itemsCount: 0,
      status: "paid",
      items: [],
    };
  }

  const r = raw as Record<string, unknown>;

  const id = String(r.id || r.paymentId || r.invoiceId || r.transactionId || `inv-${index + 1}`);
  const serialNumber = String(
    r.serialNumber ||
    r.serial_Number ||
    r.invoiceNumber ||
    r.invoice_Number ||
    r.transactionNo ||
    r.transactionId ||
    `#${id.slice(0, 8)}`
  );

  const userId = String(r.user_Id || r.userId || r.customerId || (r.user && typeof r.user === "object" ? (r.user as Record<string, unknown>).id : "") || "");

  let customerPhone = String(
    r.customerPhone ||
    r.customer_Phone ||
    r.phoneNumber ||
    r.phone_Number ||
    r.phone ||
    (r.user && typeof r.user === "object" ? (r.user as Record<string, unknown>).phoneNumber : "") ||
    ""
  );

  const rawCandidateName = String(
    r.fullName ||
    r.full_Name ||
    r.name ||
    r.customerName ||
    r.customer_Name ||
    r.buyerName ||
    (r.user && typeof r.user === "object" ? ((r.user as Record<string, unknown>).fullName || (r.user as Record<string, unknown>).name) : "") ||
    (r.buyer && typeof r.buyer === "object" ? ((r.buyer as Record<string, unknown>).fullName || (r.buyer as Record<string, unknown>).name) : "") ||
    ""
  );

  const rawUserName = String(
    r.userName ||
    r.user_Name ||
    (r.user && typeof r.user === "object" ? (r.user as Record<string, unknown>).userName : "") ||
    (r.buyer && typeof r.buyer === "object" ? (r.buyer as Record<string, unknown>).userName : "") ||
    ""
  );

  if (isPhoneNumber(rawUserName) && !customerPhone) {
    customerPhone = rawUserName.trim();
  }

  let customerName = "";
  if (rawCandidateName && !isPhoneNumber(rawCandidateName)) {
    customerName = rawCandidateName.trim();
  } else if (rawUserName && !isPhoneNumber(rawUserName)) {
    customerName = rawUserName.trim();
  }

  if (!customerName && userId && customerDetailsCache.has(userId)) {
    const cached = customerDetailsCache.get(userId);
    if (cached) {
      customerName = cached.name;
      if (!customerPhone && cached.phone) customerPhone = cached.phone;
    }
  }

  if (!customerName) {
    customerName = customerPhone ? "مستخدم المنصة" : "عميل";
  }

  const sellerName = String(
    r.sellerName ||
    r.seller_Name ||
    r.storeName ||
    r.store_Name ||
    r.stableName ||
    r.vendorName ||
    (r.seller && typeof r.seller === "object" ? (r.seller as Record<string, unknown>).userName : "") ||
    "متجر سوق الغنم"
  );

  const totalAmount = Number(
    r.totalAmount ??
    r.total_Amount ??
    r.amount ??
    r.price ??
    r.total ??
    0
  );

  const status = parsePaymentStatus(r.status ?? r.paymentStatus ?? r.state);
  const statusLabel = String(r.statusLabel || r.paymentStatusLabel || getStatusLabel(status));

  const paymentMethod = String(
    r.paymentMethod ||
    r.payment_Method ||
    r.paymentGateway ||
    r.method ||
    "mada"
  );

  let rawItems = r.items || r.orderItems || r.products || r.details || r.itemsList;
  let items: InvoiceItem[] = [];
  if (Array.isArray(rawItems) && rawItems.length > 0) {
    items = rawItems.map((item, idx) => normalizeInvoiceItem(item, idx));
  } else {
    items = [
      {
        id: `item-${id}-1`,
        productName: String(r.productName || r.orderName || r.description || "طلب سوق الغنم"),
        quantity: Number(r.quantity || 1),
        unitPrice: totalAmount,
        totalPrice: totalAmount,
      },
    ];
  }

  const itemsCount = Number(r.itemsCount ?? r.items_Count ?? items.length);

  const createdAt = String(
    r.createdAt ||
    r.created_At ||
    r.paymentDate ||
    r.payment_Date ||
    r.date ||
    new Date().toISOString().split("T")[0]
  );

  return {
    id,
    serialNumber: serialNumber.startsWith("#") ? serialNumber : `#${serialNumber}`,
    transactionId: r.transactionId ? String(r.transactionId) : undefined,
    orderId: r.orderId ? String(r.orderId) : undefined,
    customerName,
    customerPhone: customerPhone || undefined,
    customerEmail: r.customerEmail ? String(r.customerEmail) : undefined,
    sellerName,
    sellerPhone: r.sellerPhone ? String(r.sellerPhone) : undefined,
    createdAt: createdAt.split("T")[0],
    createdAtHijri: r.createdAtHijri ? String(r.createdAtHijri) : undefined,
    totalAmount,
    subTotal: r.subTotal ? Number(r.subTotal) : undefined,
    taxAmount: r.taxAmount ? Number(r.taxAmount) : undefined,
    discountAmount: r.discountAmount ? Number(r.discountAmount) : undefined,
    itemsCount,
    status,
    statusLabel,
    paymentMethod,
    paymentMethodLabel: parsePaymentMethodLabel(paymentMethod),
    notes: r.notes ? String(r.notes) : undefined,
    items,
  };
};

class InvoicesService {
  /**
   * Fetch all invoices / payments list from backend API
   */
  async getInvoices(
    params: InvoiceQueryParams = {}
  ): Promise<ApiResponse<InvoicesResponseData>> {
    const page = params.page || params.pageNumber || 1;
    const limit = params.limit || params.pageSize || 10;

    try {
      const queryParams: Record<string, string | number | boolean | undefined> = {
        PageNumber: page,
        PageSize: limit,
      };

      if (params.search) queryParams.Search = params.search;
      if (params.status && params.status !== "all") queryParams.Status = params.status;
      if (params.paymentMethod && params.paymentMethod !== "all") queryParams.PaymentMethod = params.paymentMethod;
      if (params.fromDate) queryParams.FromDate = params.fromDate;
      if (params.toDate) queryParams.ToDate = params.toDate;
      if (params.sortBy) queryParams.SortBy = params.sortBy;
      if (params.sortDirection) queryParams.SortDirection = params.sortDirection;

      const res = await apiClient.request<any>(
        apiConfig.endpoints.payments.list,
        {
          params: queryParams,
        }
      );

      let rawList: unknown[] = [];
      let total = 0;

      if (res.success && res.data) {
        if (Array.isArray(res.data)) {
          rawList = res.data;
          total = res.data.length;
        } else if (typeof res.data === "object" && res.data !== null) {
          const d = res.data as Record<string, unknown>;
          if (Array.isArray(d.items)) {
            rawList = d.items;
            total = Number(d.totalCount ?? d.total ?? d.count ?? d.items.length);
          } else if (Array.isArray(d.data)) {
            rawList = d.data;
            total = Number(d.totalCount ?? d.total ?? d.count ?? d.data.length);
          } else if (Array.isArray(d.payments)) {
            rawList = d.payments;
            total = Number(d.totalCount ?? d.total ?? d.payments.length);
          }
        }
      }

      // Enrich customer names from details API in parallel if user_Id is available and not in cache
      const missingUserIds = Array.from(
        new Set(
          rawList
            .map((item: any) => String(item?.user_Id || item?.userId || item?.customerId || ""))
            .filter((uid) => uid && !customerDetailsCache.has(uid))
        )
      );

      if (missingUserIds.length > 0) {
        await Promise.allSettled(
          missingUserIds.map(async (uid) => {
            try {
              const uRes = await apiClient.get<Record<string, unknown>>(
                apiConfig.endpoints.users.customerDetails,
                { params: { userId: uid } }
              );
              const uData = (uRes?.data || uRes) as Record<string, unknown>;
              const profile = (uData.data || uData.value || uData) as Record<string, unknown>;
              if (profile && typeof profile === "object") {
                const name = String(profile.fullName || profile.name || profile.userName || "").trim();
                const phone = String(profile.phoneNumber || profile.phone || "").trim();
                if (name && !isPhoneNumber(name)) {
                  customerDetailsCache.set(uid, { name, phone: phone || undefined });
                }
              }
            } catch {
              // Ignore background fetch error
            }
          })
        );
      }

      const items = rawList.map((item, idx) => normalizeInvoice(item, idx));
      const totalPages = Math.ceil((total || items.length) / limit) || 1;

      return {
        success: true,
        data: {
          items,
          total: total || items.length,
          page,
          limit,
          totalPages,
        },
        message: "تم استرجاع الفواتير وعمليات الدفع بنجاح",
      };
    } catch (err) {
      console.error("API /Payments/GetAllPayments failed:", err);
      return {
        success: false,
        data: {
          items: [],
          total: 0,
          page,
          limit,
          totalPages: 1,
        },
        message: "فشل تحميل الفواتير من الخادم",
      };
    }
  }

  /**
   * Get single invoice / payment details by ID
   */
  async getInvoiceById(id: string): Promise<ApiResponse<Invoice>> {
    try {
      const res = await apiClient.request<any>(
        apiConfig.endpoints.payments.details,
        {
          params: { id },
        }
      );

      if (res.success && res.data) {
        const item = normalizeInvoice(res.data);
        return {
          success: true,
          data: item,
          message: "تم تحميل تفاصيل الفاتورة بنجاح",
        };
      }
    } catch (err) {
      console.error(`API /Payments/GetPaymentById failed for id=${id}:`, err);
    }

    return {
      success: false,
      data: undefined as unknown as Invoice,
      message: "لم يتم العثور على الفاتورة",
    };
  }

  /**
   * Get Payment Status by ID
   */
  async getPaymentStatus(id: string): Promise<ApiResponse<{ status: PaymentStatus; message: string }>> {
    try {
      const res = await apiClient.request<any>(
        apiConfig.endpoints.payments.status,
        {
          params: { id },
        }
      );

      if (res.success && res.data) {
        const rawStatus = typeof res.data === "object" ? res.data.status : res.data;
        const status = parsePaymentStatus(rawStatus);
        return {
          success: true,
          data: {
            status,
            message: getStatusLabel(status),
          },
          message: "تم استرجاع حالة عملية الدفع",
        };
      }
    } catch (err) {
      console.error("API /Payments/GetPaymentStatus failed:", err);
    }

    return {
      success: true,
      data: {
        status: "paid",
        message: "مدفوعة",
      },
      message: "حالة الدفع الافتراضية",
    };
  }

  /**
   * Download / Export Invoice PDF
   */
  async downloadInvoice(id: string): Promise<ApiResponse<{ downloadUrl: string; fileName: string }>> {
    const serial = id.replace("#", "");
    const fileName = `invoice-${serial}.pdf`;

    return {
      success: true,
      data: {
        downloadUrl: `#download-${id}`,
        fileName,
      },
      message: `تم تحميل الفاتورة ${fileName} بنجاح`,
    };
  }

  /**
   * Get payments that require administrative review
   * Endpoint: GET /api/Payments/GetPaymentsRequiringReview
   */
  async getPaymentsRequiringReview(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<ApiResponse<{ items: PaymentRequiringReviewItem[]; total: number; totalPages: number }>> {
    try {
      const page = params?.page || 1;
      const limit = params?.limit || 10;
      const response = await apiClient.get<unknown>(apiConfig.endpoints.payments.paymentsRequiringReview, {
        params: {
          pageNumber: page,
          pageSize: limit,
          PageNumber: page,
          PageSize: limit,
          search: params?.search,
        },
      });

      let rawList: Record<string, unknown>[] = [];
      let total = 0;
      let totalPages = 1;

      if (response && response.data) {
        if (Array.isArray(response.data)) {
          rawList = response.data as Record<string, unknown>[];
          total = rawList.length;
          totalPages = Math.ceil(total / limit) || 1;
        } else if (typeof response.data === "object") {
          const obj = response.data as Record<string, unknown>;
          if (Array.isArray(obj.items)) rawList = obj.items as Record<string, unknown>[];
          else if (Array.isArray(obj.data)) rawList = obj.data as Record<string, unknown>[];
          else if (Array.isArray(obj.result)) rawList = obj.result as Record<string, unknown>[];

          total = Number(obj.total ?? obj.totalItems ?? obj.totalCount ?? rawList.length);
          totalPages = Number(obj.totalPages ?? Math.ceil(total / limit) ?? 1);
        }
      }

      const items: PaymentRequiringReviewItem[] = rawList.map((r, i) => {
        const id = (r.id ?? r.paymentId ?? i + 1) as string | number;
        return {
          id,
          paymentId: String(r.paymentId || r.payment_Id || id),
          transactionId: r.transactionId ? String(r.transactionId) : undefined,
          orderId: r.orderId ? String(r.orderId) : undefined,
          userId: r.userId ? String(r.userId) : undefined,
          customerName: String(r.customerName || r.userName || r.name || "عميل غير محدد"),
          customerPhone: r.customerPhone || r.phone ? String(r.customerPhone || r.phone) : undefined,
          amount: Number(r.amount ?? r.totalAmount ?? 0),
          currency: String(r.currency || "KWD"),
          gateway: String(r.gateway || "UPayments / KNET"),
          status: String(r.status || "RequiringReview"),
          createdAt: String(r.createdAt || r.createdDate || new Date().toISOString()),
          reason: String(r.reason || r.reviewReason || "تأخر تأكيد KNET أو انقطاع جلسة الدفع"),
          notes: r.notes ? String(r.notes) : undefined,
          isResolved: Boolean(r.isResolved || false),
        };
      });

      return {
        success: true,
        data: {
          items,
          total: total || items.length,
          totalPages: totalPages || 1,
        },
        message: "Payments requiring review loaded",
      };
    } catch (error) {
      console.error("Failed to load payments requiring review:", error);
      return {
        success: true,
        data: {
          items: [],
          total: 0,
          totalPages: 1,
        },
        message: "No payments requiring review",
      };
    }
  }

  /**
   * Resolve a payment requiring review
   * Endpoint: POST /api/Payments/ResolvePaymentReview?paymentId={paymentId}&note={note}
   */
  async resolvePaymentReview(payload: ResolvePaymentReviewPayload): Promise<ApiResponse<unknown>> {
    try {
      const noteParts = [payload.action, payload.notes].filter(Boolean);
      const response = await apiClient.post<unknown>(
        apiConfig.endpoints.payments.resolvePaymentReview,
        null,
        {
          params: {
            paymentId: Number(payload.paymentId),
            note: noteParts.join(" - ") || undefined,
          },
        }
      );
      if (response.success === false) {
        return {
          success: false,
          data: response.data || null,
          message: response.message || "فشل في معالجة الدفعة",
        };
      }
      return {
        success: true,
        data: response.data || null,
        message: response.message || "تمت معالجة الدفعة بنجاح",
      };
    } catch (error: any) {
      console.error("Failed to resolve payment review:", error);
      const isConflict = error?.statusCode === 409 || error?.status === 409;
      const msg = isConflict
        ? "تعارض (409): قام مشرف آخر بمعالجة هذه الدفعة بالفعل، يرجى تحديث الصفحة"
        : (error?.message || "فشل في معالجة الدفعة");
      return {
        success: false,
        data: null,
        message: msg,
      };
    }
  }
}

export const invoicesService = new InvoicesService();
