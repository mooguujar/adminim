<script setup lang="ts">
import { ref, onMounted, computed, type Ref } from "vue";
import { PureTableBar } from "@/components/RePureTableBar";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { getHomeAgentStatus, updateHomeAgentOnlineStatus } from "@/api/home";
import type { AgentStatusItem } from "@/api/home";
import { ElMessageBox } from "element-plus";
import { message } from "@/utils/message";
import { useUserStoreHook } from "@/store/modules/user";
import { hasPerms } from "@/utils/auth";
import Hide from "~icons/ep/hide";
import View from "~icons/ep/view";

defineOptions({
  name: "Welcome"
});

const tableRef = ref();
const loading = ref(false);
const dataList = ref<AgentStatusItem[]>([]);
const pagination = ref({
  total: 0,
  pageSize: 20,
  currentPage: 1
});

const canViewAgentStatus = computed(() => hasPerms("HOME_AGENT_STATUS_VIEW"));
const canUpdateAgentStatus = computed(() =>
  hasPerms("HOME_AGENT_STATUS_UPDATE")
);

const formatOnlineDuration = (value?: number) => {
  if (value === undefined || value === null || Number.isNaN(Number(value))) {
    return "-";
  }
  const totalSeconds = Math.max(0, Math.floor(Number(value)));
  if (totalSeconds < 60) return `${totalSeconds}秒`;
  const pad = (num: number) => String(num).padStart(2, "0");
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (totalSeconds < 3600) {
    return `${minutes}分 ${seconds}秒`;
  }
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  if (totalSeconds < 86400) {
    return `${hours}小时 ${minutes}分 ${seconds}秒`;
  }
  const days = Math.floor(totalSeconds / 86400);
  return `${days}天 ${hours}小时 ${minutes}分 ${seconds}秒`;
};

const columns: Ref<any> = ref([
  { label: "客服ID", prop: "agentId" },
  { label: "客服姓名", prop: "name" },
  {
    label: "头像",
    prop: "avatarUrl",
    width: 80,
    slot: "avatar"
  },
  {
    label: "在线时长",
    prop: "onlineDurationSeconds",
    formatter: ({ onlineDurationSeconds }) =>
      formatOnlineDuration(onlineDurationSeconds)
  },
  { label: "正在对话数量", prop: "sessionCount" },
  {
    label: "坐席状态",
    prop: "onlineStatus",
    slot: "status"
  },
  {
    label: "操作",
    fixed: "right",
    width: 180,
    slot: "operation"
  }
]);

async function onSearch() {
  if (!canViewAgentStatus.value) return;
  loading.value = true;
  try {
    const { data } = await getHomeAgentStatus({
      pageIndex: pagination.value.currentPage,
      pageSize: pagination.value.pageSize
    });
    dataList.value = data.items;
    pagination.value.total = data.total;
  } finally {
    loading.value = false;
  }
}

function handleSizeChange(val: number) {
  if (!canViewAgentStatus.value) return;
  pagination.value.pageSize = val;
  onSearch();
}

function handleCurrentChange(val: number) {
  if (!canViewAgentStatus.value) return;
  pagination.value.currentPage = val;
  onSearch();
}

async function handleStatusChange(row: AgentStatusItem, newStatus: number) {
  if (!canUpdateAgentStatus.value) return;
  const newStatusText = newStatus === 1 ? "上线" : "隐身";
  ElMessageBox.confirm(
    `确定要将客服 ${row.name} 的状态更改为 ${newStatusText} 吗？`,
    "提示",
    {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning"
    }
  ).then(async () => {
    await updateHomeAgentOnlineStatus(row.agentId, { onlineStatus: newStatus });
    // 更新当前用户状态
    useUserStoreHook().updateUserInfo();
    message(`已成功将客服 ${row.name} 的状态更改为 ${newStatusText}`, {
      type: "success"
    });
    onSearch();
  });
}

onMounted(() => {
  onSearch();
});
</script>

<template>
  <div class="main">
    <PureTableBar
      v-if="canViewAgentStatus"
      title="坐席实时状态"
      :columns="columns"
      @refresh="onSearch"
    >
      <template v-slot="{ size, dynamicColumns }">
        <pure-table
          ref="tableRef"
          align-whole="center"
          showOverflowTooltip
          table-layout="auto"
          :loading="loading"
          :size="size"
          adaptive
          :data="dataList"
          :columns="dynamicColumns"
          :pagination="pagination"
          :paginationSmall="size === 'small'"
          :header-cell-style="{
            background: 'var(--el-fill-color-light)',
            color: 'var(--el-text-color-primary)'
          }"
          @page-size-change="handleSizeChange"
          @page-current-change="handleCurrentChange"
        >
          <template #avatar="{ row }">
            <el-avatar :size="40" :src="row.avatarUrl">
              {{ row.name?.charAt(0) || "A" }}
            </el-avatar>
          </template>
          <template #status="{ row }">
            <el-tag v-if="row.onlineStatus === 1" type="success">在线</el-tag>
            <el-tag v-else-if="row.onlineStatus === 0" type="info">离线</el-tag>
            <el-tag v-else-if="row.onlineStatus === 2" type="warning"
              >隐身</el-tag
            >
          </template>
          <template #operation="{ row }">
            <el-button
              v-if="canUpdateAgentStatus && row.onlineStatus === 1"
              class="reset-margin"
              link
              type="primary"
              :size="size"
              :icon="useRenderIcon(Hide)"
              @click="handleStatusChange(row, 2)"
            >
              隐身
            </el-button>
            <el-button
              v-if="canUpdateAgentStatus && row.onlineStatus === 2"
              class="reset-margin"
              link
              type="primary"
              :size="size"
              :icon="useRenderIcon(View)"
              @click="handleStatusChange(row, 1)"
            >
              上线
            </el-button>
          </template>
        </pure-table>
      </template>
    </PureTableBar>
  </div>
</template>
