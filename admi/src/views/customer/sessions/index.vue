<script setup lang="ts">
import { ref, watch } from "vue";
import { useRouter } from "vue-router";
import dayjs from "dayjs";
import { useSession } from "./utils/hook";
import ChatMid from "@/views/chat/components/chat-mid.vue";
import ChatRight from "@/views/chat/components/chat-right.vue";
import { PureTableBar } from "@/components/RePureTableBar";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { ArrowDown, Close, ChatDotSquare } from "@element-plus/icons-vue";
import { message } from "@/utils/message";

import Refresh from "~icons/ep/refresh";
import Search from "~icons/ri/search-line";
import ChatSmile from "~icons/ri/chat-smile-2-line";
import ChatCheck from "~icons/ri/chat-check-line";
import ChatOff from "~icons/ri/chat-off-line";
import UserUnfollow from "~icons/ri/user-unfollow-line";

defineOptions({
  name: "CustomerSessions"
});

const router = useRouter();
const formRef = ref();
const tableRef = ref();

const {
  form,
  loading,
  columns,
  dataList,
  stats,
  activeTab,
  pagination,
  deviceDetection,
  onSearch,
  resetForm,
  handleSizeChange,
  handleCurrentChange,
  handleTabChange,
  handleViewDetail,
  agentOptions,
  uiForm,
  drawerVisible,
  currentRow,
  // 分配会话相关
  assignDialogVisible,
  assigningSession,
  onlineAgents,
  selectedAgentId,
  assignLoading,
  openAssignDialog,
  confirmAssign,
  closeAssignDialog
} = useSession(tableRef);

const defaultEndTime = new Date(2000, 1, 1, 23, 59, 59);

const disabledStartDate = (date: Date) => {
  if (!uiForm.endTime) return false;
  return dayjs(date).startOf("day").isAfter(dayjs(uiForm.endTime).startOf("day"));
};

const disabledEndDate = (date: Date) => {
  if (!uiForm.startTime) return false;
  return dayjs(date).startOf("day").isBefore(dayjs(uiForm.startTime).startOf("day"));
};

const rules = {
  startTime: [
    {
      validator: (_rule: any, value: string, callback: (e?: Error) => void) => {
        if (value && uiForm.endTime) {
          if (dayjs(value).isAfter(dayjs(uiForm.endTime))) {
            callback(new Error("开始时间必须小于结束时间"));
            return;
          }
        }
        callback();
      },
      trigger: ["change", "blur"]
    }
  ],
  endTime: [
    {
      validator: (_rule: any, value: string, callback: (e?: Error) => void) => {
        if (value && uiForm.startTime) {
          if (dayjs(value).isBefore(dayjs(uiForm.startTime))) {
            callback(new Error("结束时间必须大于开始时间"));
            return;
          }
        }
        callback();
      },
      trigger: ["change", "blur"]
    }
  ]
};

watch(
  () => uiForm.endTime,
  val => {
    if (!val) return;
    const d = dayjs(val);
    if (d.format("HH:mm:ss") === "00:00:00") {
      uiForm.endTime = d.endOf("day").format("YYYY-MM-DD HH:mm:ss");
    }
  }
);

watch(
  [() => uiForm.startTime, () => uiForm.endTime],
  ([s, e]) => {
    if (!s || !e) return;
    if (dayjs(s).isAfter(dayjs(e))) {
      uiForm.endTime = dayjs(s).endOf("day").format("YYYY-MM-DD HH:mm:ss");
    }
  }
);

const closeDetailDrawer = () => {
  drawerVisible.value = false;
};

const handleDetailChat = () => {
  if (currentRow.value?.sessionId) {
    router.push({
      path: "/chat",
      query: {
        sessionId: currentRow.value.sessionId,
        customerId: currentRow.value.customerId,
        userName: currentRow.value.customerName
      }
    });
    closeDetailDrawer();
  } else {
    message("未获取到会话ID，请联系管理员", { type: "error" });
  }
};

const handleUpdateUserName = (userName: string) => {
  if (currentRow.value) {
    currentRow.value.customerName = userName;
  }
};
</script>

<template>
  <div class="session-container">
    <!-- 统计卡片 -->
    <div class="stats-cards mb-4">
      <el-row :gutter="16">
        <el-col :xs="12" :sm="6">
          <el-card shadow="hover" class="stat-card">
            <div class="stat-content">
              <div class="stat-icon total">
                <IconifyIconOffline :icon="ChatSmile" />
              </div>
              <div class="stat-info">
                <div class="stat-label">总会话数</div>
                <div class="stat-value">{{ stats.totalSessions }}</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :xs="12" :sm="6">
          <el-card shadow="hover" class="stat-card">
            <div class="stat-content">
              <div class="stat-icon active">
                <IconifyIconOffline :icon="ChatCheck" />
              </div>
              <div class="stat-info">
                <div class="stat-label">进行中会话</div>
                <div class="stat-value">{{ stats.activeSessions }}</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :xs="12" :sm="6">
          <el-card shadow="hover" class="stat-card">
            <div class="stat-content">
              <div class="stat-icon finished">
                <IconifyIconOffline :icon="ChatOff" />
              </div>
              <div class="stat-info">
                <div class="stat-label">结束会话</div>
                <div class="stat-value">{{ stats.endedSessions }}</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :xs="12" :sm="6">
          <el-card shadow="hover" class="stat-card">
            <div class="stat-content">
              <div class="stat-icon unassigned">
                <IconifyIconOffline :icon="UserUnfollow" />
              </div>
              <div class="stat-info">
                <div class="stat-label">未分配会话</div>
                <div class="stat-value">{{ stats.unassignedSessions }}</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 搜索表单 -->
    <el-card shadow="never" class="search-card mb-4">
      <el-form
        ref="formRef"
        :inline="true"
        :model="uiForm"
        :rules="rules"
        class="search-form"
      >
        <el-form-item label="会话时间段" prop="startTime">
          <el-date-picker
            v-model="uiForm.startTime"
            type="datetime"
            placeholder="会话开始时间"
            value-format="YYYY-MM-DD HH:mm:ss"
            :disabled-date="disabledStartDate"
            class="w-[180px]!"
          />
        </el-form-item>
        <el-form-item label="" prop="endTime">
          <el-date-picker
            v-model="uiForm.endTime"
            type="datetime"
            placeholder="结束时间"
            value-format="YYYY-MM-DD HH:mm:ss"
            :disabled-date="disabledEndDate"
            :default-time="defaultEndTime"
            class="w-[180px]!"
          />
        </el-form-item>
        <el-form-item prop="agentIds">
          <el-select
            v-model="form.agentIds"
            placeholder="请选择关联账户"
            clearable
            class="w-[180px]!"
          >
            <el-option
              v-for="item in agentOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="" prop="keyword">
          <el-input
            v-model="form.keyword"
            placeholder="搜索会话ID、客户名称"
            clearable
            class="w-[220px]!"
          >
            <template #prefix>
              <IconifyIconOffline :icon="Search" />
            </template>
          </el-input>
        </el-form-item>
        <el-form-item>
          <el-button
            type="primary"
            :icon="useRenderIcon(Search)"
            :loading="loading"
            @click="onSearch"
          >
            搜索
          </el-button>
          <el-button :icon="useRenderIcon(Refresh)" @click="resetForm(formRef)">
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 标签页和表格 -->
    <el-card shadow="never">
      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane label="活跃会话" name="active" />
        <el-tab-pane label="历史会话" name="history" />
        <el-tab-pane label="已结束会话" name="finished" />
        <el-tab-pane label="未分配" name="unassigned" />
        <el-tab-pane label="机器人" name="robot" />
      </el-tabs>

      <PureTableBar :columns="columns" @refresh="onSearch">
        <template v-slot="{ size, dynamicColumns }">
          <pure-table
            ref="tableRef"
            row-key="id"
            adaptive
            :adaptiveConfig="{ offsetBottom: 108 }"
            align-whole="center"
            table-layout="auto"
            :loading="loading"
            :size="size"
            :data="dataList"
            :columns="dynamicColumns"
            :pagination="{ ...pagination, size }"
            :header-cell-style="{
              background: 'var(--el-fill-color-light)',
              color: 'var(--el-text-color-primary)'
            }"
            @page-size-change="handleSizeChange"
            @page-current-change="handleCurrentChange"
          >
            <template #operation="{ row }">
              <el-button
                v-if="activeTab === 'unassigned'"
                link
                type="success"
                @click="openAssignDialog(row)"
              >
                分配
              </el-button>
              <el-button link type="primary" @click="handleViewDetail(row)">
                查看详情
              </el-button>
            </template>
          </pure-table>
        </template>
      </PureTableBar>
    </el-card>
    <!--  详情 -->
    <el-drawer
      v-model="drawerVisible"
      direction="rtl"
      size="80%"
      :show-close="false"
      :close-on-click-modal="false"
      class="customer-detail-drawer"
      @closed="onSearch"
    >
      <template #header>
        <div class="drawer-header">
          <el-icon class="close-icon" @click="closeDetailDrawer"><Close /></el-icon>
          <span class="drawer-title">{{ currentRow?.customerName || '会话详情' }}</span>
        </div>
      </template>
      <div class="drawer-content">
        <div class="chat-area">
          <ChatMid
            :client-id="currentRow?.customerId"
            :sessionId="currentRow?.sessionId"
            :user-name="currentRow?.customerName"
            readonly
          />
        </div>
        <div class="info-area">
          <div class="info-content">
            <ChatRight :session-id="currentRow?.sessionId" @updateUserName="handleUpdateUserName" />
          </div>
          <div class="info-footer">
            <el-button type="primary" @click="handleDetailChat">
              <el-icon><ChatDotSquare /></el-icon>
              回聊
            </el-button>
            <el-button @click="closeDetailDrawer">关闭</el-button>
          </div>
        </div>
      </div>
    </el-drawer>

    <!-- 分配会话对话框 -->
    <el-dialog
      v-model="assignDialogVisible"
      title="分配会话"
      width="480px"
      :close-on-click-modal="false"
      @close="closeAssignDialog"
    >
      <div class="assign-dialog-content">
        <div class="session-info mb-4">
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item label="会话ID">{{ assigningSession?.sessionId }}</el-descriptions-item>
            <el-descriptions-item label="客户名称">{{ assigningSession?.customerName || '-' }}</el-descriptions-item>
            <el-descriptions-item label="来源渠道">{{ assigningSession?.channelName || assigningSession?.channelType || '-' }}</el-descriptions-item>
          </el-descriptions>
        </div>
        <el-form label-width="80px">
          <el-form-item label="目标客服" required>
            <el-select
              v-model="selectedAgentId"
              placeholder="请选择在线客服"
              filterable
              class="w-full"
            >
              <el-option
                v-for="agent in onlineAgents"
                :key="agent.id"
                :label="agent.name"
                :value="agent.id"
              />
            </el-select>
          </el-form-item>
        </el-form>
        <div class="tips text-xs text-gray-400 mt-2">
          提示: 仅显示当前在线的客服人员
        </div>
      </div>
      <template #footer>
        <el-button @click="closeAssignDialog">取消</el-button>
        <el-button
          type="primary"
          :loading="assignLoading"
          @click="confirmAssign"
        >
          确定分配
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
.session-container {
  position: relative;
  padding: 16px;
}

.stats-cards {
  .stat-card {
    border-radius: 8px;
    transition: all 0.3s;

    &:hover {
      transform: translateY(-4px);
    }

    :deep(.el-card__body) {
      padding: 20px;
    }
  }

  .stat-content {
    display: flex;
    gap: 16px;
    align-items: center;
  }

  .stat-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    font-size: 28px;
    color: white;
    border-radius: 12px;

    &.total {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }

    &.active {
      background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
    }

    &.finished {
      background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
    }

    &.unassigned {
      background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);
    }
  }

  .stat-info {
    flex: 1;
  }

  .stat-label {
    margin-bottom: 8px;
    font-size: 14px;
    color: var(--el-text-color-secondary);
  }

  .stat-value {
    font-size: 28px;
    font-weight: bold;
    color: var(--el-text-color-primary);
  }
}

.search-card {
  :deep(.el-card__body) {
    padding: 16px 20px;
  }
}

.search-form {
  :deep(.el-form-item) {
    margin-bottom: 12px;
  }
}

:deep(.el-tabs__nav-wrap::after) {
  height: 1px;
}

:deep(.el-tabs__item) {
  padding: 0 20px;
  font-size: 15px;
}

:deep(.customer-detail-drawer) {
  .el-drawer__header {
    padding: 0;
    padding-bottom: 0 !important;
    margin-bottom: 0;
    border-bottom: 1px solid var(--el-border-color-light);
  }

 .el-drawer__body {
    padding: 0;
    overflow: hidden;
  }
}

.drawer-header {
  display: flex;
  gap: 16px;
  align-items: center;
  padding: 16px 20px;

  .close-icon {
    font-size: 20px;
    color: var(--el-text-color-regular);
    cursor: pointer;
    transition: color 0.2s;

    &:hover {
      color: var(--el-text-color-primary);
    }
  }

  .drawer-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }
}

.drawer-content {
  display: flex;
  height: 100%;
}

.chat-area {
  flex: 1;
  min-width: 0;
  height: 100%;
  border-right: 1px solid var(--el-border-color-light);
}

.info-area {
  display: flex;
  flex-direction: column;
  width: 360px;
  height: 100%;
  background: #fff;
}

.info-content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.info-footer {
  display: flex;
  flex-shrink: 0;
  gap: 12px;
  justify-content: flex-end;
  padding: 12px 16px;
  background: #fff;
  border-top: 1px solid var(--el-border-color-light);

  .el-button {
    .el-icon {
      margin-right: 4px;
    }
  }
}
</style>
