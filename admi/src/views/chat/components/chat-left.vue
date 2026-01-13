<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from "vue";
import { Search } from "@element-plus/icons-vue";
import { useChat } from "./utils/hook";
import { debounce } from "@pureadmin/utils";

defineOptions({ name: "ChatLeft" });

const props = defineProps<{
  presetSession?: {
    sessionId?: number;
    customerId?: number;
    userName?: string;
  };
}>();

const activeSessionId = ref<number | null>(null);
const {
  dataList,
  stats,
  form,
  onSearch,
  loadStats,
  handleCurrentChange,
  refreshLatest,
  silentRefresh,
  upsertSessionItem,
  pagination,
  loading,
  fetching
} = useChat();

const emit = defineEmits<{
  (e: "select", session: { clientId: number; sessionId: number; userName: string }): void;
}>();
const handleSelectSession = (session: any) => {
  activeSessionId.value = session.sessionId;
  emit("select", {
    clientId: session.clientId || session.customerId || 0,
    sessionId: session.sessionId,
    userName: session.customerName || session.sessionTitle || "未知用户"
  });
};


const tabs = computed(() => {
  if (!stats.value) {
    return [];
  }
  const byStatus = stats.value.byStatus || [];
  const findCount = (status: number) => byStatus.find(s => Number(s.status) === status)?.count || 0;
  const total = stats.value.totalSessions || findCount(0);
  const unreadCount = findCount(2);
  return [
    { name: "all", label: "全部会话", status: 0, count: total },
    { name: "unread", label: "未读", status: 2, count: unreadCount },
    { name: "active", label: "已聊", status: 3, count: findCount(3) },
    { name: "new", label: "新增", status: 1, count: findCount(1) },
    { name: "archived", label: "已归档", status: 4, count: findCount(4) }
  ];
});

/**
 * 分页加载会话列表
 * @param e 滚动事件
 */
const listRef = ref<HTMLDivElement | null>(null);
function onListScroll(e: Event) {
  const el = e.target as HTMLElement;
  if (!el) return;
  const nearBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 10;
  const total = Number(pagination.total || 0);
  const hasMore = total > 0 ? pagination.currentPage * pagination.pageSize < total : dataList.value.length > 0;
  if (nearBottom && !loading.value && hasMore && !fetching.value) {
    const nextPage = pagination.currentPage + 1;
    handleCurrentChange(nextPage);
  }
}

const normalizeBeijingTime = (time: string | number | Date) => {
  if (typeof time === "number" || time instanceof Date) {
    return new Date(time);
  }
  const raw = time.trim();
  const hasTz = /[zZ]|[+-]\d{2}:\d{2}$/.test(raw);
  if (hasTz) {
    return new Date(raw);
  }
  const normalized = raw.replace(" ", "T");
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(normalized)) {
    return new Date(`${normalized}+08:00`);
  }
  return new Date(raw);
};

const getBeijingNowMs = () => {
  const localNow = Date.now();
  const offsetMinutes = new Date().getTimezoneOffset(); // 相对于 UTC 的偏移（分钟）
  const beijingOffsetMinutes = -8 * 60; // 北京时区 UTC+8
  return localNow + (offsetMinutes - beijingOffsetMinutes) * 60000;
};

const showTime = (time: string | number | Date | null | undefined) => {
  if (!time) return "";
  const d = normalizeBeijingTime(time);
  const diffMs = getBeijingNowMs() - d.getTime();
  if (diffMs <= 0) return "刚刚";
  const diffMin = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  if (diffMin < 1) return "1分钟前";
  if (diffMin < 60) return `${diffMin}分钟前`;
  if (diffHours < 24) return `${diffHours}小时前`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}天前`;
};

const tagBGs = ["#E6F4FF", "#FFF0F0", "#E8F5E9", "#FFF7E6", "#F5E8FF", "#E6FFFB"];
const tagTextColors = ["#1677ff", "#ff4d4f", "#43a047", "#fa8c16", "#8a63d2", "#13c2c2"];
function hashTag(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}
function getTagStyle(tag: string) {
  const i = hashTag(tag) % tagBGs.length;
  return {
    backgroundColor: tagBGs[i],
    color: tagTextColors[i],
    border: `1px solid ${tagTextColors[i]}33`
  } as Record<string, string>;
}

const reset = () => {
  dataList.value = [];
  pagination.total = 0;
  pagination.currentPage = 1;
  pagination.pageSize = 20;
};

const applyUnreadCleared = (sessionId: number) => {
  const idx = dataList.value.findIndex(s => Number(s.sessionId) === Number(sessionId));
  if (idx === -1) return;
  const target: any = { ...dataList.value[idx], unreadCount: 0 };
  const newList = [...dataList.value];
  newList.splice(idx, 1, target);
  dataList.value = newList;
  // 从后端刷新统计数据
  loadStats();
};

const applyIncomingMessage = async (payload: {
  sessionId: number;
  senderType?: number;
  content?: string;
  preview?: string;
  time?: string;
  isCurrent?: boolean;
  visitorName?: string;
  clientId?: number;
  eventType?: string;
}) => {
  const isAssignEvent =
    payload.eventType === "session_assigned" || payload.eventType === "session_unassigned";
  upsertSessionItem({
    sessionId: payload.sessionId,
    clientId: payload.clientId,
    customerId: payload.clientId,
    customerName: payload.visitorName,
    sessionTitle: payload.visitorName,
    preview: payload.preview,
    content: payload.content,
    time: payload.time,
    senderType: payload.senderType,
    isCurrent: payload.isCurrent,
    updateLastMessage: !isAssignEvent
  });

  await loadStats();
};

const lastAutoSelectId = ref<number | null>(null);
const trySelectPreset = () => {
  const pSessionId = props.presetSession?.sessionId ? Number(props.presetSession.sessionId) : 0;
  const pCustomerId = props.presetSession?.customerId ? Number(props.presetSession.customerId) : 0;

  if (!pSessionId && !pCustomerId) return;

  // 查找匹配项辅助函数
  const isMatch = (s: any) => {
    const sId = Number(s.sessionId);
    const cId = Number(s.customerId || s.clientId);
    return (pSessionId && sId === pSessionId) || (pCustomerId && cId === pCustomerId);
  };

  // 分离真实数据和占位符
  const realItem = dataList.value.find(s => !s.isPlaceholder && isMatch(s));
  const placeholderIndex = dataList.value.findIndex(s => s.isPlaceholder && isMatch(s));

  let target = realItem;

  // 1. 如果有真实数据，且存在占位符，移除占位符
  if (realItem && placeholderIndex > -1) {
    dataList.value.splice(placeholderIndex, 1);
  }

  // 2. 如果没有真实数据，也没有占位符，创建占位符
  if (!realItem && placeholderIndex === -1) {
    const placeholder = {
      sessionId: pSessionId || 0,
      customerId: pCustomerId || 0,
      clientId: pCustomerId || pSessionId || 0,
      customerName: props.presetSession?.userName || "客户",
      sessionTitle: props.presetSession?.userName || "客户",
      lastMessageTime: new Date().toISOString(),
      lastMessageContent: "",
      unreadCount: 0,
      sourceTags: [],
      isPlaceholder: true // 标记为占位符
    };
    dataList.value.unshift(placeholder as any);
    target = placeholder as any;
  } else if (!realItem && placeholderIndex > -1) {
    // 只有占位符
    target = dataList.value[placeholderIndex];
  }

  // 3. 将目标（无论是真实数据还是占位符）置顶
  if (target) {
    const currentIndex = dataList.value.indexOf(target);
    if (currentIndex > 0) {
      dataList.value.splice(currentIndex, 1);
      dataList.value.unshift(target);
    }
    
    // 4. 选中目标
    // 注意：这里我们只在 ID 变化时触发选中，避免死循环，但置顶逻辑每次都会检查
    if (lastAutoSelectId.value !== Number(target.sessionId)) {
      lastAutoSelectId.value = Number(target.sessionId);
      handleSelectSession(target);
    }
  }
};

const refreshTimer = ref<number | null>(null);
const startAutoRefresh = () => {
  stopAutoRefresh();
  refreshTimer.value = window.setInterval(() => {
    if (loading.value || document.hidden) return;
    refreshLatest();
  }, 60000);
};

const stopAutoRefresh = () => {
  if (refreshTimer.value) {
    clearInterval(refreshTimer.value);
    refreshTimer.value = null;
  }
};

watch(() => form.status, (newVal: string) => {
  form.keyword = "";
  // 在请求新数据之前，先备份当前列表。
  // 这份备份可能来自“全部会话”，里面包含了刚刚由websocket推进来的未读消息。
  const oldData = [...dataList.value];
  reset();
  onSearch().then(() => {
    // onSearch 完成后，dataList.value 会被更新为API的返回结果。
    // 如果是“未读”标签，并且API因时序问题返回了空列表...
    if (newVal === 'unread' && dataList.value.length === 0 && oldData.length > 0) {
      // ...那么我们就从之前的备份数据中，手动找出那些未读的会话。
      const unreadItems = oldData.filter(s => Number(s.unreadCount || 0) > 0);
      
      // 如果找到了，就用这些前端“缓存”的会话来填充列表，
      // 避免出现“有未读角标但列表为空”的尴尬情况。
      if (unreadItems.length > 0) {
        dataList.value = unreadItems;
        pagination.total = unreadItems.length;
      }
    }
  });
});

watch(
  () => form.keyword,
  debounce(() => {
    reset();
    onSearch();
  }, 300)
);

watch(
  () => [props.presetSession?.sessionId, props.presetSession?.customerId, dataList.value.length],
  () => trySelectPreset(),
  { immediate: true }
);

onMounted(() => {
  onSearch();
  loadStats();
  trySelectPreset();
  startAutoRefresh();
});

onUnmounted(() => {
  stopAutoRefresh();
});

defineExpose({
  applyIncomingMessage,
  applyUnreadCleared
});
</script>

<template>
  <div class="chat-left">
    <div class="header">
      <div class="title">客服中心</div>
      <div class="tabs">
        <el-tabs v-model="form.status" class="tabs-inline">
          <el-tab-pane v-for="tab in tabs" :key="tab.name" :name="tab.name">
            <template #label>
              <span class="tab-label">
                <span class="tab-text">{{ tab.label }}</span>
                <span v-if="tab.count > 0" class="count-badge">{{ tab.count }}</span>
              </span>
            </template>
          </el-tab-pane>
        </el-tabs>
      </div>
      <el-input v-model="form.keyword" class="search" placeholder="搜索会话..." clearable :prefix-icon="Search" />
    </div>

    <div ref="listRef" class="list" @scroll="onListScroll">
      <div v-for="s in dataList" :key="s.sessionId" :class="['item', { active: activeSessionId === s.sessionId }]" @click="handleSelectSession(s)">
        <div class="avatar-wrap">
          <el-avatar :size="40" class="avatar">
            <span class="avatar-text">{{ s.sessionTitle }}</span>
          </el-avatar>
          <span v-if="s.unreadCount > 0" class="badge">{{ s.unreadCount }}</span>
        </div>
        <div class="content">
          <div class="row1">
            <span class="name">{{ s.customerName ?? s.sessionTitle }}</span>    
            <div class="time">{{ showTime(s.lastMessageTime || s.createTime) }}</div>       
          </div>
          <!-- <div>
             <el-tag class="source-tag" v-for="tag in s.sourceTags" :key="tag" :class="tag" size="small" effect="plain">{{ tag }}</el-tag>
          </div> -->
          <div class="row2">{{ s.lastMessageContent }}</div>
          <div class="row3">
            <span class="from">来自:
              <i v-if="s.pluginName" class="from-tag" :style="getTagStyle(s.pluginName)">{{ s.pluginName }}</i>
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.chat-left {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #fff;
}

.header {
  border-bottom: 1px solid #ebeef5;
}

.title {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
  background: #f2f3f5;
  padding: 14px 0 14px 10px;
}

.tabs {
  margin-top: 12px;
}

.tabs-inline :deep(.el-tabs__header) {
  margin: 0;
}

:deep(.el-tabs__item .tab-label) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

:deep(.el-tabs__item.is-active .tab-text) {
  color: var(--el-color-primary);
}

.count-badge {
  min-width: 18px;
  height: 18px;
  padding: 0 6px;
  border-radius: 10px;
  background: #f56c6c;
  color: #fff;
  font-size: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.search {
  padding: 10px 10px 10px 0;
}

.list {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
}

.item {
  display: flex;
  align-items: flex-start;
  padding: 12px 16px;
  border-bottom: 1px solid #f0f2f5;
  cursor: pointer;
  border-left: 3px solid transparent;
  transition: background-color .2s ease, border-color .2s ease;
}

.item:hover {
  background: #f7f9fc;
}

.item.active {
  background: #f5f7fa;
  border-left-color: var(--el-color-primary);
}

.avatar-wrap {
  position: relative;
  margin-right: 12px;
}

.avatar {
  background: #f2f3f5;
  color: #909399;
}

.avatar-text {
  font-size: 16px;
}

.badge {
  position: absolute;
  top: -4px;
  left: -4px;
  min-width: 18px;
  height: 18px;
  padding: 0 6px;
  border-radius: 10px;
  background: #f56c6c;
  color: #fff;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.content {
  flex: 1;
  min-width: 0;
}

.row1 {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.name {
  font-size: 15px;
  color: #303133;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.source-tag {
  margin-left: 8px;
}

.source-tag.website {
  color: #409eff;
  border-color: #c6e2ff;
}

.source-tag.ecommerce {
  color: #8a63d2;
  border-color: #e2d8ff;
}

.source-tag.forum {
  color: #67c23a;
  border-color: #d3f3c7;
}

.row2 {
  margin-top: 4px;
  font-size: 14px;
  color: #606266;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.row3 {
  margin-top: 4px;
  color: #909399;
  font-size: 12px;
}

.time {
  margin-left: 8px;
  color: #909399;
  font-size: 12px;
  white-space: nowrap;
}
.from-tag {
  margin-right: 4px;
  font-style: normal;
  display: inline-block;
  padding: 0 6px;
  height: 18px;
  line-height: 18px;
  border-radius: 4px;
  border: 1px solid transparent;
}
</style>
