import { http } from "@/utils/http";

// ==================== 通用类型定义 ====================
/** API 响应结果 */
export type ApiResult<T> = {
  code: number;
  message?: string | null;
  data?: T | null;
  success: boolean;
};

// ==================== 登录日志相关类型定义 ====================
/** 登录日志 DTO */
export type LoginLogDto = {
  id: number;
  userId: number;
  username: string;
  realName?: string | null;
  loginIp: string;
  loginLocation?: string | null;
  loginTime: string;
  logoutTime?: string | null;
  status: string;
  failureReason?: string | null;
  userAgent?: string | null;
  deviceType?: string | null;
  browser?: string | null;
  os?: string | null;
  timezone?: string | null;
};

/** 获取登录日志请求参数 */
export type GetLoginLogsRequest = {
  keyword?: string | null;
  userId?: number | null;
  status?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  timezone?: string | null;
  ipAddress?: string | null;
  pageIndex: number;
  pageSize: number;
};

/** 获取登录日志响应 */
export type GetLoginLogsResponse = {
  logs: LoginLogDto[];
  total: number;
  pageIndex: number;
  pageSize: number;
};

// ==================== 在线日志相关类型定义 ====================
/** 在线日志 DTO */
export type OnlineLogDto = {
  id: number;
  userId: number;
  username: string;
  realName?: string | null;
  loginIp: string;
  loginLocation?: string | null;
  loginTime: string;
  lastActiveTime: string;
  logoutTime?: string | null;
  duration: number;
  status: string;
  deviceType?: string | null;
  browser?: string | null;
  os?: string | null;
  timezone?: string | null;
};

/** 获取在线日志请求参数 */
export type GetOnlineLogsRequest = {
  keyword?: string | null;
  userId?: number | null;
  status?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  timezone?: string | null;
  ipAddress?: string | null;
  pageIndex: number;
  pageSize: number;
};

/** 获取在线日志响应 */
export type GetOnlineLogsResponse = {
  logs: OnlineLogDto[];
  total: number;
  pageIndex: number;
  pageSize: number;
};

// ==================== 操作日志相关类型定义 ====================
/** 操作日志 DTO */
export type OperationLogDto = {
  id: number;
  userId?: number | null;
  username?: string | null;
  operationType: string;
  operationModule: string;
  operationDesc: string;
  requestMethod: string;
  requestUrl: string;
  requestParams?: string | null;
  responseStatus: number;
  responseTime: number;
  ip: string;
  location?: string | null;
  userAgent?: string | null;
  createTime: string;
  status: string;
  errorMsg?: string | null;
  deviceType?: string | null;
  timezone?: string | null;
};

/** 获取操作日志请求参数 */
export type GetOperationLogsRequest = {
  keyword?: string | null;
  userId?: number | null;
  module?: string | null;
  operationType?: string | null;
  status?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  timezone?: string | null;
  ipAddress?: string | null;
  pageIndex: number;
  pageSize: number;
};

/** 获取操作日志响应 */
export type GetOperationLogsResponse = {
  logs: OperationLogDto[];
  total: number;
  pageIndex: number;
  pageSize: number;
};

// ==================== 日志管理 API ====================
/** 获取登录日志列表 */
export const getLoginLogs = (params: GetLoginLogsRequest) => {
  return http.request<ApiResult<GetLoginLogsResponse>>(
    "get",
    "/api/system/logs/login",
    { params }
  );
};

/** 获取在线日志列表 */
export const getOnlineLogs = (params: GetOnlineLogsRequest) => {
  return http.request<ApiResult<GetOnlineLogsResponse>>(
    "get",
    "/api/system/logs/online",
    { params }
  );
};

/** 获取操作日志列表 */
export const getOperationLogs = (params: GetOperationLogsRequest) => {
  return http.request<ApiResult<GetOperationLogsResponse>>(
    "get",
    "/api/system/logs/operation",
    { params }
  );
};

/** 获取操作模块下拉选项（swagger: List<string>） */
export const getOperationModules = () => {
  return http.request<ApiResult<string[]>>(
    "get",
    "/api/system/logs/operation/modules"
  );
};

// ==================== 客户分配记录日志相关类型定义 ====================
/** 客户分配记录日志 DTO */
export type ServiceLogDto = {
  id: number;
  sessionId?: number | null;
  customerId?: number | null;
  customerName?: string | null;
  actionType: string;
  assignMode?: string | null;
  result: string;
  reason?: string | null;
  operatorUserId?: number | null;
  operatorName?: string | null;
  fromUserId?: number | null;
  fromUserName?: string | null;
  toUserId?: number | null;
  toUserName?: string | null;
  deptId?: number | null;
  deptName?: string | null;
  createTime: string;
};

/** 获取客户分配记录日志请求参数 */
export type GetServiceLogsRequest = {
  userName?: string | null;
  customerName?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  pageIndex: number;
  pageSize: number;
};

/** 获取客户分配记录日志响应 */
export type GetServiceLogsResponse = {
  logs: ServiceLogDto[];
  total: number;
  pageIndex: number;
  pageSize: number;
};

/** 获取客户分配记录日志列表 */
export const getServiceLogs = (params: GetServiceLogsRequest) => {
  return http.request<ApiResult<GetServiceLogsResponse>>(
    "get",
    "/api/system/logs/service",
    { params }
  );
};