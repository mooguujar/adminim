import { http } from "@/utils/http";

// ==================== 通用类型定义 ====================
/** API 响应结果 */
export type ApiResult<T> = {
  code: number;
  message?: string | null;
  data?: T | null;
  success: boolean;
};

// ==================== 用户管理相关类型定义 ====================
/** 用户 DTO */
export type UserDto = {
  id: number;
  username?: string | null;
  deptId?: number | null;
  deptName?: string | null;
  roleIds?: number[] | null;
  status: number;
  lastLoginTime?: string | null;
  createTime?: string | null;
  realName?: string | null;
  phone?: string | null;
  email?: string | null;
  gender?: 0 | 1 | 2;  // 0未知/1男/2女
  avatarUrl?: string | null;
};

/** 创建用户请求 */
export type CreateUserRequest = {
  username?: string | null;
  password?: string | null;
  realName?: string | null;
  phone?: string | null;
  email?: string | null;
  deptId?: number | null;
  roleIds?: number[] | null;
  dailySessionLimit?: number | null;
  welcomeEnabled?: boolean;
  welcomeMessage?: string;
  gender?: 0 | 1 | 2;  // 0未知/1男/2女
  avatarUrl?: string | null;
};

/** 更新用户请求 */
export type UpdateUserRequest = {
  id: number;
  realName?: string | null;
  phone?: string | null;
  email?: string | null;
  deptId?: number | null;
  roleIds?: number[] | null;
  status?: number | null;
  dailySessionLimit?: number | null;
  welcomeEnabled?: boolean;
  welcomeMessage?: string;
  password?: string | null;
  gender?: 0 | 1 | 2;  // 0未知/1男/2女
  avatarUrl?: string | null;
};

/** 删除用户请求 */
export type DeleteUserRequest = {
  id: number;
};

/** 获取用户列表查询参数（根据 swagger） */
export type GetUserListParams = {
  deptId?: number | null;
  keyword?: string | null;
  status?: number | null;
  orderBy?: "realName" | "username" | "createTime" | "lastLoginTime";
  orderDir?: "asc" | "desc";
};

// ==================== 角色管理相关类型定义 ====================
/** 角色 DTO */
export type RoleDto = {
  id: number;
  roleName?: string | null;
  roleCode?: string | null;
  roleDesc?: string | null;
  dataScope?: string | null;
  sort: number;
  createTime: string;
};

/** 创建角色请求 */
export type CreateRoleRequest = {
  roleName?: string | null;
  roleCode?: string | null;
  roleDesc?: string | null;
  dataScope?: string | null;
  sort?: number | null;
};

/** 更新角色请求 */
export type UpdateRoleRequest = {
  id: number;
  roleName?: string | null;
  roleCode?: string | null;
  roleDesc?: string | null;
  dataScope?: string | null;
  sort?: number | null;
};

/** 删除角色请求 */
export type DeleteRoleRequest = {
  id: number;
};

// ==================== 部门管理相关类型定义 ====================
/** 部门 DTO */
export type DeptDto = {
  id: number;
  parentId: number;
  /** 兼容前端旧字段/表格展示 */
  name?: string | null;
  deptName?: string | null;
  deptCode?: string | null;
  sort: number;
  status: number;
  createTime: string;
  children?: DeptDto[];
};

/** 创建部门请求 */
export type CreateDeptRequest = {
  parentId: number;
  deptName?: string | null;
  deptCode?: string | null;
  sort?: number | null;
  status?: number | null;
  remark?: string | null;
  principal?: string | null;
  phone?: string | null;
  email?: string | null;
  managerId?: number | null;
};

/** 更新部门请求 */
export type UpdateDeptRequest = {
  id?: number;
  parentId: number;
  deptName?: string | null;
  deptCode?: string | null;
  sort?: number | null;
  status?: number | null;
  remark?: string | null;
  principal?: string | null;
  phone?: string | null;
  email?: string | null;
  managerId?: number | null;
};

/** 删除部门请求 */
export type DeleteDeptRequest = {
  id: number;
};

// ==================== 接口定义 ====================

/** 获取用户列表 */
export const getUserList = (params?: GetUserListParams) => {
  return http.request<ApiResult<UserDto[]>>("get", "/api/system/users", {
    params
  });
};

/** 获取单个用户 */
export const getUser = (id: number) => {
  return http.request<ApiResult<UserDto>>("get", `/api/system/users/${id}`);
};

/** 创建用户 */
export const createUser = (data: CreateUserRequest) => {
  return http.request<ApiResult<number>>("post", "/api/system/users", { data });
};

/** 更新用户 */
export const updateUser = (id: number, data: UpdateUserRequest) => {
  return http.request<ApiResult<boolean>>(
    "put",
    `/api/system/users/${id}`,
    { data }
  );
};

/** 删除用户 */
export const deleteUser = (id: number) => {
  return http.request<ApiResult<boolean>>("delete", `/api/system/users/${id}`);
};

/** 管理员重置用户密码 */
export const resetPassword = (id: number, data: { newPassword?: string }) => {
  const payload = {
    NewPassword: data.newPassword
  };
  return http.request<ApiResult<boolean>>(
    "put",
    `/api/system/users/${id}/reset-password`,
    { data: payload }
  );
};

/** 获取角色列表 */
export const getRoleList = () => {
  return http.request<ApiResult<RoleDto[]>>("get", "/api/system/roles");
};

/** 获取单个角色 */
export const getRole = (id: number) => {
  return http.request<ApiResult<RoleDto>>("get", `/api/system/roles/${id}`);
};

/** 创建角色 */
export const createRole = (data: CreateRoleRequest) => {
  return http.request<ApiResult<number>>("post", "/api/system/roles", { data });
};

/** 更新角色 */
export const updateRole = (id: number, data: UpdateRoleRequest) => {
  return http.request<ApiResult<RoleDto>>(
    "put",
    `/api/system/roles/${id}`,
    { data }
  );
};

/** 删除角色 */
export const deleteRole = (id: number) => {
  return http.request<ApiResult<boolean>>("delete", `/api/system/roles/${id}`);
};

/** 获取角色权限 */
export const getRolePermissions = (id: number) => {
  return http.request<ApiResult<number[]>>(
    "get",
    `/api/system/roles/${id}/permissions`
  );
};

/** 分配角色权限请求 */
export type AssignRolePermissionsRequest = {
  permissionIds: number[];
};

/** 分配角色权限 */
export const assignRolePermissions = (
  roleId: number,
  data: AssignRolePermissionsRequest
) => {
  return http.request<ApiResult<boolean>>(
    "post",
    `/api/system/roles/${roleId}/permissions`,
    { data }
  );
};

/** 获取部门列表 */
export const getDeptList = () => {
  return http.request<ApiResult<DeptDto[]>>("get", "/api/system/depts");
};

/** 获取单个部门 */
export const getDept = (id: number) => {
  return http.request<ApiResult<DeptDto>>("get", `/api/system/depts/${id}`);
};

/** 创建部门 */
export const createDept = (data: CreateDeptRequest) => {
  return http.request<ApiResult<number>>("post", "/api/system/depts", { data });
};

/** 更新部门 */
export const updateDept = (id: number, data: UpdateDeptRequest) => {
  return http.request<ApiResult<boolean>>(
    "put",
    `/api/system/depts/${id}`,
    { data }
  );
};

/** 删除部门 */
export const deleteDept = (id: number) => {
  return http.request<ApiResult<boolean>>("delete", `/api/system/depts/${id}`);
};

/** 获取客服部门树 */
export const getCustomerServiceDeptTree = () => {
  return http.request<ApiResult<DeptDto[]>>(
    "get",
    "/api/system/depts/customer-service/tree"
  );
};

/** 获取客服中心用户列表 */
export const getCustomerServiceUsers = () => {
  return http.request<ApiResult<UserDto[]>>(
    "get",
    "/api/system/depts/customer-service/users"
  );
};

// ==================== 兼容旧接口（保留用于其他功能） ====================
type Result = {
  success: boolean;
  data?: Array<any>;
};

type ResultTable = {
  success: boolean;
  data?: {
    /** 列表数据 */
    list: Array<any>;
    /** 总条目数 */
    total?: number;
    /** 每页显示条目个数 */
    pageSize?: number;
    /** 当前页数 */
    currentPage?: number;
  };
};

/** 系统管理-用户管理-获取所有角色列表 */
export const getAllRoleList = () => {
  return http.request<Result>("get", "/list-all-role");
};

/** 系统管理-用户管理-根据userId，获取对应角色id列表（userId：用户id） */
export const getRoleIds = (data?: object) => {
  return http.request<Result>("post", "/list-role-ids", { data });
};

/** 获取系统管理-菜单管理列表 */
export const getMenuList = (data?: object) => {
  return http.request<Result>("post", "/menu", { data });
};

/** 获取系统监控-在线用户列表 */
export const getOnlineLogsList = (data?: object) => {
  return http.request<ResultTable>("post", "/online-logs", { data });
};

/** 获取系统监控-登录日志列表 */
export const getLoginLogsList = (data?: object) => {
  return http.request<ResultTable>("post", "/login-logs", { data });
};

/** 获取系统监控-操作日志列表 */
export const getOperationLogsList = (data?: object) => {
  return http.request<ResultTable>("post", "/operation-logs", { data });
};

/** 获取系统监控-系统日志列表 */
export const getSystemLogsList = (data?: object) => {
  return http.request<ResultTable>("post", "/system-logs", { data });
};

/** 获取系统监控-系统日志-根据 id 查日志详情 */
export const getSystemLogsDetail = (data?: object) => {
  return http.request<Result>("post", "/system-logs-detail", { data });
};

/** 获取角色管理-权限-菜单权限 */
export const getRoleMenu = (data?: object) => {
  return http.request<Result>("post", "/role-menu", { data });
};

/** 获取角色管理-权限-菜单权限-根据角色 id 查对应菜单 */
export const getRoleMenuIds = (data?: object) => {
  return http.request<Result>("post", "/role-menu-ids", { data });
};

/** 获取IM客服代理列表 */
export const getAgentList = () => {
  return http.request<Result>("get", "/api/system/im/agents");
};
export type UserResult = {
  success: boolean;
  data: {
    token: string;
    userId: number;
    realName: string;
    expiresIn: number;
    /** 头像 */
    avatar: string;
    /** 用户名 */
    username: string;
    /** 是否首次登录 */
    isFirstLogin?: boolean;
    /** 是否需要强制重置密码 */
    forceResetPassword?: boolean;
  };
  message: string;
};
