import { http } from "@/utils/http";

/** 快捷回复  */
export type QuickReplyDto = {
  id: number;
  replyName: string;
  replyContent: string;
  categoryId: number;
  userId: number;
  channelIds: string;
  sort: number;
  status: number;
  createTime: string;
  creatorName?: string;
  lastEditorName?: string;
  lastEditTime?: string;
};

/** API 类型 */
type ApiResult<T = any> = {
  code: number;
  message: string;
  data: T;
  success: boolean;
};

/** 列表 */
type QuickReplyListResult = ApiResult<{
  items: QuickReplyDto[];
  total: number;
}>;

/** 详情 */
type QuickReplyDetailResult = ApiResult<QuickReplyDto>;

/** 获取快捷回复列表 */
export const getQuickReplyList = (params?: {
  keyword?: string;
  categoryId?: number;
  channelId?: number;
  status?: number;
  page?: number;
  pageSize?: number;
}) => {
  return http.request<QuickReplyListResult>(
    "get",
    "/api/system/quick-replies",
    { params }
  );
};

/** 获取单个快捷回复详情 */
export const getQuickReplyById = (id: number) => {
  return http.request<QuickReplyDetailResult>(
    "get",
    `/api/system/quick-replies/${id}`
  );
};

/** 创建快捷回复 */
export const createQuickReply = (data: {
  replyName: string;
  replyContent: string;
  categoryId: number;
  channelIds: string;
  sort: number;
  status: number;
}) => {
  return http.request<QuickReplyDetailResult>(
    "post",
    "/api/system/quick-replies",
    { data }
  );
};

/** 更新快捷回复 */
export const updateQuickReply = (
  id: number,
  data: {
    replyName: string;
    replyContent: string;
    categoryId: number;
    channelIds: string;
    sort: number;
    status: number;
  }
) => {
  return http.request<QuickReplyDetailResult>(
    "put",
    `/api/system/quick-replies/${id}`,
    { data }
  );
};

/** 删除快捷回复 */
export const deleteQuickReply = (id: number) => {
  return http.request<ApiResult<string>>(
    "delete",
    `/api/system/quick-replies/${id}`
  );
};

/** 更新快捷回复状态 */
export const updateQuickReplyStatus = (id: number, status: number) => {
  return http.request<ApiResult<string>>(
    "put",
    `/api/system/quick-replies/${id}/status`,
    {
      data: { status }
    }
  );
};

/** 快捷回复使用次数上报 */
export const reportQuickReplyUsage = (id: number) => {
  return http.request<ApiResult<string>>(
    "post",
    `/api/system/quick-replies/${id}/usage`
  );
};

/** 批量删除  */
export const batchDeleteQuickReply = (ids: number[]) => {
  return http.request<ApiResult<string>>(
    "post",
    "/api/system/quick-replies/batch-delete",
    {
      data: { ids }
    }
  );
};

/** 批量移动  */
export const batchMoveQuickReply = (
  ids: number[],
  targetCategoryId: number
) => {
  return http.request<ApiResult<string>>(
    "put",
    "/api/system/quick-replies/batch-move",
    {
      data: { ids, targetCategoryId }
    }
  );
};

/** 快捷 分类   */

/** 分类项类型 */
export type QuickReplyCategoryDto = {
  id: number;
  parentId: number;
  level: number;
  categoryName: string;
  description: string;
  sort: number;
  status: number;
  createTime: string;
  children?: QuickReplyCategoryDto[];
};

/** 分类列表返回类型 */
type CategoryListResult = ApiResult<QuickReplyCategoryDto[]>;

/**  详情返回类型 */
type CategoryDetailResult = ApiResult<QuickReplyCategoryDto>;

// /** 查询快捷回复分类列表  已废弃 */
// export const getCategoryList = (params?: {
//   status?: number;
//   level?: number;
//   parentId?: number;
// }) => {
//   return http.request<CategoryListResult>("get", "/api/system/quick-reply-categories", { params });
// };

export const createCategory = (data: {
  categoryName: string;
  parentId?: number;
  level?: number;
  description?: string;
  sort?: number;
  status?: number;
}) => {
  return http.request<CategoryDetailResult>(
    "post",
    "/api/system/quick-reply-categories",
    { data }
  );
};

export const updateCategory = (
  id: number,
  data: {
    categoryName?: string;
    description?: string;
    sort?: number;
    status?: number;
  }
) => {
  return http.request<CategoryDetailResult>(
    "put",
    `/api/system/quick-reply-categories/${id}`,
    { data }
  );
};

export const deleteCategory = (id: number) => {
  return http.request<ApiResult<string>>(
    "delete",
    `/api/system/quick-reply-categories/${id}`
  );
};

export const getCategoryTree = (params?: {
  status?: number;
  level?: number;
  parentId?: number;
}) => {
  return http.request<CategoryListResult>(
    "get",
    "/api/system/quick-reply-categories/tree",
    { params }
  );
};

/** 新增三级分类节点 */
export const createCategoryNode = (data: {
  categoryName: string;
  parentId?: number;
  level?: number;
  description?: string;
  sort?: number;
  status?: number;
}) => {
  return http.request<CategoryDetailResult>(
    "post",
    "/api/system/quick-reply-categories/tree",
    { data }
  );
};

/** 更新三级分类节点 */
export const updateCategoryNode = (
  id: number,
  data: {
    categoryName?: string;
    parentId?: number;
    level?: number;
    description?: string;
    sort?: number;
    status?: number;
  }
) => {
  return http.request<CategoryDetailResult>(
    "put",
    `/api/system/quick-reply-categories/tree/${id}`,
    { data }
  );
};

/** 删除三级分类节点 */
export const deleteCategoryNode = (id: number) => {
  return http.request<ApiResult<string>>(
    "delete",
    `/api/system/quick-reply-categories/tree/${id}`
  );
};

export type ImportResult = {
  total: number;
  success: number;
  failed: number;
  errors: string[];
};

export const downloadImportTemplate = () => {
  return http.request<Blob>(
    "get",
    "/api/system/quick-replies/import-template",
    {
      responseType: "blob"
    }
  );
};

export const importQuickReplies = (parentId: number, file: File) => {
  const formData = new FormData();
  formData.append("file", file);
  return http.request<ApiResult<ImportResult>>(
    "post",
    `/api/system/quick-replies/level2/${parentId}/import`,
    {
      data: formData,
      headers: {
        "Content-Type": "multipart/form-data"
      }
    }
  );
};

/** 导出快捷回复（按二级分类） */
export const exportQuickReplies = (parentId: number) => {
  return http.request<Blob>(
    "get",
    `/api/system/quick-replies/level2/${parentId}/export`,
    {
      responseType: "blob"
    }
  );
};
