import { message } from "@/utils/message";
import { getSessionSidebarList, getSessionStats } from "@/api/customer";
import type { PaginationProps } from "@pureadmin/table";
import type { SessionFormProps, SessionStatsProps } from "./types";
import { ref, reactive } from "vue";

type UpsertPayload = {
  sessionId: number;
  clientId?: number;
  customerId?: number;
  customerName?: string;
  sessionTitle?: string;
  content?: string;
  preview?: string;
  time?: string;
  senderType?: number;
  isCurrent?: boolean;
  updateLastMessage?: boolean;
};

export function useChat() {
  const form = reactive<SessionFormProps>({
    status: "all",
    agentIds: undefined,
    channelId: undefined,
    orderBy: "lastMessageTime",
    orderDirection: "desc",
    keyword: ""
  });

  const dataList = ref([]);
  const loading = ref(true);
  const fetching = ref(false);

  const stats = ref<SessionStatsProps>({
    totalSessions: 0,
    robotSessions: 0,
    endedSessions: 0,
    activeSessions: 0,
    unassignedSessions: 0,
    byStatus: []
  });

  const pagination = reactive<PaginationProps>({
    total: 0,
    pageSize: 20,
    currentPage: 1,
    background: true
  });

  const refreshing = ref(false);

  const getTimeMs = (time?: string | number | Date | null) => {
    if (!time) return 0;
    const t = new Date(time).getTime();
    return Number.isFinite(t) ? t : 0;
  };

  const mergeSessionItem = (existing: any, incoming: any) => {
    const existingTime = getTimeMs(
      existing?.lastMessageTime || existing?.lastChatTime || existing?.createTime
    );
    const incomingTime = getTimeMs(
      incoming?.lastMessageTime || incoming?.lastChatTime || incoming?.createTime
    );

    const merged = { ...existing, ...incoming };

    if (existing?.unreadCount !== undefined) {
      merged.unreadCount = existing.unreadCount;
    }

    merged.clientId =
      existing?.clientId ||
      incoming?.clientId ||
      existing?.customerId ||
      incoming?.customerId ||
      merged.clientId;
    merged.customerId =
      existing?.customerId ||
      incoming?.customerId ||
      existing?.clientId ||
      incoming?.clientId ||
      merged.customerId;

    if (incomingTime >= existingTime) {
      merged.lastMessageTime =
        incoming?.lastMessageTime ||
        incoming?.lastChatTime ||
        incoming?.createTime ||
        merged.lastMessageTime;
      merged.lastMessageContent =
        incoming?.lastMessageContent ?? incoming?.lastMessage ?? merged.lastMessageContent ?? "";
    } else {
      merged.lastMessageTime =
        existing?.lastMessageTime ||
        existing?.lastChatTime ||
        existing?.createTime ||
        merged.lastMessageTime;
      merged.lastMessageContent =
        existing?.lastMessageContent ?? existing?.lastMessage ?? merged.lastMessageContent ?? "";
    }

    return merged;
  };

  const buildBaseParams = () => ({
    status: form.status,
    channelId: form.channelId,
    agentIds: form.agentIds,
    keyword: form.keyword,
    orderBy: form.orderBy,
    orderDirection: form.orderDirection,
    page: pagination.currentPage,
    pageSize: pagination.pageSize
  });

  const getLatestCursor = () => {
    const first = dataList.value[0];
    if (!first) return {} as any;
    const time =
      first.lastMessageTime || first.lastChatTime || first.createTime;
    return {
      startTime: time,
      startCursor: first.sessionId
    };
  };

  async function onSearch(silent = false) {
    if (fetching.value) return;
    fetching.value = true;
    if (!silent) loading.value = true;
    try {
      const params: any = buildBaseParams();
      const { data } = await getSessionSidebarList(params);
      const resp: any = data || {};
      const items = Array.isArray(resp.list)
        ? resp.list
        : Array.isArray(resp.items)
          ? resp.items
          : [];
      dataList.value.push(...items);
      pagination.total = Number(resp.total || 0);
    } catch (_error) {
      console.error(_error);
      if (!silent) message("获取会话列表失败", { type: "error" });
    } finally {
      fetching.value = false;
      loading.value = false;
    }
  }

  /** 无感刷新列表，先请求再替换，避免闪烁 */
  async function silentRefresh() {
    if (fetching.value) return;
    fetching.value = true;
    try {
      const params: any = {
        ...buildBaseParams(),
        page: 1,
        pageSize: pagination.pageSize
      };
      const { data } = await getSessionSidebarList(params);
      const resp: any = data || {};
      const incoming = Array.isArray(resp.list)
        ? resp.list
        : Array.isArray(resp.items)
          ? resp.items
          : [];
      const existingMap = new Map(
        (dataList.value || []).map((item: any) => [Number(item.sessionId), item])
      );
      const merged = incoming.map((item: any) => {
        const exist = existingMap.get(Number(item.sessionId));
        return exist ? mergeSessionItem(exist, item) : item;
      });
      const incomingSet = new Set(incoming.map((i: any) => Number(i.sessionId)));
      const rest = (dataList.value || []).filter(
        (s: any) => !incomingSet.has(Number(s.sessionId))
      );
      dataList.value = [...merged, ...rest];
      pagination.total = Number(resp.total || 0);
      pagination.currentPage = 1;
    } catch (_error) {
      console.error(_error);
    } finally {
      fetching.value = false;
    }
  }

  async function loadStats() {
    try {
      const { data } = await getSessionStats({});
      if (data && typeof data === "object" && !Array.isArray(data)) {
        const res: any = data;
        const byStatus = Array.isArray(res.byStatus) ? res.byStatus : [];
        const pickCount = (status: number) =>
          byStatus.find(s => Number(s.status) === Number(status))?.count ?? 0;

        stats.value = {
          totalSessions: Number(res.totalSessions ?? pickCount(0) ?? 0),
          activeSessions: Number(res.activeSessions ?? pickCount(3) ?? 0),
          endedSessions: Number(res.endedSessions ?? pickCount(4) ?? 0),
          unassignedSessions: Number(res.unassignedSessions ?? 0),
          robotSessions: Number(res.robotSessions ?? 0),
          byStatus,
          byChannel: res.byChannel,
          byUser: res.byUser
        };
      }
    } catch (error) {
      console.error("获取统计数据失败", error);
    }
  }

  const upsertSessionItem = (payload: UpsertPayload) => {
    const sessionId = Number(payload.sessionId);
    if (!sessionId) return;

    const content = payload.preview ?? payload.content ?? "";
    const time = payload.time || new Date().toISOString();
    const allowUpdateLast = payload.updateLastMessage ?? true;

    const idx = dataList.value.findIndex(s => Number(s.sessionId) === sessionId);
    const resolvedClientId =
      payload.clientId ?? payload.customerId ?? dataList.value[idx]?.clientId ?? 0;

    if (idx !== -1) {
      const current = { ...dataList.value[idx] };
      if (allowUpdateLast) {
        const incomingTime = getTimeMs(time);
        const existingTime = getTimeMs(
          current.lastMessageTime || current.lastChatTime || current.createTime
        );
        if (!current.lastMessageTime || incomingTime >= existingTime) {
          current.lastMessageTime = time;
          current.lastMessageContent = content;
        }
      }
      current.clientId = current.clientId || resolvedClientId;
      current.customerId = current.customerId || resolvedClientId;
      current.customerName =
        current.customerName || payload.customerName || payload.sessionTitle || current.sessionTitle;
      current.sessionTitle =
        current.sessionTitle || payload.sessionTitle || payload.customerName || current.customerName;

      if (payload.isCurrent) {
        current.unreadCount = 0;
      } else if (payload.senderType === 1) {
        current.unreadCount = Number(current.unreadCount || 0) + 1;
      }

      const list = dataList.value.filter((_, i) => i !== idx);
      list.unshift(current);
      dataList.value = list;
      return;
    }

    const placeholder = {
      sessionId,
      clientId: resolvedClientId,
      customerId: resolvedClientId,
      customerName: payload.customerName || payload.sessionTitle || "客户",
      sessionTitle: payload.sessionTitle || payload.customerName || "客户",
      lastMessageTime: time,
      lastMessageContent: allowUpdateLast ? content : "",
      unreadCount: payload.senderType === 1 ? 1 : 0,
      isPlaceholder: true
    };
    dataList.value = [placeholder as any, ...dataList.value];
    void silentRefresh();
  };

  function handleCurrentChange(val: number) {
    if (fetching.value) return;
    pagination.currentPage = val;
    onSearch();
  }

  async function refreshLatest() {
    if (refreshing.value || loading.value || !dataList.value.length) return;
    refreshing.value = true;
    try {
      const cursor = getLatestCursor();
      const params: any = {
        ...buildBaseParams(),
        page: 1,
        ...cursor
      };
      const { data } = await getSessionSidebarList(params);
      const items = Array.isArray(data?.list)
        ? data.list
        : Array.isArray((data as any)?.items)
          ? (data as any).items
          : [];
      if (!items.length) return;
      const existingMap = new Map(
        (dataList.value || []).map((item: any) => [Number(item.sessionId), item])
      );
      const merged = items.map((item: any) => {
        const exist = existingMap.get(Number(item.sessionId));
        return exist ? mergeSessionItem(exist, item) : item;
      });
      const incomingSet = new Set(items.map((i: any) => Number(i.sessionId)));
      const rest = (dataList.value || []).filter(
        (s: any) => !incomingSet.has(Number(s.sessionId))
      );
      dataList.value = [...merged, ...rest];
      pagination.total = Number(data?.total || pagination.total || 0);
    } finally {
      refreshing.value = false;
    }
  }

  return {
    form,
    loading,
    dataList,
    stats,
    pagination,
    fetching,
    onSearch,
    loadStats,
    handleCurrentChange,
    refreshLatest,
    silentRefresh,
    upsertSessionItem
  };
}
