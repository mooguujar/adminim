import { http } from "@/utils/http";

// 通用结果类型
export type CommonResult = {
  success: boolean;
  message?: string;
  data?: any;
};

/** 首页客服状态列表项类型 */
export type AgentStatusItem = {
  agentId: number;
  name: string;
  avatarUrl?: string;
  onlineDurationSeconds: string;
  sessionCount: number;
  onlineStatus: number; // 0: 离线, 1: 在线, 2: 隐身
};

/** 首页客服状态列表结果类型 */
export type AgentStatusResult = {
  success: boolean;
  data: {
    items: Array<AgentStatusItem>;
    total?: number;
    pageSize?: number;
    currentPage?: number;
  };
};

/** 更新客服在线状态请求类型 */
export type UpdateAgentStatusRequest = {
  onlineStatus: number;
};

/** 获取首页客服状态列表 */
export const getHomeAgentStatus = (params?: object) => {
  return http.request<AgentStatusResult>(
    "get",
    "/api/system/home/agents/status",
    { params }
  );
};

/** 设置指定客服在线状态 */
export const updateHomeAgentOnlineStatus = (
  agentId: number,
  data: UpdateAgentStatusRequest
) => {
  return http.request<CommonResult>(
    "put",
    `/api/system/home/agents/${agentId}/online-status`,
    { data }
  );
};

/** 设置自己的在线状态 */
export const updateSelfOnlineStatus = (data: UpdateAgentStatusRequest) => {
  return http.request<CommonResult>(
    "put",
    "/api/system/home/agents/self/online-status",
    { data }
  );
};
