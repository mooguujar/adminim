import { http } from "@/utils/http";

/** 标签 */
export type TagDto = {
  id: number;
  tagName: string;
  tagColor: string;
  tagType?: string;
  tagTypeId?: number | null;
  tagCategory: string;
  description: string;
  sort: number;
  status: number;
  usageCount: number;
  createTime: string;
};

/** 标签分类 */
export type TagCategoryDto = {
  category: string;
  categoryName: string;
  description: string;
  tagCount: number;
};

/** API 类型 */
type ApiResult<T = any> = {
  code: number;
  message: string;
  data: T;
  success: boolean;
};

/** 标签列表 */
type TagListResult = ApiResult<{
  items: TagDto[];
  total: number;
}>;

/** 标签详情 */
type TagDetailResult = ApiResult<TagDto>;

/** 标签分类列表 */
type TagCategoriesResult = ApiResult<{
  categories: TagCategoryDto[];
}>;

/** 标签类型 */
export type TagTypeDto = {
  id: number;
  name: string;
  description?: string;
  status?: number;
  sort?: number;
};

/** 获取标签列表 */
export const getTagList = (params?: {
  Scope?: string;
  category?: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
}) => {
  return http.request<TagListResult>("get", "/api/system/customer-tags", {
    params
  });
};

/** 获取单个标签详情 */
export const getTagById = (id: number) => {
  return http.request<TagDetailResult>(
    "get",
    `/api/system/customer-tags/${id}`
  );
};

/** 创建标签 */
export const createTag = (data: {
  tagName: string;
  tagColor: string;
  tagTypeId?: number | null;
  tagCategory: string;
  description: string;
  sort: number;
}) => {
  return http.request<TagDetailResult>("post", "/api/system/customer-tags", {
    data
  });
};

/** 更新标签 */
export const updateTag = (
  id: number,
  data: {
    id: number;
    tagName: string;
    tagColor: string;
    tagTypeId?: number | null;
    tagCategory: string;
    description: string;
    sort: number;
    status: number;
  }
) => {
  return http.request<TagDetailResult>(
    "put",
    `/api/system/customer-tags/${id}`,
    { data }
  );
};

/** 删除标签 */
export const deleteTag = (id: number) => {
  return http.request<ApiResult<string>>(
    "delete",
    `/api/system/customer-tags/${id}`
  );
};

/** 获取标签分类列表 */
export const getTagCategories = () => {
  return http.request<TagCategoriesResult>(
    "get",
    "/api/system/customer-tags/categories"
  );
};

/** 获取标签类型列表 */
export const getTagTypes = () => {
  return http.request<ApiResult<TagTypeDto[]>>(
    "get",
    "/api/system/customer-tags/types"
  );
};

/** 获取标签统计 */
export const getTagStats = (params?: { category?: string; topN?: number }) => {
  return http.request<ApiResult<any>>(
    "get",
    "/api/system/customer-tags/stats",
    { params }
  );
};

/** 创建标签类型 */
export const createTagType = (data: {
  name: string;
  description?: string;
  status?: number;
  sort?: number;
}) => {
  return http.request<ApiResult<TagTypeDto>>(
    "post",
    "/api/system/customer-tags/types",
    { data }
  );
};

/** 更新标签类型 */
export const updateTagType = (
  id: number,
  data: {
    name: string;
    description?: string;
    status?: number;
    sort?: number;
  }
) => {
  return http.request<ApiResult<TagTypeDto>>(
    "put",
    `/api/system/customer-tags/types/${id}`,
    { data }
  );
};

/** 删除标签类型 */
export const deleteTagType = (id: number) => {
  return http.request<ApiResult<any>>(
    "delete",
    `/api/system/customer-tags/types/${id}`
  );
};
