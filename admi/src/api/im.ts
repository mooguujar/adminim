import { http } from "@/utils/http";

/** API 响应结果 */
export type ApiResult<T> = {
  code: number;
  message?: string | null;
  data?: T | null;
  success: boolean;
};

/** 检查在线状态请求 */
export type CheckOnlineRequest = {
  clientId: number;
};

/** 检查在线状态响应数据 */
export type CheckOnlineData = {
  clientId: number;
  isOnline: boolean;
};

/** 获取 WebSocket 连接地址响应数据 */
export type PrevConnectData = {
  webSocketUrl: string;
  clientId: number;
};

export type SendTextMessageRequest = {
  receiveClientId: number;
  text: string;
  sessionId: number;
  isReceipt?: boolean;
};

export type SendImageMessageRequest = {
  receiveClientId: number;
  images: Array<{
    url: string;
    fileName: string;
  }>;
  sessionId: number;
  isReceipt?: boolean;
};

export type SendFileMessageRequest = {
  receiveClientId: number;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  sessionId: number;
  isReceipt?: boolean;
};

export type SendVideoMessageRequest = {
  receiveClientId: number;
  videoUrl: string;
  videoDuration?: number;
  fileSize: number;
  sessionId: number;
  isReceipt?: boolean;
};

/** 发送消息请求 - 快捷按钮 */
export type SendQuickButtonMessageRequest = {
  receiveClientId: number;
  text: string;
  quickButtons: Array<{
    id: string;
    text: string;
    action: string;
  }>;
  sessionId: number;
};

/** 发送消息请求（联合类型） */
export type SendMessageRequest =
  | SendTextMessageRequest
  | SendImageMessageRequest
  | SendFileMessageRequest
  | SendVideoMessageRequest
  | SendQuickButtonMessageRequest;

/** 心跳请求体 */
export type HeartbeatRequest = {
  type: "heartbeat";
  timestamp: string;
};

/** 发送消息响应数据 */
export type SendMessageData = {
  sentTime: string;
};

/** 更新客户标签请求 */
export type UpdateCustomerTagsRequest = {
  customerId: number;
  tagIds: number[];
};

/** 更新会话标签请求 */
export type UpdateSessionTagsRequest = {
  sessionId: number;
  tagIds: number[];
};

/** 查询会话/客户标签请求 */
export type GetSessionTagsRequest = {
  sessionId: string;
  category?: TagCategory;
};

/** 查询会话/客户标签响应 */
export type GetSessionTagsResponse = {
  sessionTags?: string[];
  customerTags?: string[];
};

/** 获取所有标签响应 */
export type GetAllTagsResponse = {
  sourceTags: string[];
};

/** 标签分类 */
export type TagCategory = "VISITOR" | "SESSION" | "ALL";

/** 客户标签DTO */
export type CustomerTagDto = {
  id: number;
  tagName: string;
  tagColor?: string;
};

/** 客户历史会话DTO */
export type CustomerHistorySessionDto = {
  sessionId: number;
  sessionNo: string;
  channelName?: string;
  lastMessageTime?: string;
  isOnline: boolean;
  lastOnlineTime?: string;
  unreadCount: number;
  lastMessage?: {
    content?: string;
    sender?: string;
    time?: string;
  };
  sessionTags: string[];
};

/** 客户订单DTO */
export type CustomerOrderDto = {
  // 根据实际情况补充字段
};

/** 客户行为DTO */
export type CustomerBehaviorDto = {
  // 根据实际情况补充字段
};

/** 客户详情响应 */
export type CustomerDetailDto = {
  id: number;
  customerName: string;
  phone: string;
  email: string;
  device?: string;
  country?: string;
  city?: string;
  language?: string;
  customerLevel: string;
  status: number;
  sourceChannel?: string;
  sourceChannelName?: string;
  ownerUserId?: number;
  ownerName?: string;
  ownerOnlineStatus?: number;
  customerTags: CustomerTagDto[];
  recentSessions: CustomerHistorySessionDto[];
  orders: CustomerOrderDto[];
  behaviors: CustomerBehaviorDto[];
};

/** 检查用户在线状态 */
export const checkOnline = (data: CheckOnlineRequest) => {
  return http.request<ApiResult<CheckOnlineData>>(
    "post",
    "/api/im/check-online",
    { data }
  );
};

/** 获取 WebSocket 连接地址 */
export const getPrevConnect = () => {
  return http.request<ApiResult<PrevConnectData>>(
    "get",
    "/api/im/prev-connect"
  );
};

/** 发送消息 */
export const sendMessage = (data: SendMessageRequest) => {
  return http.request<ApiResult<SendMessageData>>(
    "post",
    "/api/customers/send-message",
    { data }
  );
};

/** 发送心跳 */
export const sendHeartbeat = (data: HeartbeatRequest) => {
  return http.request<ApiResult<null>>("post", "/api/im/heartbeat", { data });
};

/** 更新客户标签 */
export const updateCustomerTags = (data: UpdateCustomerTagsRequest) => {
  const { customerId, ...rest } = data;
  return http.request<ApiResult<string[]>>(
    "put",
    `/api/customers/${customerId}/tags`,
    { data: rest }
  );
};

/** 更新会话标签 */
export const updateSessionTags = (data: UpdateSessionTagsRequest) => {
  const { sessionId, ...rest } = data;
  return http.request<ApiResult<string[]>>(
    "put",
    `/api/customers/sessions/${sessionId}/tags`,
    { data: rest }
  );
};

/** 获取所有标签 */
export const getAllTags = (params?: { category?: TagCategory }) => {
  return http.request<ApiResult<GetAllTagsResponse>>(
    "get",
    "/api/system/tags",
    { params }
  );
};

/** 获取会话标签 */
export const getCustomerDetail = (id: number, sessionId: number) => {
  return http.request<ApiResult<CustomerDetailDto>>(
    "get",
    `/api/system/customers/${id}/detail/${sessionId}`
  );
};

