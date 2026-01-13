import { http } from "@/utils/http";

// ==================== 通用类型定义 ====================
/** API 响应结果 */
export type ApiResult<T> = {
  code: number;
  message?: string | null;
  data?: T | null;
  success: boolean;
};

// ==================== 插件配置相关类型定义 ====================

/** 插件配置详情 DTO */
export type PluginConfigDetailDto = {
  id: number;
  pluginName: string;
  pluginCode: string;
  status: number;
  themeColor: string;
  merchantLogoUrl?: string | null;
  robotAvatarUrl?: string | null;
  chatWindowTitle: string;
  onlineSubtitle?: string | null;
  offlineSubtitle?: string | null;
  showSubtitle: number;
  showAnnouncement: number;
  announcementContent?: string | null;
  announcementColor?: string | null;
  announcementLink?: string | null;
  mobileDisplayMode: number;
  language: string;
  position: string;
  enableIconCollapse: number;
  separatePcMobile: number;
  pcIconSize: string;
  pcBottomDistance: number;
  mobileIconSize: string;
  mobileBottomDistance: number;
  customIconUrl?: string | null;
  customIconSelectedUrl?: string | null;
};

/** 插件配置列表项 DTO */
export type PluginConfigDto = {
  id: number;
  pluginName: string;
  pluginCode: string;
  themeColor: string;
  chatWindowTitle: string;
  status: number;
  deptId?: number | null;
  receptionistUserIds: number[];
  createTime: string;
  updateTime?: string | null;
};

/** 创建插件配置请求 */
export type CreatePluginConfigRequest = {
  pluginName?: string | null;
  pluginCode?: string | null;
  status?: number | null;
  themeColor?: string | null;
  merchantLogoUrl?: string | null;
  robotAvatarUrl?: string | null;
  chatWindowTitle?: string | null;
  onlineSubtitle?: string | null;
  offlineSubtitle?: string | null;
  showSubtitle?: number | null;
  showAnnouncement?: number | null;
  announcementContent?: string | null;
  announcementColor?: string | null;
  announcementLink?: string | null;
  mobileDisplayMode?: number | null;
  language?: string | null;
  position?: string | null;
  enableIconCollapse?: number | null;
  separatePcMobile?: number | null;
  pcIconSize?: string | null;
  pcBottomDistance?: number | null;
  mobileIconSize?: string | null;
  mobileBottomDistance?: number | null;
  customIconUrl?: string | null;
  customIconSelectedUrl?: string | null;
};

/** 更新插件配置请求 */
export type UpdatePluginConfigRequest = CreatePluginConfigRequest;

/** 获取插件配置列表响应 */
export type GetPluginConfigsResponse = {
  items: PluginConfigDto[];
  total: number;
  pageIndex: number;
  pageSize: number;
  totalPages: number;
};

/** 获取插件配置列表查询参数 */
export type GetPluginConfigsParams = {
  pageIndex: number;
  pageSize: number;
  keyword?: string | null;
};

// ==================== 精简版插件配置相关类型定义 ====================

/** 精简版插件配置 DTO */
export type SimplePluginConfigDto = {
  id: number;
  pluginName: string;
  pluginCode: string;
  siteUrl?: string | null;
  bindType: string;
  deptId?: number | null;
  deptIds?: number[] | null;
  receptionistUserIds?: number[] | null;
  status: number;
  createTime: string;
  displayName?: string | null;
  triggerType?: string | null;
  position?: string | null;
  iconType?: string | null;
  customIconUrl?: string | null;
  welcomeText?: string | null;
  /** camelCase（当前前端使用） */
  sessionIdleMinutes?: number | null;
  /** PascalCase（兼容部分后端/旧字段） */
  SessionIdleMinutes?: number | null;
  /** 历史会话显示开关（1 开启 / 0 关闭） */
  historyDisplay?: 0 | 1 | null;
};

/** 创建/更新精简版插件配置请求 */
export type SimplePluginConfigUpsertRequest = {
  pluginName: string;
  siteUrl?: string | null;
  bindType: string;
  deptId?: number | null;
  deptIds?: number[] | null;
  receptionistUserIds?: number[] | null;
  status?: number | null;
  displayName?: string | null;
  triggerType?: string | null;
  position?: string | null;
  iconType?: string | null;
  customIconUrl?: string | null;
  welcomeText?: string | null;
  sessionIdleMinutes?: number | null;
  historyDisplay?: 0 | 1 | null;
};

/** 插件 UI 配置 DTO */
export type SimplePluginUiConfigDto = {
  id: number;
  pluginCode: string;
  displayName?: string | null;
  triggerType?: string | null;
  position?: string | null;
  iconType?: string | null;
  customIconUrl?: string | null;
  welcomeText?: string | null;
  siteUrl?: string | null;
};

/** 获取精简版插件配置列表响应 */
export type GetSimplePluginConfigsResponse = {
  items: SimplePluginConfigDto[];
  total: number;
  pageIndex: number;
  pageSize: number;
  totalPages?: number; // Swagger definition didn't explicitly show totalPages in SharedCommonPagedResultOfSimplePluginConfigDto but typically it's there or calculated. The swagger snippet showed items, total, pageIndex, pageSize. I'll make it optional or omit if not in swagger.
};

/** 获取精简版插件配置列表查询参数 */
export type GetSimplePluginConfigsParams = {
  pageIndex: number;
  pageSize: number;
  keyword?: string | null;
  bindType?: string | null;
  status?: number | null;
};

// ==================== API 接口定义 ====================

/** 获取插件配置列表 */
export const getPluginConfigs = (params: GetPluginConfigsParams) => {
  return http.request<ApiResult<GetPluginConfigsResponse>>(
    "get",
    "/api/plugins",
    { params }
  );
};

/** 创建插件配置 */
export const createPluginConfig = (data: CreatePluginConfigRequest) => {
  return http.request<ApiResult<PluginConfigDetailDto>>(
    "post",
    "/api/plugins",
    { data }
  );
};

/** 更新插件配置 */
export const updatePluginConfig = (
  id: number,
  data: UpdatePluginConfigRequest
) => {
  return http.request<ApiResult<PluginConfigDetailDto>>(
    "put",
    `/api/plugins/${id}`,
    { data }
  );
};

/** 删除插件配置 */
export const deletePluginConfig = (id: number) => {
  return http.request<ApiResult<boolean>>("delete", `/api/plugins/${id}`);
};

/** 获取插件配置详情 */
export const getPluginConfigDetail = (id: number) => {
  return http.request<ApiResult<PluginConfigDetailDto>>(
    "get",
    `/api/plugins/${id}`
  );
};

/** 获取插件预览页面地址（直接返回 HTML 文本） */
export const getPluginPreview = (id: number, deviceType?: string) => {
  return http.request<string>("get", `/api/plugins/${id}/preview`, {
    // 后端返回 HTML 字符串，强制按文本解析避免 JSON 化
    responseType: "text",
    params: deviceType ? { deviceType } : undefined
  });
};

// ==================== 精简版 API 接口定义 ====================

/** 获取精简版插件配置列表 */
export const getSimplePluginConfigs = (
  params: GetSimplePluginConfigsParams
) => {
  return http.request<ApiResult<GetSimplePluginConfigsResponse>>(
    "get",
    "/api/plugins/simple",
    { params }
  );
};

/** 创建精简版插件配置 */
export const createSimplePluginConfig = (
  data: SimplePluginConfigUpsertRequest
) => {
  return http.request<ApiResult<SimplePluginConfigDto>>(
    "post",
    "/api/plugins/simple",
    { data }
  );
};

/** 更新精简版插件配置 */
export const updateSimplePluginConfig = (
  id: number,
  data: SimplePluginConfigUpsertRequest
) => {
  return http.request<ApiResult<SimplePluginConfigDto>>(
    "put",
    `/api/plugins/simple/${id}`,
    { data }
  );
};

/** 删除精简版插件配置 */
export const deleteSimplePluginConfig = (id: number) => {
  return http.request<ApiResult<boolean>>(
    "delete",
    `/api/plugins/simple/${id}`
  );
};

/** 获取精简版插件配置详情 */
export const getSimplePluginConfigDetail = (id: number) => {
  return http.request<ApiResult<SimplePluginConfigDto>>(
    "get",
    `/api/plugins/simple/${id}`
  );
};

/** 获取插件 UI 配置 */
export const getSimplePluginUiConfig = (id: number) => {
  return http.request<ApiResult<SimplePluginUiConfigDto>>(
    "get",
    `/api/plugins/simple/${id}/ui`
  );
};
