import { apiClient } from "@/core/services/apiClient";
import { apiConfig } from "@/config/api.config";
import { ApiResponse } from "@/types/api";
import {
  CategoryItem,
  CategoryFilterTabItem,
  CategoryFilterParams,
  CategoryFormData,
  CategoriesPaginationResponse,
  BreedItem,
  BreedFilterParams,
  BreedsPaginationResponse,
} from "./types";

export const categoryFilterTabs: CategoryFilterTabItem[] = [
  { id: "all", label: "كل التصنيفات" },
  { id: "livestock", label: "المواشي" },
  { id: "supplies", label: "المستلزمات" },
];

/**
 * Normalize category icon path returned by the API into a displayable URL.
 */
export const parseCategoryIconUrl = (icon?: unknown): string => {
  if (!icon) return "";
  let str = "";
  if (typeof icon === "object" && icon !== null) {
    const o = icon as Record<string, unknown>;
    str = String(o.icon || o.icon_Name || o.iconUrl || o.url || o.path || o.image || "");
  } else if (typeof icon === "string") {
    str = icon;
  }
  if (!str || str === "null" || str === "undefined") return "";
  if (str.startsWith("data:") || str.startsWith("blob:")) return str;
  if (str.startsWith("http://") || str.startsWith("https://")) return str;
  const cleanName = str.replace(/^\/?(img\/)?/, "").replace(/^\//, "");
  return `${apiConfig.imageBaseUrl.replace(/\/$/, "")}/${cleanName}`;
};

class CategoriesService {
  private buildCategoryFormData(data: CategoryFormData): FormData {
    const formData = new FormData();
    formData.append("Category_Name", data.name.trim());
    formData.append("Category_Type", String(data.type === "supplies" ? 2 : 1));
    formData.append("Description", (data.description || "").trim());
    if (data.iconFile) {
      formData.append("Icon", data.iconFile);
    }
    return formData;
  }
  async getFilterTabs(): Promise<ApiResponse<CategoryFilterTabItem[]>> {
    return {
      success: true,
      data: categoryFilterTabs,
      message: "Category filter tabs loaded",
    };
  }

  /**
   * Get Categories paginated list
   * Endpoint: GET /api/Categories/GetAll
   */
  async getCategories(
    params: CategoryFilterParams = {}
  ): Promise<ApiResponse<CategoriesPaginationResponse>> {
    try {
      const page = params.page || 1;
      const limit = params.limit || 10;

      const queryParams: Record<string, string | number | boolean | undefined> = {
        PageNumber: page,
        PageSize: limit,
        Search: params.search || undefined,
        SortBy: params.sortBy || undefined,
        SortDirection: params.sortOrder || undefined,
      };

      const response = await apiClient.get<unknown>(apiConfig.endpoints.categories.list, {
        params: queryParams,
      });

      let rawList: Record<string, unknown>[] = [];
      let totalPages = 1;
      let total = 0;

      if (response && response.data) {
        if (Array.isArray(response.data)) {
          rawList = response.data as Record<string, unknown>[];
          total = rawList.length;
          totalPages = Math.ceil(total / limit) || 1;
        } else if (typeof response.data === "object") {
          const obj = response.data as Record<string, unknown>;
          if (Array.isArray(obj.items)) rawList = obj.items as Record<string, unknown>[];
          else if (Array.isArray(obj.data)) rawList = obj.data as Record<string, unknown>[];

          if (obj.pagination && typeof obj.pagination === "object") {
            const p = obj.pagination as Record<string, number>;
            totalPages = p.totalPages || 1;
            total = p.total || p.totalItems || rawList.length;
          } else if (obj.totalPages) {
            totalPages = Number(obj.totalPages);
            total = Number(obj.totalCount || obj.total || rawList.length);
          }
        }
      }

      let items: CategoryItem[] = rawList.map((item, index) => {
        const id = String(item.id ?? item.categoryId ?? `cat-${index + 1}`);
        const name = String(item.category_Name ?? item.name ?? item.title ?? "تصنيف");
        const description = String(item.description ?? "");
        const catTypeNum = item.category_Type;
        const type = catTypeNum === 2 || item.type === "supplies" ? "supplies" : "livestock";
        const typeLabel = type === "supplies" ? "مستلزمات" : "مواشي";
        const itemsCount = Number(item.productsCount ?? item.itemsCount ?? 0);
        const createdAt = item.createdAt ? String(item.createdAt) : undefined;
        const iconUrl =
          parseCategoryIconUrl(
            item.icon ?? item.icon_Name ?? item.iconName ?? item.iconUrl ?? item.icon_Url ?? item.image
          ) || undefined;

        return {
          id,
          name,
          description,
          type,
          typeLabel,
          itemsCount,
          iconUrl,
          createdAt,
        };
      });

      // Filter by type tab locally if needed
      if (params.typeTab && params.typeTab !== "all") {
        items = items.filter((c) => c.type === params.typeTab);
      }

      return {
        success: true,
        data: {
          items,
          pagination: {
            total: total || items.length,
            page,
            limit,
            totalPages: totalPages || 1,
          },
        },
        message: "Categories loaded",
      };
    } catch (error) {
      console.error("Failed to load categories from API:", error);
      return {
        success: true,
        data: {
          items: [],
          pagination: {
            total: 0,
            page: params.page || 1,
            limit: params.limit || 10,
            totalPages: 1,
          },
        },
        message: "No categories loaded",
      };
    }
  }

  /**
   * Create a new category
   * Endpoint: POST /api/Categories/Create (multipart/form-data)
   */
  async createCategory(data: CategoryFormData): Promise<ApiResponse<CategoryItem>> {
    try {
      const formData = this.buildCategoryFormData(data);

      const response = await apiClient.post<Record<string, unknown>>(
        apiConfig.endpoints.categories.create,
        formData
      );

      if (!response.success) {
        return {
          success: false,
          data: null as unknown as CategoryItem,
          message: response.message || "فشل إنشاء التصنيف",
        };
      }

      const resData = (response.data && typeof response.data === "object"
        ? response.data
        : response) as Record<string, unknown>;
      const newItem: CategoryItem = {
        id: String(resData.id ?? resData.categoryId ?? `cat-${Date.now()}`),
        name: String(resData.category_Name ?? resData.name ?? data.name),
        description: String(resData.description ?? data.description ?? ""),
        type: (resData.category_Type === 2 || data.type === "supplies") ? "supplies" : "livestock",
        typeLabel: (resData.category_Type === 2 || data.type === "supplies") ? "مستلزمات" : "مواشي",
        itemsCount: Number(resData.productsCount ?? resData.itemsCount ?? 0),
        iconUrl:
          parseCategoryIconUrl(resData.icon ?? resData.icon_Name ?? resData.iconUrl) ||
          data.iconUrl ||
          undefined,
        createdAt: resData.createdAt ? String(resData.createdAt) : new Date().toISOString().split("T")[0],
      };

      return {
        success: true,
        data: newItem,
        message: response.message || "تم إنشاء التصنيف بنجاح",
      };
    } catch (error) {
      console.error("Failed to create category:", error);
      const msg = error instanceof Error ? error.message : "فشل إنشاء التصنيف";
      return {
        success: false,
        data: null as unknown as CategoryItem,
        message: msg,
      };
    }
  }

  /**
   * Update category
   * Endpoint: POST /api/Categories/Update?id={id} (multipart/form-data)
   */
  async updateCategory(id: string, data: CategoryFormData): Promise<ApiResponse<CategoryItem>> {
    try {
      const formData = this.buildCategoryFormData(data);

      const response = await apiClient.post<Record<string, unknown>>(
        apiConfig.endpoints.categories.update,
        formData,
        {
          params: { id },
        }
      );

      if (!response.success) {
        return {
          success: false,
          data: null as unknown as CategoryItem,
          message: response.message || "فشل تحديث التصنيف",
        };
      }

      const resData = (response.data && typeof response.data === "object"
        ? response.data
        : response) as Record<string, unknown>;

      const updatedItem: CategoryItem = {
        id,
        name: data.name,
        description: data.description,
        type: data.type,
        typeLabel: data.type === "supplies" ? "مستلزمات" : "مواشي",
        itemsCount: 0,
        iconUrl:
          parseCategoryIconUrl(resData.icon ?? resData.icon_Name ?? resData.iconUrl) ||
          data.iconUrl ||
          undefined,
      };

      return {
        success: true,
        data: updatedItem,
        message: response.message || "تم تحديث التصنيف بنجاح",
      };
    } catch (error) {
      console.error("Failed to update category:", error);
      const msg = error instanceof Error ? error.message : "فشل تحديث التصنيف";
      return {
        success: false,
        data: null as unknown as CategoryItem,
        message: msg,
      };
    }
  }

  /**
   * Delete category
   * Endpoint: POST /api/Categories/Delete?id={id}
   */
  async deleteCategory(id: string): Promise<ApiResponse<void>> {
    try {
      const response = await apiClient.post<void>(apiConfig.endpoints.categories.delete, null, {
        params: { id },
      });
      if (response.success === false) {
        return {
          success: false,
          data: undefined as unknown as void,
          message: response.message || "فشل حذف التصنيف",
        };
      }
      return {
        success: true,
        data: undefined as unknown as void,
        message: response.message || "تم حذف التصنيف بنجاح",
      };
    } catch (error) {
      console.error("Failed to delete category:", error);
      const err = error as { message?: string };
      return {
        success: false,
        data: undefined as unknown as void,
        message: err?.message || "فشل حذف التصنيف",
      };
    }
  }

  /**
   * Get Breeds list (سلالات الأغنام)
   * Endpoint: GET /api/Breeds/GetAll
   */
  async getBreeds(params: BreedFilterParams = {}): Promise<ApiResponse<BreedsPaginationResponse>> {
    try {
      const page = params.page || 1;
      const limit = params.limit || 10;

      const response = await apiClient.get<unknown>(apiConfig.endpoints.breeds.list, {
        params: {
          PageNumber: page,
          PageSize: limit,
          Search: params.search || undefined,
          SortBy: params.sortBy || undefined,
          SortDirection: params.sortOrder || undefined,
        },
      });

      let rawList: Record<string, unknown>[] = [];
      let totalPages = 1;
      let total = 0;

      if (response && response.data) {
        if (Array.isArray(response.data)) {
          rawList = response.data as Record<string, unknown>[];
          total = rawList.length;
          totalPages = Math.ceil(total / limit) || 1;
        } else if (typeof response.data === "object") {
          const obj = response.data as Record<string, unknown>;
          if (Array.isArray(obj.items)) rawList = obj.items as Record<string, unknown>[];
          else if (Array.isArray(obj.data)) rawList = obj.data as Record<string, unknown>[];

          if (obj.pagination && typeof obj.pagination === "object") {
            const p = obj.pagination as Record<string, number>;
            totalPages = p.totalPages || 1;
            total = p.total || p.totalItems || rawList.length;
          } else if (obj.totalPages) {
            totalPages = Number(obj.totalPages);
            total = Number(obj.totalCount || obj.total || rawList.length);
          }
        }
      }

      const items: BreedItem[] = rawList.map((item, index) => ({
        id: (item.id as string | number) ?? (item.breed_Id as string | number) ?? index + 1,
        name: String(item.breed_Name ?? item.name ?? "سلالة"),
        horsesCount: Number(item.horsesCount ?? item.productsCount ?? 0),
        createdAt: item.createdAt ? String(item.createdAt) : undefined,
      }));

      return {
        success: true,
        data: {
          items,
          pagination: {
            total: total || items.length,
            page,
            limit,
            totalPages: totalPages || 1,
          },
        },
        message: "Breeds loaded",
      };
    } catch (error) {
      console.error("Failed to load breeds from API:", error);
      return {
        success: true,
        data: {
          items: [],
          pagination: {
            total: 0,
            page: 1,
            limit: 10,
            totalPages: 1,
          },
        },
        message: "No breeds loaded",
      };
    }
  }

  /**
   * Create Breed
   * Endpoint: POST /api/Breeds/Create
   */
  async createBreed(name: string): Promise<ApiResponse<BreedItem>> {
    try {
      const response = await apiClient.post<Record<string, unknown>>(apiConfig.endpoints.breeds.create, {
        breed_Name: name,
      });
      if (response.success === false) {
        return {
          success: false,
          data: null as unknown as BreedItem,
          message: response.message || "فشل إضافة السلالة",
        };
      }
      const resData = (response.data || response) as Record<string, unknown>;
      return {
        success: true,
        data: {
          id: String(resData.id ?? Date.now()),
          name,
          horsesCount: 0,
        },
        message: response.message || "تم إضافة السلالة بنجاح",
      };
    } catch (error) {
      console.error("Failed to create breed:", error);
      const err = error as { message?: string };
      return {
        success: false,
        data: null as unknown as BreedItem,
        message: err?.message || "فشل إضافة السلالة",
      };
    }
  }

  /**
   * Update Breed
   * Endpoint: POST /api/Breeds/Update?id={id}
   */
  async updateBreed(id: string | number, name: string): Promise<ApiResponse<BreedItem>> {
    try {
      const response = await apiClient.post<Record<string, unknown>>(
        apiConfig.endpoints.breeds.update,
        { breed_Name: name },
        { params: { id } }
      );
      if (response.success === false) {
        return {
          success: false,
          data: null as unknown as BreedItem,
          message: response.message || "فشل تعديل السلالة",
        };
      }
      return {
        success: true,
        data: { id, name },
        message: response.message || "تم تعديل السلالة بنجاح",
      };
    } catch (error) {
      console.error("Failed to update breed:", error);
      const err = error as { message?: string };
      return {
        success: false,
        data: null as unknown as BreedItem,
        message: err?.message || "فشل تعديل السلالة",
      };
    }
  }

  /**
   * Delete Breed
   * Endpoint: POST /api/Breeds/Delete?id={id}
   */
  async deleteBreed(id: string | number): Promise<ApiResponse<void>> {
    try {
      const response = await apiClient.post<void>(apiConfig.endpoints.breeds.delete, null, {
        params: { id },
      });
      if (response.success === false) {
        return {
          success: false,
          data: undefined as unknown as void,
          message: response.message || "فشل حذف السلالة",
        };
      }
      return {
        success: true,
        data: undefined as unknown as void,
        message: response.message || "تم حذف السلالة بنجاح",
      };
    } catch (error) {
      console.error("Failed to delete breed:", error);
      const err = error as { message?: string };
      return {
        success: false,
        data: undefined as unknown as void,
        message: err?.message || "فشل حذف السلالة",
      };
    }
  }
}

export const categoriesService = new CategoriesService();
