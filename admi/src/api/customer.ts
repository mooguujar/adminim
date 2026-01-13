import { http } from "@/utils/http";

type Result = {
  success: boolean;
  data?: Array<any>;
  message?: string | null;
  code?: number;
};

type CreateChatSessionResponse = {
  sessionId: number;
  sessionNo: string;
  customerId: number;
  customerName: string;
  channelId?: number;
  channelName?: string;
  channelType?: string;
};

type CreateChatSessionResult = {
  success: boolean;
  data?: CreateChatSessionResponse;
  message?: string;
  code?: number;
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

/** 获取客户会话列表 */
export const getSessionList = (params?: {
  status?: string;
  channelId?: number;
  agentIds?: string;
  keyword?: string;
  createdStartTime?: string;
  createdEndTime?: string;
  lastMessageStartTime?: string;
  lastMessageEndTime?: string;
  orderBy?: string;
  orderDirection?: string;
  page?: number;
  pageSize?: number;
}) => {
  return http.request<ResultTable>("get", "/api/customers/sessions", {
    params
  });
};

/** 会话管理列表（带时间筛选，覆盖加载） */
export const getSessionManageList = (params?: {
  status?: string;
  channelId?: number;
  agentIds?: string;
  keyword?: string;
  createdStartTime?: string;
  createdEndTime?: string;
  lastMessageStartTime?: string;
  lastMessageEndTime?: string;
  orderBy?: string;
  orderDirection?: string;
  page?: number;
  pageSize?: number;
}) => {
  return http.request<ResultTable>(
    "get",
    "/api/system/customers/sessions/manage",
    {
      params
    }
  );
};

/** 聊天侧边列表（忽略时间筛选，增量加载可用） */
export const getSessionSidebarList = (params?: {
  status?: string;
  channelId?: number;
  agentIds?: string;
  keyword?: string;
  orderBy?: string;
  orderDirection?: string;
  page?: number;
  pageSize?: number;
}) => {
  return http.request<ResultTable>(
    "get",
    "/api/system/customers/sessions/sidebar",
    {
      params
    }
  );
};

/** 获取会话统计数据 */
export const getSessionStats = (params?: {
  startTime?: string;
  endTime?: string;
  userId?: number;
}) => {
  return http.request<Result>("get", "/api/customers/sessions/stats", {
    params
  });
};

/** 获取会话数量统计（按当前登录用户的数据权限） */
export type SessionCountsData = {
  /** 总会话数 */
  total: number;
  /** 进行中会话数（SessionStatus=3） */
  active: number;
  /** 结束/归档会话数（SessionStatus=4） */
  ended: number;
  /** 未分配会话数（UserId 为空） */
  unassigned: number;
};

export type SessionCountsResult = {
  success: boolean;
  message?: string;
  code?: number;
  data?: SessionCountsData;
};

export const getSessionCounts = () => {
  return http.request<SessionCountsResult>(
    "get",
    "/api/system/customers/sessions/counts"
  );
};

export type CustomerItem = {
  id: number;
  sessionId?: number;
  customerName: string;
  phone: string;
  email: string;
  customerLevel: string;
  status: number;
  isOnline?: boolean;
  createTime: string;
  ownerUserId?: number;
  ownerUserName?: string;
  lastChatTime?: string;
  tags?: Array<{
    id: number;
    tagName: string;
    tagColor: string;
  }>;
};

export type CustomerResult = {
  success: boolean;
  data: {
    items: Array<CustomerItem>;
    total: number;
    page: number;
    pageSize: number;
  };
  code: number;
  message: string;
};
/** 获取会话消息列表 */
export const getSessionMessages = (
  sessionId: number,
  params?: {
    cursorId?: number;
    direction?: string;
    pageSize?: number;
  }
) => {
  return http.request<Result>(
    "get",
    `/api/customers/sessions/${sessionId}/messages`,
    { params }
  );
};

/** 获取客户列表 */
export const getCustomerList = (params?: {
  pageIndex?: number;
  pageSize?: number;
  scope?: string;
  search?: string;
  country?: string;
  language?: string;
  channel?: string;
}) => {
  return http.request<CustomerResult>("get", "/api/customers", {
    params
  });
};

/** 获取客户筛选选项 */
export const getCustomerFilters = () => {
  return http.request<Result>("get", "/api/customers/filters");
};

/** 为客户创建或获取聊天会话 */
export const createChatSession = (
  customerId: number,
  data?: {
    channelId?: number;
  }
) => {
  return http.request<CreateChatSessionResult>(
    "post",
    `/api/customers/${customerId}/chat`,
    {
      data: data ?? {}
    }
  );
};

/** 新增客户 */
export const createCustomer = (data: {
  customerName: string;
  phone: string;
  email: string;
  customerLevel: string;
  country: string;
  city: string;
  language: string;
  sourceChannel: string;
  remark: string;
}) => {
  return http.request<Result>("post", "/api/customers", { data });
};

/** 批量导入客户 */
export const importCustomers = (data: FormData) => {
  return http.request<Result>("post", "/api/system/customers/import", {
    data,
    headers: { "Content-Type": "multipart/form-data" }
  });
};

/** 下载客户导入模板 */
export const downloadCustomerImportTemplate = () => {
  return http.request<Blob>("get", "/api/system/customers/import-template", {
    responseType: "blob"
  });
};

/** 获取客户标签列表 */
export const getCustomerTags = () => {
  return http.request<Result>("get", "/api/customers/tags");
};

/** 批量绑定标签 */
export const batchBindTags = (data: {
  customerIds: number[];
  tagIds: number[];
  mode: string;
}) => {
  return http.request<Result>("post", "/api/system/customer-tags/bind/batch", {
    data
  });
};

/** 单个客户绑定标签 */
export const bindCustomerTags = (data: {
  customerId: number;
  tagIds: number[];
}) => {
  return http.request<Result>("post", "/api/system/customer-tags/bind", {
    data
  });
};

/** 覆盖更新客户标签 */
export const updateCustomerTags = (
  customerId: number,
  data: { tagIds: number[] }
) => {
  const payload = {
    customerId,
    tagIds: data.tagIds
  };
  return http.request<Result>("put", `/api/customers/${customerId}/tags`, {
    data: payload
  });
};

/** 覆盖更新客户备注 */
export const updateCustomerRemark = (
  customerId: number,
  data: { remark: string }
) => {
  return http.request<Result>("put", `/api/customers/${customerId}/remark`, {
    data
  });
};

/** 归档/恢复会话 */
export const archiveSession = (
  sessionId: number,
  data?: { sessionId?: number; action?: "archive" | "restore" }
) => {
  const payload = data ?? { sessionId, action: "archive" };
  return http.request<Result>(
    "post",
    `/api/customers/sessions/${sessionId}/archive`,
    { data: payload }
  );
};

/** 根据会话ID获取客户信息 */
export const getSessionCustomer = (sessionId: number) => {
  return http.request<Result>(
    "get",
    `/api/customers/sessions/${sessionId}/customer`
  );
};

export const updateCustomerBasic = (
  id: number,
  data: {
    id: number;
    customerName?: string;
    email?: string;
    phone?: string;
    customerLevel?: string;
  }
) => {
  return http.request<Result>("put", `/api/customers/${id}`, { data });
};

export const getSystemCustomerDetail = (id: number, sessionId?: number) => {
  const suffix = typeof sessionId === "number" ? `/${sessionId}` : "";
  return http.request<Result>(
    "get",
    `/api/system/customers/${id}/detail${suffix}`
  );
};

/** 会话客户详情（合并基础信息与最近会话信息，包含在线状态） */
export const getSessionCustomerDetail = (sessionId: number) => {
  return http.request<Result>(
    "get",
    `/api/system/customers/sessions/${sessionId}/detail`
  );
};
/** 标记会话已读（可选 upToMessageId 指定已读到某条消息；默认整段会话已读） */
export const markSessionRead = (sessionId: number, upToMessageId?: number) => {
  const data: { sessionId: number; upToMessageId?: number } = { sessionId };
  if (typeof upToMessageId === "number") data.upToMessageId = upToMessageId;
  return http.request<Result>(
    "post",
    `/api/customers/sessions/${sessionId}/read`,
    { data }
  );
};

export const transferSession = (
  sessionId: number,
  data: { targetUserId: number }
) => {
  return http.request<Result>(
    "post",
    `/api/system/customers/sessions/${sessionId}/transfer`,
    { data }
  );
};

export const getOnlineAgents = () => {
  return http.request<Result>("get", "/api/system/im/agents/online");
};
