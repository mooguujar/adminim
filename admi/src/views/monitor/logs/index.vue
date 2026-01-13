<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useLoginLog } from "./hooks/useLoginLog";
import { useOnlineLog } from "./hooks/useOnlineLog";
import { useOperationLog } from "./hooks/useOperationLog";
import { getPickerShortcuts } from "../utils";
import { PureTableBar } from "@/components/RePureTableBar";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";

import Delete from "~icons/ep/delete";
import Refresh from "~icons/ep/refresh";

defineOptions({
  name: "SystemLogs"
});

const activeTab = ref("login");
const formRef = ref();
const loginTableRef = ref();
const onlineTableRef = ref();
const operationTableRef = ref();

// 登录日志
const {
  form: loginForm,
  loading: loginLoading,
  columns: loginColumns,
  dataList: loginDataList,
  pagination: loginPagination,
  selectedNum: loginSelectedNum,
  onSearch: loginOnSearch,
  clearAll: loginClearAll,
  resetForm: loginResetForm,
  onbatchDel: loginOnbatchDel,
  handleSizeChange: loginHandleSizeChange,
  onSelectionCancel: loginOnSelectionCancel,
  handleCurrentChange: loginHandleCurrentChange,
  handleSelectionChange: loginHandleSelectionChange
} = useLoginLog(loginTableRef);

// 在线日志
const {
  form: onlineForm,
  loading: onlineLoading,
  columns: onlineColumns,
  dataList: onlineDataList,
  pagination: onlinePagination,
  selectedNum: onlineSelectedNum,
  onSearch: onlineOnSearch,
  clearAll: onlineClearAll,
  resetForm: onlineResetForm,
  onbatchDel: onlineOnbatchDel,
  handleSizeChange: onlineHandleSizeChange,
  onSelectionCancel: onlineOnSelectionCancel,
  handleCurrentChange: onlineHandleCurrentChange,
  handleSelectionChange: onlineHandleSelectionChange
} = useOnlineLog(onlineTableRef);

// 操作日志
const {
  form: operationForm,
  loading: operationLoading,
  columns: operationColumns,
  dataList: operationDataList,
  pagination: operationPagination,
  selectedNum: operationSelectedNum,
  onSearch: operationOnSearch,
  clearAll: operationClearAll,
  resetForm: operationResetForm,
  onbatchDel: operationOnbatchDel,
  handleSizeChange: operationHandleSizeChange,
  onSelectionCancel: operationOnSelectionCancel,
  handleCurrentChange: operationHandleCurrentChange,
  handleSelectionChange: operationHandleSelectionChange
} = useOperationLog(operationTableRef);

// 根据当前 tab 获取对应的数据
const currentForm = () => {
  if (activeTab.value === "login") return loginForm;
  if (activeTab.value === "online") return onlineForm;
  return operationForm;
};

const currentLoading = () => {
  if (activeTab.value === "login") return loginLoading;
  if (activeTab.value === "online") return onlineLoading;
  return operationLoading;
};

const currentResetForm = () => {
  if (activeTab.value === "login") return loginResetForm;
  if (activeTab.value === "online") return onlineResetForm;
  return operationResetForm;
};

const handleTabChange = (tabName: string) => {
  activeTab.value = tabName;
  // 切换 tab 时重新加载数据（如果数据为空）
  if (tabName === "login" && loginDataList.value.length === 0) {
    loginOnSearch();
  } else if (tabName === "online" && onlineDataList.value.length === 0) {
    onlineOnSearch();
  } else if (tabName === "operation" && operationDataList.value.length === 0) {
    operationOnSearch();
  }
};

// 页面初始化时加载第一个 tab 的数据
onMounted(() => {
  loginOnSearch();
});
</script>

<template>
  <div class="main">
    <!-- 登录日志搜索表单 -->
    <el-form
      v-show="activeTab === 'login'"
      ref="formRef"
      :inline="true"
      :model="loginForm"
      class="search-form bg-bg_color w-full pl-8 pt-[12px] overflow-auto"
    >
      <el-form-item label="关键词" prop="keyword">
        <el-input
          v-model="loginForm.keyword"
          placeholder="请输入关键词"
          clearable
          class="w-[150px]!"
        />
      </el-form-item>
      <el-form-item label="用户ID" prop="userId">
        <el-input
          v-model="loginForm.userId"
          placeholder="请输入用户ID"
          clearable
          type="number"
          class="w-[150px]!"
        />
      </el-form-item>
      <el-form-item label="登录状态" prop="status">
        <el-select
          v-model="loginForm.status"
          placeholder="请选择"
          clearable
          class="w-[150px]!"
        >
          <el-option label="成功" value="Success" />
          <el-option label="失败" value="Failed" />
        </el-select>
      </el-form-item>
      <el-form-item label="登录时间" prop="startTime">
        <el-date-picker
          v-model="loginForm.startTime"
          :shortcuts="getPickerShortcuts()"
          type="datetimerange"
          range-separator="至"
          start-placeholder="开始日期时间"
          end-placeholder="结束日期时间"
        />
      </el-form-item>
      <el-form-item label="IP地址" prop="ipAddress">
        <el-input
          v-model="loginForm.ipAddress"
          placeholder="请输入IP地址"
          clearable
          class="w-[150px]!"
        />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          :icon="useRenderIcon('ri:search-line')"
          :loading="loginLoading"
          @click="loginOnSearch"
        >
          搜索
        </el-button>
        <el-button
          :icon="useRenderIcon(Refresh)"
          @click="loginResetForm(formRef)"
        >
          重置
        </el-button>
      </el-form-item>
    </el-form>

    <!-- 在线日志搜索表单 -->
    <el-form
      v-show="activeTab === 'online'"
      ref="formRef"
      :inline="true"
      :model="onlineForm"
      class="search-form bg-bg_color w-full pl-8 pt-[12px] overflow-auto"
    >
      <el-form-item label="关键词" prop="keyword">
        <el-input
          v-model="onlineForm.keyword"
          placeholder="请输入关键词"
          clearable
          class="w-[150px]!"
        />
      </el-form-item>
      <el-form-item label="用户ID" prop="userId">
        <el-input
          v-model="onlineForm.userId"
          placeholder="请输入用户ID"
          clearable
          type="number"
          class="w-[150px]!"
        />
      </el-form-item>
      <el-form-item label="在线状态" prop="status">
        <el-select
          v-model="onlineForm.status"
          placeholder="请选择"
          clearable
          class="w-[150px]!"
        >
          <el-option label="在线" value="Online" />
          <el-option label="离线" value="Offline" />
        </el-select>
      </el-form-item>
      <el-form-item label="登录时间" prop="startTime">
        <el-date-picker
          v-model="onlineForm.startTime"
          :shortcuts="getPickerShortcuts()"
          type="datetimerange"
          range-separator="至"
          start-placeholder="开始日期时间"
          end-placeholder="结束日期时间"
        />
      </el-form-item>
      <el-form-item label="IP地址" prop="ipAddress">
        <el-input
          v-model="onlineForm.ipAddress"
          placeholder="请输入IP地址"
          clearable
          class="w-[150px]!"
        />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          :icon="useRenderIcon('ri:search-line')"
          :loading="onlineLoading"
          @click="onlineOnSearch"
        >
          搜索
        </el-button>
        <el-button
          :icon="useRenderIcon(Refresh)"
          @click="onlineResetForm(formRef)"
        >
          重置
        </el-button>
      </el-form-item>
    </el-form>

    <!-- 操作日志搜索表单 -->
    <el-form
      v-show="activeTab === 'operation'"
      ref="formRef"
      :inline="true"
      :model="operationForm"
      class="search-form bg-bg_color w-full pl-8 pt-[12px] overflow-auto"
    >
      <el-form-item label="关键词" prop="keyword">
        <el-input
          v-model="operationForm.keyword"
          placeholder="请输入关键词"
          clearable
          class="w-[150px]!"
        />
      </el-form-item>
      <el-form-item label="用户ID" prop="userId">
        <el-input
          v-model="operationForm.userId"
          placeholder="请输入用户ID"
          clearable
          type="number"
          class="w-[150px]!"
        />
      </el-form-item>
      <el-form-item label="操作模块" prop="module">
        <el-input
          v-model="operationForm.module"
          placeholder="请输入操作模块"
          clearable
          class="w-[150px]!"
        />
      </el-form-item>
      <el-form-item label="操作类型" prop="operationType">
        <el-input
          v-model="operationForm.operationType"
          placeholder="请输入操作类型"
          clearable
          class="w-[150px]!"
        />
      </el-form-item>
      <el-form-item label="操作状态" prop="status">
        <el-select
          v-model="operationForm.status"
          placeholder="请选择"
          clearable
          class="w-[150px]!"
        >
          <el-option label="成功" value="Success" />
          <el-option label="失败" value="Failed" />
        </el-select>
      </el-form-item>
      <el-form-item label="操作时间" prop="startTime">
        <el-date-picker
          v-model="operationForm.startTime"
          :shortcuts="getPickerShortcuts()"
          type="datetimerange"
          range-separator="至"
          start-placeholder="开始日期时间"
          end-placeholder="结束日期时间"
        />
      </el-form-item>
      <el-form-item label="IP地址" prop="ipAddress">
        <el-input
          v-model="operationForm.ipAddress"
          placeholder="请输入IP地址"
          clearable
          class="w-[150px]!"
        />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          :icon="useRenderIcon('ri:search-line')"
          :loading="operationLoading"
          @click="operationOnSearch"
        >
          搜索
        </el-button>
        <el-button
          :icon="useRenderIcon(Refresh)"
          @click="operationResetForm(formRef)"
        >
          重置
        </el-button>
      </el-form-item>
    </el-form>

    <!-- Tab 切换和表格 -->
    <el-card shadow="never">
      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane label="登录日志" name="login" />
        <el-tab-pane label="在线日志" name="online" />
        <el-tab-pane label="操作日志" name="operation" />
      </el-tabs>

      <!-- 登录日志表格 -->
      <div v-show="activeTab === 'login'">
        <PureTableBar
          title="登录日志"
          :columns="loginColumns"
          @refresh="loginOnSearch"
        >
          <template #buttons>
            <el-popconfirm
              title="确定要删除所有日志数据吗？"
              @confirm="loginClearAll"
            >
              <template #reference>
                <el-button type="danger" :icon="useRenderIcon(Delete)">
                  清空日志
                </el-button>
              </template>
            </el-popconfirm>
          </template>
          <template v-slot="{ size, dynamicColumns }">
            <div
              v-if="loginSelectedNum > 0"
              v-motion-fade
              class="bg-[var(--el-fill-color-light)] w-full h-[46px] mb-2 pl-4 flex items-center"
            >
              <div class="flex-auto">
                <span
                  style="font-size: var(--el-font-size-base)"
                  class="text-[rgba(42,46,54,0.5)] dark:text-[rgba(220,220,242,0.5)]"
                >
                  已选 {{ loginSelectedNum }} 项
                </span>
                <el-button type="primary" text @click="loginOnSelectionCancel">
                  取消选择
                </el-button>
              </div>
              <el-popconfirm title="是否确认删除?" @confirm="loginOnbatchDel">
                <template #reference>
                  <el-button type="danger" text class="mr-1!">
                    批量删除
                  </el-button>
                </template>
              </el-popconfirm>
            </div>
            <pure-table
              ref="loginTableRef"
              row-key="id"
              alignWhole="center"
              table-layout="auto"
              :loading="loginLoading"
              :size="size"
              adaptive
              :adaptiveConfig="{ offsetBottom: 108 }"
              :data="loginDataList"
              :columns="dynamicColumns"
              :pagination="{ ...loginPagination, size }"
              :header-cell-style="{
                background: 'var(--el-fill-color-light)',
                color: 'var(--el-text-color-primary)'
              }"
              @selection-change="loginHandleSelectionChange"
              @page-size-change="loginHandleSizeChange"
              @page-current-change="loginHandleCurrentChange"
            />
          </template>
        </PureTableBar>
      </div>

      <!-- 在线日志表格 -->
      <div v-show="activeTab === 'online'">
        <PureTableBar
          title="在线日志"
          :columns="onlineColumns"
          @refresh="onlineOnSearch"
        >
          <template #buttons>
            <el-popconfirm
              title="确定要删除所有日志数据吗？"
              @confirm="onlineClearAll"
            >
              <template #reference>
                <el-button type="danger" :icon="useRenderIcon(Delete)">
                  清空日志
                </el-button>
              </template>
            </el-popconfirm>
          </template>
          <template v-slot="{ size, dynamicColumns }">
            <div
              v-if="onlineSelectedNum > 0"
              v-motion-fade
              class="bg-[var(--el-fill-color-light)] w-full h-[46px] mb-2 pl-4 flex items-center"
            >
              <div class="flex-auto">
                <span
                  style="font-size: var(--el-font-size-base)"
                  class="text-[rgba(42,46,54,0.5)] dark:text-[rgba(220,220,242,0.5)]"
                >
                  已选 {{ onlineSelectedNum }} 项
                </span>
                <el-button type="primary" text @click="onlineOnSelectionCancel">
                  取消选择
                </el-button>
              </div>
              <el-popconfirm title="是否确认删除?" @confirm="onlineOnbatchDel">
                <template #reference>
                  <el-button type="danger" text class="mr-1!">
                    批量删除
                  </el-button>
                </template>
              </el-popconfirm>
            </div>
            <pure-table
              ref="onlineTableRef"
              row-key="id"
              alignWhole="center"
              table-layout="auto"
              :loading="onlineLoading"
              :size="size"
              adaptive
              :adaptiveConfig="{ offsetBottom: 108 }"
              :data="onlineDataList"
              :columns="dynamicColumns"
              :pagination="{ ...onlinePagination, size }"
              :header-cell-style="{
                background: 'var(--el-fill-color-light)',
                color: 'var(--el-text-color-primary)'
              }"
              @selection-change="onlineHandleSelectionChange"
              @page-size-change="onlineHandleSizeChange"
              @page-current-change="onlineHandleCurrentChange"
            />
          </template>
        </PureTableBar>
      </div>

      <!-- 操作日志表格 -->
      <div v-show="activeTab === 'operation'">
        <PureTableBar
          title="操作日志"
          :columns="operationColumns"
          @refresh="operationOnSearch"
        >
          <template #buttons>
            <el-popconfirm
              title="确定要删除所有日志数据吗？"
              @confirm="operationClearAll"
            >
              <template #reference>
                <el-button type="danger" :icon="useRenderIcon(Delete)">
                  清空日志
                </el-button>
              </template>
            </el-popconfirm>
          </template>
          <template v-slot="{ size, dynamicColumns }">
            <div
              v-if="operationSelectedNum > 0"
              v-motion-fade
              class="bg-[var(--el-fill-color-light)] w-full h-[46px] mb-2 pl-4 flex items-center"
            >
              <div class="flex-auto">
                <span
                  style="font-size: var(--el-font-size-base)"
                  class="text-[rgba(42,46,54,0.5)] dark:text-[rgba(220,220,242,0.5)]"
                >
                  已选 {{ operationSelectedNum }} 项
                </span>
                <el-button
                  type="primary"
                  text
                  @click="operationOnSelectionCancel"
                >
                  取消选择
                </el-button>
              </div>
              <el-popconfirm
                title="是否确认删除?"
                @confirm="operationOnbatchDel"
              >
                <template #reference>
                  <el-button type="danger" text class="mr-1!">
                    批量删除
                  </el-button>
                </template>
              </el-popconfirm>
            </div>
            <pure-table
              ref="operationTableRef"
              row-key="id"
              alignWhole="center"
              table-layout="auto"
              :loading="operationLoading"
              :size="size"
              adaptive
              :adaptiveConfig="{ offsetBottom: 108 }"
              :data="operationDataList"
              :columns="dynamicColumns"
              :pagination="{ ...operationPagination, size }"
              :header-cell-style="{
                background: 'var(--el-fill-color-light)',
                color: 'var(--el-text-color-primary)'
              }"
              @selection-change="operationHandleSelectionChange"
              @page-size-change="operationHandleSizeChange"
              @page-current-change="operationHandleCurrentChange"
            />
          </template>
        </PureTableBar>
      </div>
    </el-card>
  </div>
</template>

<style lang="scss" scoped>
:deep(.el-dropdown-menu__item i) {
  margin: 0;
}

.main-content {
  margin: 24px 24px 0 !important;
}

.search-form {
  :deep(.el-form-item) {
    margin-bottom: 12px;
  }
}
</style>
