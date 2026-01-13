export interface SessionItemProps {
  /** 会话ID */
  id: string;
  /** 客户名称 */
  customerName: string;
  /** 客户头像 */
  customerAvatar?: string;
  /** 接待客服 */
  agentName: string;
  /** 来源渠道 */
  channel: string;
  /** 客户标签 */
  customerTag: string;
  /** 会话备注 */
  remark?: string;
  /** 会话状态 */
  status: string;
  /** 创建时间 */
  createTime: string;
}

export interface SessionFormProps {
  /** 会话状态 */
  status?: string;
  /** 渠道ID */
  channelId?: number;
  /** 关联客服代理IDs */
  agentIds?: string;
  /** 搜索关键词 */
  keyword?: string;
  /** 会话创建开始时间 */
  createdStartTime?: string;
  /** 会话创建结束时间 */
  createdEndTime?: string;
  /** 最后消息开始时间 */
  lastMessageStartTime?: string;
  /** 最后消息结束时间 */
  lastMessageEndTime?: string;
  /** 排序字段 */
  orderBy?: string;
  /** 排序方向 */
  orderDirection?: string;
  /** 页码 */
  page?: number;
  /** 每页数量 */
  pageSize?: number;
}

export interface SessionStatsProps {
  /** 总会话数 */
  totalSessions: number;
  /** 进行中会话 */
  activeSessions: number;
  /** 结束会话 */
  endedSessions: number;
  /** 未分配会话 */
  unassignedSessions: number;
  /** 机器人会话 */
  robotSessions: number;
  /** 按状态统计 */
  byStatus?: Array<{
    status: number;
    statusName: string;
    count: number;
  }>;
  /** 按渠道统计 */
  byChannel?: Array<{
    channelId: number;
    channelName: string | null;
    count: number;
  }>;
  /** 按用户统计 */
  byUser?: Array<{
    userId: number;
    userName: string;
    count: number;
  }>;
}
