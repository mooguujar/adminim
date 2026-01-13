import { http } from "@/utils/http";

export enum MaterialType {
  All = 0,
  Image = 1,
  File = 2,
  Video = 3,
  Other = 4
}

export const MaterialTypeNames: Record<number, string> = {
  [MaterialType.All]: "全部",
  [MaterialType.Image]: "图片",
  [MaterialType.File]: "文件",
  [MaterialType.Video]: "视频",
  [MaterialType.Other]: "其他"
};

export type MaterialDto = {
  id: number;
  materialName: string;
  materialType: number;
  fileSize: number;
  fileUrl: string;
  fileSuffix: string;
  categoryId?: number;
  productId?: string;
  downloadCount: number;
  createUserId?: number;
  description?: string;
  status?: number;
  createTime: string;
  updateTime?: string;
};

export type MaterialPreviewDto = {
  id: number;
  materialName: string;
  materialType: number;
  materialTypeName: string;
  fileSize: number;
  fileSizeFormatted: string;
  fileUrl: string;
  fileSuffix: string;
  downloadCount: number;
  createTime: string;
};

export type MaterialUploadResultDto = {
  materialId: number;
  materialName: string;
  fileUrl: string;
  fileSize: number;
  materialType: number;
  uploadTime: string;
};

export type MaterialDeleteResultDto = {
  materialId: number;
  deletedTime: string;
};

type ApiResult<T = any> = {
  code: number;
  message: string;
  data: T;
  success: boolean;
};

type MaterialListResult = ApiResult<{
  materials: MaterialDto[];
  total: number;
  pageIndex: number;
  pageSize: number;
}>;

type MaterialDetailResult = ApiResult<MaterialDto>;

type MaterialPreviewResult = ApiResult<MaterialPreviewDto>;

type MaterialUploadResult = ApiResult<MaterialUploadResultDto>;

type MaterialDeleteResult = ApiResult<MaterialDeleteResultDto>;

type PopularMaterialsResult = ApiResult<{
  materials: MaterialDto[];
}>;

type QuickSearchResult = ApiResult<{
  materials: MaterialDto[];
}>;

export const getMaterialList = (params: {
  materialType?: number;
  categoryId?: number;
  productId?: string;
  keyword?: string;
  pageIndex: number;
  pageSize: number;
}) => {
  return http.request<MaterialListResult>("get", "/api/materials", { params });
};

export const getMaterialById = (id: number) => {
  return http.request<MaterialDetailResult>("get", `/api/materials/${id}`);
};

export const getMaterialPreview = (id: number) => {
  return http.request<MaterialPreviewResult>(
    "get",
    `/api/materials/${id}/preview`
  );
};

export const deleteMaterial = (id: number) => {
  return http.request<MaterialDeleteResult>("delete", `/api/materials/${id}`);
};

export const getPopularMaterials = (params?: {
  materialType?: number;
  top?: number;
}) => {
  return http.request<PopularMaterialsResult>("get", "/api/materials/popular", {
    params
  });
};

export const quickSearchMaterials = (params?: {
  materialType?: number;
  keyword?: string;
  limit?: number;
}) => {
  return http.request<QuickSearchResult>("get", "/api/materials/quick-search", {
    params
  });
};

export const recordMaterialUsage = (id: number) => {
  return http.request<ApiResult<null>>(
    "post",
    `/api/materials/${id}/record-usage`
  );
};

export const updateMaterialDescription = (id: number, description: string) => {
  return http.request<ApiResult<null>>(
    "put",
    `/api/materials/${id}/description`,
    {
      data: { description }
    }
  );
};

/** 上传素材 */
export const uploadMaterial = (
  formData: FormData,
  onUploadProgress?: (progressEvent: any) => void
) => {
  return http.request<MaterialUploadResult>("post", "/api/materials/upload", {
    data: formData,
    headers: {
      "Content-Type": "multipart/form-data"
    },
    timeout: 600000,
    onUploadProgress
  });
};

export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

export const getMaterialTypeByExtension = (extension: string): MaterialType => {
  const ext = extension.toLowerCase().replace(".", "");
  const imageExts = ["jpg", "jpeg", "png", "gif", "bmp", "webp", "svg", "ico"];
  const videoExts = ["mp4", "avi", "mov", "wmv", "flv", "mkv", "webm"];
  const fileExts = [
    "pdf",
    "doc",
    "docx",
    "xls",
    "xlsx",
    "ppt",
    "pptx",
    "txt",
    "zip",
    "rar"
  ];

  if (imageExts.includes(ext)) return MaterialType.Image;
  if (fileExts.includes(ext)) return MaterialType.File;
  if (videoExts.includes(ext)) return MaterialType.Video;
  return MaterialType.Other;
};
