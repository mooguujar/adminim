<script setup lang="ts">
import { ref, computed } from "vue";
import { useCustomer } from "./utils/hook";
import AddCustomerDialog from "./components/AddCustomerDialog.vue";
import BatchTagDialog from "./components/BatchTagDialog.vue";
import BatchMessageDialog from "./components/BatchMessageDialog.vue";
import ChatMid from "@/views/chat/components/chat-mid.vue";
import ChatRight from "@/views/chat/components/chat-right.vue";
import { PureTableBar } from "@/components/RePureTableBar";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { Close, ChatDotSquare } from "@element-plus/icons-vue";
import Search from "~icons/ep/search";
import Refresh from "~icons/ep/refresh";
import Plus from "~icons/ep/plus";
import View from "~icons/ep/view";
import ChatDotRound from "~icons/ep/chat-dot-round";
import CollectionTag from "~icons/ep/collection-tag";
import ChatLineRound from "~icons/ep/chat-line-round";
import { message } from "@/utils/message";
import { hasPerms } from "@/utils/auth";

defineOptions({
  name: "CustomerList"
});

const formRef = ref();
const tableRef = ref();

const {
  form,
  loading,
  columns,
  dataList,
  pagination,
  onSearch,
  resetForm,
  handleSizeChange,
  handleCurrentChange,
  handleViewDetail,
  handleChat,
  activeView,
  handleViewChange,
  filterOptions,
  addDialogVisible,
  selectedRows,
  handleSelectionChange,
  handleBatchTag,
  handleBatchMessage,
  batchTagDialogVisible,
  batchMessageDialogVisible,
  detailDrawerVisible,
  currentDetailCustomer
} = useCustomer(tableRef);

const canAddCustomer = computed(() => hasPerms("CUSTOMER_LIST_ADD"));
const canImportCustomer = computed(() => hasPerms("CUSTOMER_LIST_IMPORT"));
const canOpenAddDialog = computed(
  () => canAddCustomer.value || canImportCustomer.value
);

const closeDetailDrawer = () => {
  detailDrawerVisible.value = false;
};

const handleUpdateUserName = (userName: string) => {
  console.log(100444 , userName);
  currentDetailCustomer.value.userName = userName;
};
const handleDetailChat = () => {
  if (currentDetailCustomer.value.sessionId) {
    handleChat({
      id: currentDetailCustomer.value.clientId,
      customerName: currentDetailCustomer.value.userName,
      sessionId: currentDetailCustomer.value.sessionId
    });
    closeDetailDrawer();
  }else{
    message("未获取到会话ID，请联系管理员", { type: "error" });
  }
};
</script>

<template>
  <el-container style="height: 100%">
    <el-aside width="220px" class="customer-aside bg-white h-full">
      <div class="p-4">
        <div class="font-bold mb-4 text-gray-700">客户视图</div>
        <div class="space-y-1">
          <div
            class="view-item"
            :class="{ active: activeView === 'all' }"
            @click="handleViewChange('all')"
          >
            全部客户
          </div>
          <div
            class="view-item"
            :class="{ active: activeView === 'my' }"
            @click="handleViewChange('my')"
          >
            我的客户
          </div>
        </div>
      </div>
    </el-aside>
    <el-main>
      <div class="main">
        <el-form
          ref="formRef"
          :inline="true"
          :model="form"
          class="search-form bg-bg_color w-[99/100] pl-8 pt-[12px]"
        >
          <el-form-item label="" prop="keyword">
            <el-input
              v-model="form.keyword"
              placeholder="搜索客户（名称、邮箱、手机）"
              clearable
              class="!w-[260px]"
            >
              <template #prefix>
                <IconifyIconOffline :icon="Search" />
              </template>
            </el-input>
          </el-form-item>
          <el-form-item label="" prop="country">
            <el-select
              v-model="form.country"
              placeholder="国家"
              clearable
              class="!w-[120px]"
            >
              <el-option
                v-for="country in filterOptions.countries"
                :key="country.value"
                :label="country.label"
                :value="country.value"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="" prop="language">
            <el-select
              v-model="form.language"
              placeholder="语言"
              clearable
              class="!w-[120px]"
            >
              <el-option
                v-for="language in filterOptions.languages"
                :key="language.value"
                :label="language.label"
                :value="language.value"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="" prop="channel">
            <el-select
              v-model="form.channel"
              placeholder="渠道"
              clearable
              class="!w-[120px]"
            >
              <el-option
                v-for="channel in filterOptions.channels"
                :key="channel.value"
                :label="channel.label"
                :value="channel.value"
              />
            </el-select>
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
            <el-button
              :icon="useRenderIcon(Refresh)"
              @click="resetForm(formRef)"
            >
              重置
            </el-button>
          </el-form-item>
          <el-form-item v-if="selectedRows.length > 0">
            <el-button
              :icon="useRenderIcon(CollectionTag)"
              @click="handleBatchTag"
            >
              批量打标签 ({{ selectedRows.length }})
            </el-button>
            <el-button
              :icon="useRenderIcon(ChatLineRound)"
              @click="handleBatchMessage"
            >
              批量发送消息 ({{ selectedRows.length }})
            </el-button>
          </el-form-item>
          <el-form-item class="!ml-auto">
            <el-button
              v-if="canOpenAddDialog"
              type="primary"
              :icon="useRenderIcon(Plus)"
              @click="addDialogVisible = true"
            >
              新增客户
            </el-button>
          </el-form-item>
        </el-form>

        <PureTableBar title="客户列表" :columns="columns" @refresh="onSearch">
          <template v-slot="{ size, dynamicColumns }">
            <pure-table
              ref="tableRef"
              row-key="id"
              adaptive
              align-whole="center"
              table-layout="auto"
              :loading="loading"
              :size="size"
              :data="dataList"
              :columns="dynamicColumns"
              :pagination="pagination"
              :paginationSmall="size === 'small' ? true : false"
              :header-cell-style="{
                background: 'var(--el-fill-color-light)',
                color: 'var(--el-text-color-primary)'
              }"
              @page-size-change="handleSizeChange"
              @page-current-change="handleCurrentChange"
              @selection-change="handleSelectionChange"
            >
              <template #operation="{ row }">
                <div v-if="!row.sessionId" class="flex items-center justify-center gap-2"><span class="text-gray-400">--</span></div>
                <el-button
                  v-if="row.sessionId"
                  class="reset-margin"
                  link
                  type="primary"
                  :size="size"
                  :icon="useRenderIcon(View)"
                  @click="handleViewDetail(row)"
                >
                  详情
                </el-button>
                <el-button
                  v-if="row.sessionId"
                  class="reset-margin"
                  link
                  type="primary"
                  :size="size"
                  :icon="useRenderIcon(ChatDotRound)"
                  @click="handleChat(row)"
                >
                  回聊
                </el-button>
              </template>
            </pure-table>
          </template>
        </PureTableBar>
      </div>
    </el-main>

    <!-- Add Customer Dialog -->
    <AddCustomerDialog
      v-model:visible="addDialogVisible"
      :filter-options="filterOptions"
      :can-add="canAddCustomer"
      :can-import="canImportCustomer"
      @success="onSearch"
    />

    <!-- Batch Tag Dialog -->
    <BatchTagDialog
      v-model:visible="batchTagDialogVisible"
      :selected-customers="selectedRows"
      @success="onSearch"
    />

    <!-- Batch Message Dialog -->
    <BatchMessageDialog
      v-model:visible="batchMessageDialogVisible"
      :selected-customers="selectedRows"
      @success="onSearch"
    />

    <!--  详情 -->
    <el-drawer
      v-model="detailDrawerVisible"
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
          <span class="drawer-title">{{ currentDetailCustomer.userName }}</span>
        </div>
      </template>
      <div class="drawer-content">
        <div class="chat-area">
          <ChatMid
            :client-id="currentDetailCustomer.clientId"
            :sessionId="currentDetailCustomer.sessionId"
            :user-name="currentDetailCustomer.userName"
            readonly
          />
        </div>
        <div class="info-area">
          <div class="info-content">
            <ChatRight :session-id="currentDetailCustomer.sessionId" @updateUserName="handleUpdateUserName" />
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
  </el-container>
</template>

<style scoped lang="scss">
:deep(.el-dropdown-menu__item i) {
  margin: 0;
}

.search-form {
  :deep(.el-form-item) {
    margin-bottom: 12px;
  }
}

:deep(.cell-center) {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: center;
}

:deep(.cell-left) {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: flex-start;
  padding-left: 8px;
}
</style>

<style scoped>
.customer-aside {
  border-right: 1px solid var(--el-border-color);
}

.view-item {
  position: relative;
  padding: 10px 16px;
  font-size: 14px;
  color: var(--el-text-color-regular);
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.3s;

  &:hover {
    background-color: var(--el-fill-color-light);
  }

  &.active {
    font-weight: 500;
    color: var(--el-color-primary);
    background-color: var(--el-color-primary-light-9);

    &::before {
      position: absolute;
      top: 50%;
      left: 0;
      width: 3px;
      height: 16px;
      content: "";
      background-color: var(--el-color-primary);
      border-radius: 0 2px 2px 0;
      transform: translateY(-50%);
    }
  }
}

:deep(.customer-detail-drawer) {
  :deep(.el-drawer__header) {
    padding: 0;
    margin-bottom: 0;
    border-bottom: 1px solid var(--el-border-color-light);
  }

  :deep(.el-drawer__body) {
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
