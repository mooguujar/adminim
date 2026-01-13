import { http } from "@/utils/http";

export type ApiResult<T = any> = {
  code: number;
  message?: string | null;
  data?: T;
  success: boolean;
};

export type PermissionDto = {
  id: number;
  parentId: number;
  permissionName?: string | null;
  permissionCode?: string | null;
  permissionType: number;
  icon?: string | null;
  path?: string | null;
  component?: string | null;
  sort: number;
  status: number;
  children?: PermissionDto[] | null;
};

export type CreatePermissionRequest = {
  parentId: number;
  permissionName?: string | null;
  permissionCode?: string | null;
  permissionType: number;
  icon?: string | null;
  path?: string | null;
  component?: string | null;
  sort?: number | null;
  status?: number | null;
};

export type UpdatePermissionRequest = {
  id: number;
  parentId?: number | null;
  permissionName?: string | null;
  permissionCode?: string | null;
  permissionType?: number | null;
  icon?: string | null;
  path?: string | null;
  component?: string | null;
  sort?: number | null;
  status?: number | null;
};

export type DeletePermissionRequest = {
  id: number;
};

export type InitializePermissionsResponse = {
  addedCount: number;
  message?: string | null;
};

export const getPermissions = () => {
  return http.request<ApiResult<PermissionDto[]>>(
    "get",
    "/api/system/permissions"
  );
};

export const createPermission = (data: CreatePermissionRequest) => {
  return http.request<ApiResult<PermissionDto>>(
    "post",
    "/api/system/permissions",
    { data }
  );
};

export const updatePermission = (id: number, data: UpdatePermissionRequest) => {
  return http.request<ApiResult<PermissionDto>>(
    "put",
    `/api/system/permissions/${id}`,
    { data }
  );
};

export const deletePermission = (id: number, data: DeletePermissionRequest) => {
  return http.request<ApiResult<boolean>>(
    "delete",
    `/api/system/permissions/${id}`,
    { data }
  );
};

export const getUserPermissions = () => {
  return http.request<ApiResult<string[]>>(
    "get",
    "/api/system/permissions/user"
  );
};

export const initializePermissions = () => {
  return http.request<ApiResult<InitializePermissionsResponse>>(
    "post",
    "/api/system/permissions/initialize"
  );
};
