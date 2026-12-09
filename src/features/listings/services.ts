import { apiClient } from "@/core/services/apiClient";
import { apiConfig } from "@/config/api.config";
import { ApiResponse, PaginatedData } from "@/types/api";
import {
  ListingItem,
  ListingFilterParams,
  Seller,
  LivestockSeller,
  LivestockSellerFilterParams,
  SellersStats,
  SellerStatus,
  SellerFilterTabItem,
  SellerStatCardItem,
  SuppliesSeller,
  ProductItem,
  ProductFilterParams,
} from "./types";

export const sellerFilterTabs: SellerFilterTabItem[] = [
  { id: "all", label: "كل البائعين" },
  { id: "pending", label: "قيد المراجعة" },
  { id: "active", label: "نشط" },
  { id: "inactive", label: "غير نشط" },
  { id: "blocked", label: "محظور" },
];

export const sellerStatCardsConfig: SellerStatCardItem[] = [
  {
    id: "total",
    label: "اجمالي البائعين",
    countKey: "totalSellers",
    iconName: "Users",
  },
  {
    id: "active",
    label: "البائعين النشطين",
    countKey: "activeSellers",
    iconName: "UserCheck",
  },
  {
    id: "inactive",
    label: "البائعين غير النشطين",
    countKey: "inactiveSellers",
    iconName: "UserX",
  },
  {
    id: "blocked",
    label: "البائعين المحظورين",
    countKey: "blockedSellers",
    iconName: "UserMinus",
  },
];

export const listingsService = {
  /**
   * Get livestock sellers Filter Tabs
   */
  getFilterTabs: async (): Promise<ApiResponse<SellerFilterTabItem[]>> => {
    return {
      success: true,
      data: sellerFilterTabs,
      message: "Filter tabs retrieved successfully",
    };
  },

  /**
   * Get livestock sellers KPI Stat Cards configuration
   */
  getStatCardsConfig: async (): Promise<ApiResponse<SellerStatCardItem[]>> => {
    return {
      success: true,
      data: sellerStatCardsConfig,
      message: "Stat cards config retrieved successfully",
    };
  },

  /**
   * Get livestock sellers KPI summary stats
   * Endpoint: GET /api/Users/GetStableOwners & GET /api/Users/DashboardStats
   */
  getLivestockSellersStats: async (): Promise<ApiResponse<SellersStats>> => {
    try {
      // 1. Fetch stable owners list to compute status metrics directly from API
      const response = await apiClient.get<unknown>(apiConfig.endpoints.users.stableOwners, {
        params: { PageNumber: 1, PageSize: 1000 },
      });

      let rawList: Record<string, unknown>[] = [];
      if (response && response.data) {
        if (Array.isArray(response.data)) {
          rawList = response.data as Record<string, unknown>[];
        } else if (typeof response.data === "object") {
          const obj = response.data as Record<string, unknown>;
          if (Array.isArray(obj.items)) rawList = obj.items as Record<string, unknown>[];
          else if (Array.isArray(obj.data)) rawList = obj.data as Record<string, unknown>[];
        }
      }

      if (rawList.length > 0) {
        let active = 0;
        let inactive = 0;
        let blocked = 0;

        rawList.forEach((item) => {
          const status = listingsService.mapBackendToStatus(item.status ?? item.profileStatus ?? item.isActive);
          if (status === "active") active++;
          else if (status === "inactive") inactive++;
          else if (status === "blocked") blocked++;
          else active++;
        });

        return {
          success: true,
          data: {
            totalSellers: rawList.length,
            activeSellers: active,
            inactiveSellers: inactive,
            blockedSellers: blocked,
          },
          message: "Livestock sellers stats loaded",
        };
      }

      // 2. Fallback to DashboardStats
      const dashRes = await apiClient.get<Record<string, unknown>>(apiConfig.endpoints.users.dashboardStats);
      if (dashRes && (dashRes.data || dashRes.success)) {
        const raw = (dashRes.data || dashRes) as Record<string, unknown>;
        const total = Number(raw.livestockSellersCount ?? raw.stableOwnersCount ?? raw.stablesCount ?? raw.activeSellers ?? 0);
        const active = Number(raw.activeLivestockSellersCount ?? raw.activeStableOwners ?? raw.activeSellers ?? total);
        const inactive = Number(raw.inactiveLivestockSellersCount ?? 0);
        const blocked = Number(raw.blockedLivestockSellersCount ?? raw.blockedUsersCount ?? 0);

        return {
          success: true,
          data: {
            totalSellers: total,
            activeSellers: active,
            inactiveSellers: inactive,
            blockedSellers: blocked,
          },
          message: "Livestock sellers stats loaded from dashboard stats",
        };
      }

      return {
        success: true,
        data: {
          totalSellers: 0,
          activeSellers: 0,
          inactiveSellers: 0,
          blockedSellers: 0,
        },
        message: "Loaded default stats",
      };
    } catch (err) {
      console.error("Failed to load livestock sellers stats:", err);
      return {
        success: true,
        data: {
          totalSellers: 0,
          activeSellers: 0,
          inactiveSellers: 0,
          blockedSellers: 0,
        },
        message: "Zero stats loaded",
      };
    }
  },

  /**
   * Helper to map tab string to ProfileStatus / AccountStatus enum
   */
  mapStatusToBackend: (status?: SellerStatus | "all"): number | undefined => {
    switch (status) {
      case "pending": return 1;
      case "active": return 2;
      case "inactive": return 3;
      case "blocked": return 4;
      default: return undefined;
    }
  },

  mapBackendToStatus: (val: unknown): SellerStatus => {
    if (val === 1 || val === "pending" || val === "Pending") return "pending";
    if (val === 2 || val === "active" || val === "Active" || val === true) return "active";
    if (val === 3 || val === "inactive" || val === "Inactive" || val === false) return "inactive";
    if (val === 4 || val === "blocked" || val === "Blocked" || val === "Suspended") return "blocked";
    return "active";
  },

  /**
   * Get Livestock Sellers paginated list
   * Endpoint: GET /api/Users/GetStableOwners
   */
  getLivestockSellers: async (
    params?: LivestockSellerFilterParams
  ): Promise<ApiResponse<PaginatedData<LivestockSeller>>> => {
    try {
      const queryParams: Record<string, string | number | boolean | undefined> = {
        PageNumber: params?.page || 1,
        PageSize: params?.limit || 10,
        Search: params?.search || undefined,
        SortBy: params?.sortBy || undefined,
        SortDirection: params?.sortOrder || undefined,
      };

      if (params?.statusTab && params.statusTab !== "all") {
        queryParams.ProfileStatus = listingsService.mapStatusToBackend(params.statusTab);
      }

      const response = await apiClient.get<unknown>(apiConfig.endpoints.users.stableOwners, {
        params: queryParams,
      });

      let rawList: Record<string, unknown>[] = [];
      let totalPages = 1;
      let totalItems = 0;

      if (response && response.data) {
        if (Array.isArray(response.data)) {
          rawList = response.data as Record<string, unknown>[];
          totalItems = rawList.length;
          totalPages = Math.ceil(totalItems / (params?.limit || 10)) || 1;
        } else if (typeof response.data === "object") {
          const obj = response.data as Record<string, unknown>;
          if (Array.isArray(obj.items)) rawList = obj.items as Record<string, unknown>[];
          else if (Array.isArray(obj.data)) rawList = obj.data as Record<string, unknown>[];

          if (obj.pagination && typeof obj.pagination === "object") {
            const p = obj.pagination as Record<string, number>;
            totalPages = p.totalPages || 1;
            totalItems = p.totalItems || rawList.length;
          } else if (obj.totalPages) {
            totalPages = Number(obj.totalPages);
            totalItems = Number(obj.totalCount || obj.totalItems || rawList.length);
          }
        }
      }

      const items: LivestockSeller[] = rawList.map((item, index) => {
        const id = String(item.userId ?? item.id ?? `stable-${index + 1}`);
        const businessProfileId = typeof item.businessProfileId === "number" ? item.businessProfileId : (typeof item.profileId === "number" ? item.profileId : undefined);
        const name = String(item.fullName ?? item.name ?? item.stableName ?? item.store_Name ?? "بائع مواشي");
        const email = String(item.email ?? item.profile_Email ?? `${id}@sheep.market`);
        const phone = String(item.phoneNumber ?? item.phone_Number ?? item.whatsapp_Number ?? item.phone ?? "—");
        const status = listingsService.mapBackendToStatus(item.status ?? item.profileStatus ?? item.isActive);
        const isAuctionsEnabled = Boolean(item.auctionEnabled ?? item.isAuctionsEnabled ?? item.isAuctionAllowed ?? false);
        const auctionsCount = Number(item.auctionsCount ?? item.totalAuctions ?? 0);
        const isLiveStreamEnabled = Boolean(item.liveStreamEnabled ?? item.isLiveStreamEnabled ?? item.isLiveAllowed ?? false);
        const createdAt = String(item.createdAt ?? item.created_At ?? item.joinedDate ?? new Date().toISOString());
        const address = item.address ? String(item.address) : undefined;
        const city = item.city ? String(item.city) : undefined;
        const description = item.description ? String(item.description) : undefined;
        const whatsappNumber = item.whatsapp_Number ? String(item.whatsapp_Number) : undefined;
        const googleMapLink = item.google_Map_Link ? String(item.google_Map_Link) : undefined;

        return {
          id,
          businessProfileId,
          name,
          email,
          phone,
          status,
          isAuctionsEnabled,
          auctionsCount,
          isLiveStreamEnabled,
          createdAt,
          address,
          city,
          description,
          whatsappNumber,
          googleMapLink,
        };
      });

      return {
        success: true,
        data: {
          items,
          pagination: {
            currentPage: params?.page || 1,
            totalPages: totalPages || 1,
            pageSize: params?.limit || 10,
            totalItems: totalItems || items.length,
            hasNextPage: (params?.page || 1) < totalPages,
            hasPrevPage: (params?.page || 1) > 1,
          },
        },
        message: "Livestock sellers loaded",
      };
    } catch (error) {
      console.error("Failed to load livestock sellers from API:", error);
      return {
        success: true,
        data: {
          items: [],
          pagination: {
            currentPage: params?.page || 1,
            totalPages: 1,
            pageSize: params?.limit || 10,
            totalItems: 0,
            hasNextPage: false,
            hasPrevPage: false,
          },
        },
        message: "No sellers loaded",
      };
    }
  },

  /**
   * Get Business Profile Details of a Seller
   * Endpoint: GET /api/Users/GetBusinessProfileDetails?userId={id}
   */
  getSellerBusinessDetails: async (userId: string): Promise<ApiResponse<Record<string, unknown>>> => {
    return apiClient.get<Record<string, unknown>>(apiConfig.endpoints.users.businessDetails, {
      params: { userId },
    });
  },

  /**
   * Toggle auction permissions for a seller
   * Endpoint: POST /api/Users/UpdateBusinessFeatures
   */
  toggleSellerAuctions: async (
    sellerId: string,
    isEnabled: boolean,
    businessProfileId?: number
  ): Promise<ApiResponse<unknown>> => {
    try {
      return await apiClient.post<unknown>(apiConfig.endpoints.users.updateFeatures, {
        businessProfileId: businessProfileId || 0,
        auctionEnabled: isEnabled,
      });
    } catch (error: unknown) {
      const err = error as { message?: string };
      return {
        success: false,
        data: null,
        message: err?.message || "فشل تحديث صلاحيات المزادات",
      };
    }
  },

  /**
   * Toggle live stream permissions for a seller
   * Endpoint: POST /api/Users/UpdateBusinessFeatures
   */
  toggleSellerLiveStream: async (
    sellerId: string,
    isEnabled: boolean,
    businessProfileId?: number
  ): Promise<ApiResponse<unknown>> => {
    try {
      return await apiClient.post<unknown>(apiConfig.endpoints.users.updateFeatures, {
        businessProfileId: businessProfileId || 0,
        liveStreamEnabled: isEnabled,
      });
    } catch (error: unknown) {
      const err = error as { message?: string };
      return {
        success: false,
        data: null,
        message: err?.message || "فشل تحديث صلاحيات البث المباشر",
      };
    }
  },

  /**
   * Update seller account status (Active, Inactive, Blocked)
   * Endpoint: POST /api/Users/UpdateUserStatus
   */
  updateSellerStatus: async (userId: string, status: SellerStatus): Promise<ApiResponse<unknown>> => {
    try {
      const backendStatus = listingsService.mapStatusToBackend(status) || 1;
      return await apiClient.post<unknown>(apiConfig.endpoints.users.updateStatus(), {
        userId,
        status: backendStatus,
      });
    } catch (error: unknown) {
      const err = error as { message?: string };
      return {
        success: false,
        data: null,
        message: err?.message || "فشل تحديث حالة البائع",
      };
    }
  },

  /**
   * Delete seller
   * Endpoint: POST /api/Users/UpdateUserStatus (Setting to Blocked)
   */
  deleteSeller: async (userId: string): Promise<ApiResponse<void>> => {
    try {
      const response = await apiClient.post<unknown>(apiConfig.endpoints.users.updateStatus(), {
        userId,
        status: 4, // Blocked / Suspended
      });
      if (response.success === false) {
        return {
          success: false,
          data: undefined as unknown as void,
          message: response.message || "فشل حظر البائع",
        };
      }
      return {
        success: true,
        data: undefined as unknown as void,
        message: response.message || "Seller removed successfully",
      };
    } catch (error: unknown) {
      const err = error as { message?: string };
      return {
        success: false,
        data: undefined as unknown as void,
        message: err?.message || "فشل حظر البائع",
      };
    }
  },

  getListings: async (params?: ListingFilterParams): Promise<ApiResponse<PaginatedData<ListingItem>>> => {
    return apiClient.get<PaginatedData<ListingItem>>(apiConfig.endpoints.listings.list, {
      params: params as Record<string, string | number | boolean | undefined>,
    });
  },

  getSellers: async (type?: "livestock" | "supplies"): Promise<ApiResponse<PaginatedData<Seller>>> => {
    return apiClient.get<PaginatedData<Seller>>(apiConfig.endpoints.listings.sellers, {
      params: { type },
    });
  },

  /**
   * Get Supplies Sellers KPI summary stats
   * Endpoint: GET /api/Users/GetStoreOwners & GET /api/Users/DashboardStats
   */
  getSuppliesSellersStats: async (): Promise<ApiResponse<SellersStats>> => {
    try {
      // 1. Fetch store owners list to compute status metrics directly from API
      const response = await apiClient.get<unknown>(apiConfig.endpoints.users.storeOwners, {
        params: { PageNumber: 1, PageSize: 1000 },
      });

      let rawList: Record<string, unknown>[] = [];
      if (response && response.data) {
        if (Array.isArray(response.data)) {
          rawList = response.data as Record<string, unknown>[];
        } else if (typeof response.data === "object") {
          const obj = response.data as Record<string, unknown>;
          if (Array.isArray(obj.items)) rawList = obj.items as Record<string, unknown>[];
          else if (Array.isArray(obj.data)) rawList = obj.data as Record<string, unknown>[];
        }
      }

      if (rawList.length > 0) {
        let active = 0;
        let inactive = 0;
        let blocked = 0;

        rawList.forEach((item) => {
          const status = listingsService.mapBackendToStatus(item.status ?? item.profileStatus ?? item.isActive);
          if (status === "active") active++;
          else if (status === "inactive") inactive++;
          else if (status === "blocked") blocked++;
          else active++;
        });

        return {
          success: true,
          data: {
            totalSellers: rawList.length,
            activeSellers: active,
            inactiveSellers: inactive,
            blockedSellers: blocked,
          },
          message: "Supplies sellers stats loaded",
        };
      }

      // 2. Fallback to DashboardStats
      const dashRes = await apiClient.get<Record<string, unknown>>(apiConfig.endpoints.users.dashboardStats);
      if (dashRes && (dashRes.data || dashRes.success)) {
        const raw = (dashRes.data || dashRes) as Record<string, unknown>;
        const total = Number(raw.suppliesSellersCount ?? raw.storeOwnersCount ?? raw.storesCount ?? 0);
        const active = Number(raw.activeSuppliesSellersCount ?? raw.activeStoreOwners ?? total);
        const inactive = Number(raw.inactiveSuppliesSellersCount ?? 0);
        const blocked = Number(raw.blockedSuppliesSellersCount ?? 0);

        return {
          success: true,
          data: {
            totalSellers: total,
            activeSellers: active,
            inactiveSellers: inactive,
            blockedSellers: blocked,
          },
          message: "Supplies sellers stats loaded from dashboard stats",
        };
      }

      return {
        success: true,
        data: {
          totalSellers: 0,
          activeSellers: 0,
          inactiveSellers: 0,
          blockedSellers: 0,
        },
        message: "Loaded default stats",
      };
    } catch (err) {
      console.error("Failed to load supplies sellers stats:", err);
      return {
        success: true,
        data: {
          totalSellers: 0,
          activeSellers: 0,
          inactiveSellers: 0,
          blockedSellers: 0,
        },
        message: "Zero stats loaded",
      };
    }
  },

  /**
   * Get Supplies Sellers list (بائعي المستلزمات والمتاجر)
   * Endpoint: GET /api/Users/GetStoreOwners
   */
  getSuppliesSellers: async (
    params?: LivestockSellerFilterParams
  ): Promise<ApiResponse<PaginatedData<SuppliesSeller>>> => {
    try {
      const queryParams: Record<string, string | number | boolean | undefined> = {
        PageNumber: params?.page || 1,
        PageSize: params?.limit || 10,
        Search: params?.search || undefined,
        SortBy: params?.sortBy || undefined,
        SortDirection: params?.sortOrder || undefined,
      };

      if (params?.statusTab && params.statusTab !== "all") {
        queryParams.ProfileStatus = listingsService.mapStatusToBackend(params.statusTab);
      }

      const response = await apiClient.get<unknown>(
        apiConfig.endpoints.users.storeOwners,
        { params: queryParams }
      );

      let rawList: Record<string, unknown>[] = [];
      let totalPages = 1;
      let totalItems = 0;

      if (response && response.data) {
        if (Array.isArray(response.data)) {
          rawList = response.data as Record<string, unknown>[];
          totalItems = rawList.length;
          totalPages = Math.ceil(totalItems / (params?.limit || 10)) || 1;
        } else if (typeof response.data === "object") {
          const obj = response.data as Record<string, unknown>;
          if (Array.isArray(obj.items)) rawList = obj.items as Record<string, unknown>[];
          else if (Array.isArray(obj.data)) rawList = obj.data as Record<string, unknown>[];

          if (obj.pagination && typeof obj.pagination === "object") {
            const p = obj.pagination as Record<string, number>;
            totalPages = p.totalPages || 1;
            totalItems = p.totalItems || rawList.length;
          } else if (obj.totalPages) {
            totalPages = Number(obj.totalPages);
            totalItems = Number(obj.totalCount || obj.totalItems || rawList.length);
          }
        }
      }

      const items: SuppliesSeller[] = rawList.map((item, index) => {
        const id = String(item.userId ?? item.id ?? `store-${index + 1}`);
        const businessProfileId = typeof item.businessProfileId === "number" ? item.businessProfileId : (typeof item.profileId === "number" ? item.profileId : undefined);
        const name = String(item.fullName ?? item.name ?? item.store_Name ?? item.storeName ?? "صاحب متجر");
        const storeName = item.store_Name ? String(item.store_Name) : (item.storeName ? String(item.storeName) : undefined);
        const email = String(item.email ?? item.profile_Email ?? `${id}@sheep.market`);
        const phone = String(item.phoneNumber ?? item.phone_Number ?? item.whatsapp_Number ?? item.phone ?? "—");
        const status = listingsService.mapBackendToStatus(item.status ?? item.profileStatus ?? item.isActive);
        const productsCount = Number(item.productsCount ?? item.totalProducts ?? item.itemsCount ?? 0);
        const joinedDate = String(item.createdAt ?? item.created_At ?? item.joinedDate ?? "2026-01-01");
        const followersCount = Number(item.followersCount ?? item.followers ?? 0);
        const reviewsCount = Number(item.reviewsCount ?? item.totalReviews ?? item.ratingCount ?? 0);
        const address = item.address ? String(item.address) : undefined;
        const city = item.city ? String(item.city) : undefined;
        const description = item.description ? String(item.description) : undefined;
        const whatsappNumber = item.whatsapp_Number ? String(item.whatsapp_Number) : undefined;
        const googleMapLink = item.google_Map_Link ? String(item.google_Map_Link) : undefined;

        return {
          id,
          businessProfileId,
          name,
          storeName,
          email,
          phone,
          status,
          productsCount,
          joinedDate,
          followersCount,
          reviewsCount,
          address,
          city,
          description,
          whatsappNumber,
          googleMapLink,
          createdAt: joinedDate,
        };
      });

      return {
        success: true,
        data: {
          items,
          pagination: {
            currentPage: params?.page || 1,
            totalPages: totalPages || 1,
            pageSize: params?.limit || 10,
            totalItems: totalItems || items.length,
            hasNextPage: (params?.page || 1) < totalPages,
            hasPrevPage: (params?.page || 1) > 1,
          },
        },
        message: "Supplies sellers loaded",
      };
    } catch (error) {
      console.error("Failed to load supplies sellers from API:", error);
      return {
        success: true,
        data: {
          items: [],
          pagination: {
            currentPage: params?.page || 1,
            totalPages: 1,
            pageSize: params?.limit || 10,
            totalItems: 0,
            hasNextPage: false,
            hasPrevPage: false,
          },
        },
        message: "No supplies sellers loaded",
      };
    }
  },

  /**
   * Get Business Profile Details of a Supplies Seller / Store
   * Endpoint: GET /api/Users/GetBusinessProfileDetails?userId={id}
   */
  getSuppliesSellerDetails: async (userId: string): Promise<ApiResponse<Record<string, unknown>>> => {
    return apiClient.get<Record<string, unknown>>(apiConfig.endpoints.users.businessDetails, {
      params: { userId },
    });
  },

  /**
   * Update supplies seller status (Active, Inactive, Blocked)
   * Endpoint: POST /api/Users/UpdateUserStatus
   */
  updateSuppliesSellerStatus: async (
    userId: string,
    status: SellerStatus
  ): Promise<ApiResponse<unknown>> => {
    try {
      const backendStatus = listingsService.mapStatusToBackend(status) || 1;
      return await apiClient.post<unknown>(apiConfig.endpoints.users.updateStatus(), {
        userId,
        status: backendStatus,
      });
    } catch (error: unknown) {
      const err = error as { message?: string };
      return {
        success: false,
        data: null,
        message: err?.message || "فشل تحديث حالة البائع",
      };
    }
  },

  /**
   * Get Products (المنتجات المعروضة)
   * Endpoint: GET /api/Products/GetProducts
   */
  getProducts: async (
    params?: ProductFilterParams
  ): Promise<ApiResponse<PaginatedData<ProductItem>>> => {
    try {
      const page = params?.page || 1;
      const limit = params?.limit || 10;

      const response = await apiClient.get<unknown>("/Products/GetProducts", {
        params: {
          PageNumber: page,
          PageSize: limit,
          Search: params?.search || undefined,
          Category_Id: params?.categoryId || undefined,
          Breed_Id: params?.breedId || undefined,
          UserId: params?.userId || undefined,
          MinPrice: params?.minPrice || undefined,
          MaxPrice: params?.maxPrice || undefined,
          MinAge: params?.minAge || undefined,
          MaxAge: params?.maxAge || undefined,
          IsActive: params?.isActive,
          SortBy: params?.sortBy || undefined,
          SortDirection: params?.sortOrder || undefined,
        },
      });

      let rawList: Record<string, unknown>[] = [];
      let totalPages = 1;
      let totalItems = 0;

      if (response && response.data) {
        if (Array.isArray(response.data)) {
          rawList = response.data as Record<string, unknown>[];
          totalItems = rawList.length;
          totalPages = Math.ceil(totalItems / limit) || 1;
        } else if (typeof response.data === "object") {
          const obj = response.data as Record<string, unknown>;
          if (Array.isArray(obj.items)) rawList = obj.items as Record<string, unknown>[];
          else if (Array.isArray(obj.data)) rawList = obj.data as Record<string, unknown>[];

          if (obj.pagination && typeof obj.pagination === "object") {
            const p = obj.pagination as Record<string, number>;
            totalPages = p.totalPages || 1;
            totalItems = p.total || p.totalItems || rawList.length;
          } else if (obj.totalPages) {
            totalPages = Number(obj.totalPages);
            totalItems = Number(obj.totalCount || obj.total || rawList.length);
          }
        }
      }

      const isPhoneNumber = (val?: unknown): boolean => {
        if (!val || typeof val !== "string") return false;
        const trimmed = val.trim();
        return trimmed.startsWith("+") || /^[0-9\s\-+()]{7,}$/.test(trimmed);
      };

      const parseProductImageUrl = (img?: unknown): string => {
        if (!img) return "";
        let str = "";
        if (typeof img === "object" && img !== null) {
          const o = img as Record<string, unknown>;
          str = String(
            o.image_Name ||
            o.imageName ||
            o.url ||
            o.imageUrl ||
            o.image_Url ||
            o.path ||
            o.imagePath ||
            o.image ||
            o.photo ||
            ""
          ).trim();
        } else if (typeof img === "string") {
          str = img.trim();
        }
        if (!str) return "";
        if (str.startsWith("http://") || str.startsWith("https://") || str.startsWith("data:")) return str;
        const clean = str.replace(/^\/?(img\/)?/, "").replace(/^\/+/, "");
        const imageBase = apiConfig.imageBaseUrl.replace(/\/+$/, "");
        return `${imageBase}/${clean}`;
      };

      const extractProductImages = (item: Record<string, unknown>): string[] => {
        const list: string[] = [];

        // 1. Array candidates (item.images, item.productImages, item.product_Images)
        const rawArray = Array.isArray(item.images)
          ? item.images
          : Array.isArray(item.productImages)
          ? item.productImages
          : Array.isArray(item.product_Images)
          ? item.product_Images
          : [];

        for (const entry of rawArray) {
          const url = parseProductImageUrl(entry);
          if (url && !list.includes(url)) {
            list.push(url);
          }
        }

        // 2. Single image candidates (item.image_Name, item.imageName, item.imageUrl, etc.)
        const single =
          item.image_Name ||
          item.imageName ||
          item.imageUrl ||
          item.image_Url ||
          item.image ||
          item.mainImage ||
          item.main_Image;

        if (single) {
          const url = parseProductImageUrl(single);
          if (url && !list.includes(url)) {
            list.unshift(url);
          }
        }

        return list;
      };

      const extractSeller = (item: Record<string, unknown>) => {
        let sellerName = "";
        let sellerPhone = "";
        const check = (cand: unknown) => {
          if (!cand || typeof cand !== "string") return;
          const s = cand.trim();
          if (!s) return;
          if (isPhoneNumber(s)) {
            if (!sellerPhone) sellerPhone = s;
          } else {
            if (!sellerName) sellerName = s;
          }
        };

        // Check direct owner / user / store fields from backend response
        check(item.owner_Name);
        check(item.ownerName);
        check(item.user_Name);
        check(item.userName);
        check(item.business_Name);
        check(item.businessName);
        check(item.storeName);
        check(item.store_Name);
        check(item.sellerName);
        check(item.seller_Name);
        check(item.fullName);
        check(item.name);

        if (item.phone_Number && typeof item.phone_Number === "string" && !sellerPhone) {
          sellerPhone = String(item.phone_Number).trim();
        }
        if (item.phoneNumber && typeof item.phoneNumber === "string" && !sellerPhone) {
          sellerPhone = String(item.phoneNumber).trim();
        }

        if (item.user && typeof item.user === "object") {
          const u = item.user as Record<string, unknown>;
          check(u.fullName);
          check(u.name);
          check(u.storeName);
          check(u.userName);
          if (u.phoneNumber && typeof u.phoneNumber === "string" && !sellerPhone) {
            sellerPhone = String(u.phoneNumber).trim();
          }
          if (u.phone_Number && typeof u.phone_Number === "string" && !sellerPhone) {
            sellerPhone = String(u.phone_Number).trim();
          }
        }

        if (!sellerName) {
          const uid = item.owner_Id || item.ownerId || item.userId || item.user_Id;
          sellerName = uid ? `بائع #${String(uid).slice(0, 8)}` : "بائع معتمد";
        }
        return { sellerName, sellerPhone: sellerPhone || undefined };
      };

      const items: ProductItem[] = rawList.map((item, index) => {
        const id = (item.id as string | number) ?? (item.productId as string | number) ?? index + 1;
        const name = String(item.name ?? item.title ?? "منتج");
        const description = item.description ? String(item.description) : undefined;
        const price = Number(item.fixed_Price ?? item.price ?? 0);
        const categoryId = item.category_Id ? Number(item.category_Id) : (item.categoryId ? Number(item.categoryId) : undefined);
        const categoryName = item.category_Name ? String(item.category_Name) : (item.category ? String(item.category) : "مستلزمات");
        const breedId = item.breed_Id ? Number(item.breed_Id) : (item.breedId ? Number(item.breedId) : undefined);
        const breedName = item.breed_Name ? String(item.breed_Name) : (item.breed ? String(item.breed) : undefined);
        const sellerId = String(item.owner_Id ?? item.ownerId ?? item.userId ?? item.user_Id ?? "");
        const { sellerName, sellerPhone } = extractSeller(item);
        const age = item.age !== undefined && item.age !== null ? Number(item.age) : undefined;
        const weight = item.wight !== undefined && item.wight !== null ? Number(item.wight) : (item.weight !== undefined && item.weight !== null ? Number(item.weight) : undefined);
        const address = item.address ? String(item.address) : undefined;
        const isActive = item.status === 1 || item.isActive === true || (item.isActive !== false && item.status !== 2);
        const createdAt = item.created_At ? String(item.created_At).split("T")[0] : (item.createdAt ? String(item.createdAt).split("T")[0] : "2026-11-27");
        const images = extractProductImages(item);

        return {
          id,
          name,
          description,
          price,
          categoryId,
          categoryName,
          breedId,
          breedName,
          sellerId: sellerId || undefined,
          sellerName,
          sellerPhone,
          age,
          weight,
          address,
          images,
          isActive,
          createdAt,
        };
      });

      return {
        success: true,
        data: {
          items,
          pagination: {
            currentPage: page,
            totalPages: totalPages || 1,
            pageSize: limit,
            totalItems: totalItems || items.length,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1,
          },
        },
        message: "Products loaded",
      };
    } catch (error) {
      console.error("Failed to load products from API:", error);
      return {
        success: true,
        data: {
          items: [],
          pagination: {
            currentPage: params?.page || 1,
            totalPages: 1,
            pageSize: params?.limit || 10,
            totalItems: 0,
            hasNextPage: false,
            hasPrevPage: false,
          },
        },
        message: "No products loaded",
      };
    }
  },

  /**
   * Get Product details by ID
   * Endpoint: GET /api/Products/GetProductById?id={id}
   */
  getProductById: async (id: string | number): Promise<ApiResponse<ProductItem>> => {
    try {
      const response = await apiClient.get<Record<string, unknown>>("/Products/GetProductById", {
        params: { id },
      });
      const item = (response.data || response) as Record<string, unknown>;

      const isPhoneNumber = (val?: unknown): boolean => {
        if (!val || typeof val !== "string") return false;
        const trimmed = val.trim();
        return trimmed.startsWith("+") || /^[0-9\s\-+()]{7,}$/.test(trimmed);
      };

      const parseProductImageUrl = (img?: unknown): string => {
        if (!img) return "";
        let str = "";
        if (typeof img === "object" && img !== null) {
          const o = img as Record<string, unknown>;
          str = String(
            o.image_Name ||
            o.imageName ||
            o.url ||
            o.imageUrl ||
            o.image_Url ||
            o.path ||
            o.imagePath ||
            o.image ||
            o.photo ||
            ""
          ).trim();
        } else if (typeof img === "string") {
          str = img.trim();
        }
        if (!str) return "";
        if (str.startsWith("http://") || str.startsWith("https://") || str.startsWith("data:")) return str;
        const clean = str.replace(/^\/?(img\/)?/, "").replace(/^\/+/, "");
        const imageBase = apiConfig.imageBaseUrl.replace(/\/+$/, "");
        return `${imageBase}/${clean}`;
      };

      const extractProductImages = (it: Record<string, unknown>): string[] => {
        const list: string[] = [];
        const rawArray = Array.isArray(it.images)
          ? it.images
          : Array.isArray(it.productImages)
          ? it.productImages
          : Array.isArray(it.product_Images)
          ? it.product_Images
          : [];

        for (const entry of rawArray) {
          const url = parseProductImageUrl(entry);
          if (url && !list.includes(url)) {
            list.push(url);
          }
        }

        const single =
          it.image_Name ||
          it.imageName ||
          it.imageUrl ||
          it.image_Url ||
          it.image ||
          it.mainImage ||
          it.main_Image;

        if (single) {
          const url = parseProductImageUrl(single);
          if (url && !list.includes(url)) {
            list.unshift(url);
          }
        }

        return list;
      };

      const extractSeller = (it: Record<string, unknown>) => {
        let sellerName = "";
        let sellerPhone = "";
        const check = (cand: unknown) => {
          if (!cand || typeof cand !== "string") return;
          const s = cand.trim();
          if (!s) return;
          if (isPhoneNumber(s)) {
            if (!sellerPhone) sellerPhone = s;
          } else {
            if (!sellerName) sellerName = s;
          }
        };

        check(it.owner_Name);
        check(it.ownerName);
        check(it.user_Name);
        check(it.userName);
        check(it.business_Name);
        check(it.businessName);
        check(it.storeName);
        check(it.store_Name);
        check(it.sellerName);
        check(it.seller_Name);
        check(it.fullName);
        check(it.name);

        if (it.phone_Number && typeof it.phone_Number === "string" && !sellerPhone) {
          sellerPhone = String(it.phone_Number).trim();
        }
        if (it.phoneNumber && typeof it.phoneNumber === "string" && !sellerPhone) {
          sellerPhone = String(it.phoneNumber).trim();
        }

        if (it.user && typeof it.user === "object") {
          const u = it.user as Record<string, unknown>;
          check(u.fullName);
          check(u.name);
          check(u.storeName);
          check(u.userName);
          if (u.phoneNumber && typeof u.phoneNumber === "string" && !sellerPhone) {
            sellerPhone = String(u.phoneNumber).trim();
          }
          if (u.phone_Number && typeof u.phone_Number === "string" && !sellerPhone) {
            sellerPhone = String(u.phone_Number).trim();
          }
        }

        if (!sellerName) {
          const uid = it.owner_Id || it.ownerId || it.userId || it.user_Id;
          sellerName = uid ? `بائع #${String(uid).slice(0, 8)}` : "بائع معتمد";
        }
        return { sellerName, sellerPhone: sellerPhone || undefined };
      };

      const images = extractProductImages(item);
      const { sellerName, sellerPhone } = extractSeller(item);
      const sellerId = String(item.owner_Id ?? item.ownerId ?? item.userId ?? item.user_Id ?? "");
      const price = Number(item.fixed_Price ?? item.price ?? 0);
      const categoryId = item.category_Id ? Number(item.category_Id) : (item.categoryId ? Number(item.categoryId) : undefined);
      const categoryName = item.category_Name ? String(item.category_Name) : (item.category ? String(item.category) : "مستلزمات");
      const breedId = item.breed_Id ? Number(item.breed_Id) : (item.breedId ? Number(item.breedId) : undefined);
      const breedName = item.breed_Name ? String(item.breed_Name) : (item.breed ? String(item.breed) : undefined);
      const age = item.age !== undefined && item.age !== null ? Number(item.age) : undefined;
      const weight = item.wight !== undefined && item.wight !== null ? Number(item.wight) : (item.weight !== undefined && item.weight !== null ? Number(item.weight) : undefined);
      const address = item.address ? String(item.address) : undefined;
      const isActive = item.status === 1 || item.isActive === true || (item.isActive !== false && item.status !== 2);
      const createdAt = item.created_At ? String(item.created_At).split("T")[0] : (item.createdAt ? String(item.createdAt).split("T")[0] : "2026-11-27");

      const product: ProductItem = {
        id,
        name: String(item.name ?? item.title ?? "منتج"),
        description: item.description ? String(item.description) : undefined,
        price,
        categoryId,
        categoryName,
        breedId,
        breedName,
        sellerId: sellerId || undefined,
        sellerName,
        sellerPhone,
        age,
        weight,
        address,
        images,
        isActive,
        createdAt,
      };

      return {
        success: true,
        data: product,
        message: "Product details loaded",
      };
    } catch (error) {
      console.error("Failed to load product details:", error);
      throw error;
    }
  },

  /**
   * Delete Product
   * Endpoint: POST /api/Products/Delete?id={id}
   */
  deleteProduct: async (id: string | number): Promise<ApiResponse<void>> => {
    try {
      const response = await apiClient.post<void>("/Products/Delete", null, {
        params: { id },
      });
      if (response.success === false) {
        return {
          success: false,
          data: undefined as unknown as void,
          message: response.message || "فشل حذف المنتج",
        };
      }
      return {
        success: true,
        data: undefined as unknown as void,
        message: response.message || "تم حذف المنتج بنجاح",
      };
    } catch (error) {
      console.error("Failed to delete product:", error);
      const err = error as { message?: string };
      return {
        success: false,
        data: undefined as unknown as void,
        message: err?.message || "فشل حذف المنتج",
      };
    }
  },

  /**
   * Delete supplies seller (Setting to Blocked/Inactive)
   * Endpoint: POST /api/Users/UpdateUserStatus
   */
  deleteSuppliesSeller: async (userId: string): Promise<ApiResponse<void>> => {
    try {
      const response = await apiClient.post<unknown>(apiConfig.endpoints.users.updateStatus(), {
        userId,
        status: 4, // Blocked / Suspended
      });
      if (response.success === false) {
        return {
          success: false,
          data: undefined as unknown as void,
          message: response.message || "فشل حظر البائع",
        };
      }
      return {
        success: true,
        data: undefined as unknown as void,
        message: response.message || "Supplies seller removed successfully",
      };
    } catch (error: unknown) {
      const err = error as { message?: string };
      return {
        success: false,
        data: undefined as unknown as void,
        message: err?.message || "فشل حظر البائع",
      };
    }
  },
};
