<script setup lang="ts">
import { ref, onMounted, computed, nextTick } from "vue";
import { useLoginLog } from "./hooks/useLoginLog";
import { useOnlineLog } from "./hooks/useOnlineLog";
import { useOperationLog } from "./hooks/useOperationLog";
import { useServiceLog } from "./hooks/useServiceLog";
import { getPickerShortcuts } from "../utils";
import { PureTableBar } from "@/components/RePureTableBar";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { getOperationModules } from "@/api/logs";
import { hasPerms } from "@/utils/auth";

import Delete from "~icons/ep/delete";
import Refresh from "~icons/ep/refresh";

defineOptions({
  name: "SystemLogs"
});

type SystemLogsTabName = "login" | "online" | "operation" | "service";

const activeTab = ref<SystemLogsTabName>("login");
const loginFormRef = ref();
const onlineFormRef = ref();
const operationFormRef = ref();
const serviceFormRef = ref();
const loginTableRef = ref();
const onlineTableRef = ref();
const operationTableRef = ref();
const serviceTableRef = ref();
const operationModuleOptions = ref<string[]>([]);
const canViewLogin = computed(() => hasPerms("SYSTEM_LOGS_LOGIN_VIEW"));
const canViewOnline = computed(() => hasPerms("SYSTEM_LOGS_ONLINE_VIEW"));
const canViewOperation = computed(() => hasPerms("SYSTEM_LOGS_OPERATION_VIEW"));
const canViewService = computed(() => hasPerms("SYSTEM_LOGS_SERVICE_VIEW"));
const canDeleteLogin = computed(() => hasPerms("SYSTEM_LOGS_LOGIN_DELETE"));
const canDeleteOnline = computed(() => hasPerms("SYSTEM_LOGS_ONLINE_DELETE"));
const canDeleteOperation = computed(() =>
  hasPerms("SYSTEM_LOGS_OPERATION_DELETE")
);
const canDeleteService = computed(() => hasPerms("SYSTEM_LOGS_SERVICE_DELETE"));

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

// 客户分配记录日志
const {
  form: serviceForm,
  loading: serviceLoading,
  columns: serviceColumns,
  dataList: serviceDataList,
  pagination: servicePagination,
  selectedNum: serviceSelectedNum,
  onSearch: serviceOnSearch,
  clearAll: serviceClearAll,
  resetForm: serviceResetForm,
  onbatchDel: serviceOnbatchDel,
  handleSizeChange: serviceHandleSizeChange,
  onSelectionCancel: serviceOnSelectionCancel,
  handleCurrentChange: serviceHandleCurrentChange,
  handleSelectionChange: serviceHandleSelectionChange
} = useServiceLog(serviceTableRef);

const getFirstViewableTab = (): SystemLogsTabName | null => {
  if (canViewLogin.value) return "login";
  if (canViewOnline.value) return "online";
  if (canViewOperation.value) return "operation";
  if (canViewService.value) return "service";
  return null;
};

const hasViewPermForTab = (tabName: SystemLogsTabName) => {
  if (tabName === "login") return canViewLogin.value;
  if (tabName === "online") return canViewOnline.value;
  if (tabName === "operation") return canViewOperation.value;
  return canViewService.value;
};

const ensureOperationModulesLoaded = async () => {
  if (!canViewOperation.value) return;
  if (operationModuleOptions.value.length > 0) return;
  try {
    const res = await getOperationModules();
    operationModuleOptions.value = res?.data || [];
  } catch {
    operationModuleOptions.value = [];
  }
};

const loadTabData = async (tabName: SystemLogsTabName) => {
  if (!hasViewPermForTab(tabName)) return;

  if (tabName === "login") return loginOnSearch();
  if (tabName === "online") return onlineOnSearch();
  if (tabName === "operation") {
    await ensureOperationModulesLoaded();
    return operationOnSearch();
  }
  return serviceOnSearch();
};

// 根据当前 tab 获取对应的数据
const currentForm = () => {
  if (activeTab.value === "login") return loginForm;
  if (activeTab.value === "online") return onlineForm;
  if (activeTab.value === "service") return serviceForm;
  return operationForm;
};

const currentLoading = () => {
  if (activeTab.value === "login") return loginLoading;
  if (activeTab.value === "online") return onlineLoading;
  if (activeTab.value === "service") return serviceLoading;
  return operationLoading;
};

const currentResetForm = () => {
  if (activeTab.value === "login") return loginResetForm;
  if (activeTab.value === "online") return onlineResetForm;
  if (activeTab.value === "service") return serviceResetForm;
  return operationResetForm;
};

const recalcActiveTableHeight = async (tabName: SystemLogsTabName) => {
  await nextTick();
  requestAnimationFrame(() => {
    const tableRefMap = {
      login: loginTableRef,
      online: onlineTableRef,
      operation: operationTableRef,
      service: serviceTableRef
    } as const;
    tableRefMap[tabName]?.value?.setAdaptive?.();
  });
};

const handleTabChange = (tabName: string) => {
  if (
    tabName !== "login" &&
    tabName !== "online" &&
    tabName !== "operation" &&
    tabName !== "service"
  ) {
    return;
  }

  if (!hasViewPermForTab(tabName)) {
    const fallbackTab = getFirstViewableTab();
    if (fallbackTab) activeTab.value = fallbackTab;
    return;
  }

  activeTab.value = tabName;
  // 切换 tab 时重新加载数据（如果数据为空）
  if (tabName === "login" && loginDataList.value.length === 0) {
    loadTabData("login");
  } else if (tabName === "online" && onlineDataList.value.length === 0) {
    loadTabData("online");
  } else if (tabName === "operation" && operationDataList.value.length === 0) {
    loadTabData("operation");
  } else if (tabName === "service" && serviceDataList.value.length === 0) {
    loadTabData("service");
  }

  void recalcActiveTableHeight(tabName);
};

// 页面初始化时加载第一个 tab 的数据
onMounted(() => {
  const initialTab = getFirstViewableTab();
  if (!initialTab) return;
  activeTab.value = initialTab;
  loadTabData(initialTab);
  void recalcActiveTableHeight(initialTab);
});
</script>

<template>
  <div class="main">
    <!-- 登录日志搜索表单 -->
    <el-form
      v-if="activeTab === 'login' && canViewLogin"
      ref="loginFormRef"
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
      <el-form-item label="登录状态" prop="status">
        <el-select
          v-model="loginForm.status"
          placeholder="请选择"
          clearable
          class="w-[150px]!"
        >
          <el-option label="成功" value="success" />
          <el-option label="失败" value="failed" />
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
      <el-form-item>
        <el-button
          type="primary"
          :icon="useRenderIcon('ri:search-line')"
          :loading="loginLoading"
          @click="() => loadTabData('login')"
        >
          搜索
        </el-button>
        <el-button
          :icon="useRenderIcon(Refresh)"
          @click="loginResetForm(loginFormRef)"
        >
          重置
        </el-button>
      </el-form-item>
    </el-form>

    <!-- 在线日志搜索表单 -->
    <el-form
      v-if="activeTab === 'online' && canViewOnline"
      ref="onlineFormRef"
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
      <el-form-item>
        <el-button
          type="primary"
          :icon="useRenderIcon('ri:search-line')"
          :loading="onlineLoading"
          @click="() => loadTabData('online')"
        >
          搜索
        </el-button>
        <el-button
          :icon="useRenderIcon(Refresh)"
          @click="onlineResetForm(onlineFormRef)"
        >
          重置
        </el-button>
      </el-form-item>
    </el-form>

    <!-- 操作日志搜索表单 -->
    <el-form
      v-if="activeTab === 'operation' && canViewOperation"
      ref="operationFormRef"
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
      <el-form-item label="操作模块" prop="module">
        <el-select
          v-model="operationForm.module"
          placeholder="请选择操作模块"
          clearable
          filterable
          class="w-[150px]!"
        >
          <el-option
            v-for="m in operationModuleOptions"
            :key="m"
            :label="m"
            :value="m"
          />
        </el-select>
      </el-form-item>
	      <el-form-item label="操作状态" prop="status">
	        <el-select
	          v-model="operationForm.status"
	          placeholder="请选择"
	          clearable
	          class="w-[150px]!"
	        >
	          <el-option label="成功" value="success" />
	          <el-option label="失败" value="failed" />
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
      <el-form-item>
        <el-button
          type="primary"
          :icon="useRenderIcon('ri:search-line')"
          :loading="operationLoading"
          @click="() => loadTabData('operation')"
        >
          搜索
        </el-button>
        <el-button
          :icon="useRenderIcon(Refresh)"
          @click="operationResetForm(operationFormRef)"
        >
          重置
        </el-button>
      </el-form-item>
    </el-form>

    <!-- 客户分配记录日志搜索表单 -->
    <el-form
      v-if="activeTab === 'service' && canViewService"
      ref="serviceFormRef"
      :inline="true"
      :model="serviceForm"
      class="search-form bg-bg_color w-full pl-8 pt-[12px] overflow-auto"
    >
      <el-form-item label="客服" prop="userName">
        <el-input
          v-model="serviceForm.userName"
          placeholder="请输入客服姓名或账号"
          clearable
          class="w-[150px]!"
        />
      </el-form-item>
      <el-form-item label="客户名称" prop="customerName">
        <el-input
          v-model="serviceForm.customerName"
          placeholder="请输入客户名称"
          clearable
          class="w-[150px]!"
        />
      </el-form-item>
      <el-form-item label="操作时间" prop="startTime">
        <el-date-picker
          v-model="serviceForm.startTime"
          :shortcuts="getPickerShortcuts()"
          type="datetimerange"
          range-separator="至"
          start-placeholder="开始日期时间"
          end-placeholder="结束日期时间"
        />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          :icon="useRenderIcon('ri:search-line')"
          :loading="serviceLoading"
          @click="() => loadTabData('service')"
        >
          搜索
        </el-button>
        <el-button
          :icon="useRenderIcon(Refresh)"
          @click="serviceResetForm(serviceFormRef)"
        >
          重置
        </el-button>
      </el-form-item>
    </el-form>

    <!-- Tab 切换和表格 -->
    <el-card shadow="never">
      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane v-if="canViewLogin" label="登录日志" name="login" />
        <el-tab-pane v-if="canViewOnline" label="在线日志" name="online" />
        <el-tab-pane
          v-if="canViewOperation"
          label="操作日志"
          name="operation"
        />
        <el-tab-pane
          v-if="canViewService"
          label="客户分配记录"
          name="service"
        />
      </el-tabs>

      <el-empty
        v-if="
          !canViewLogin &&
          !canViewOnline &&
          !canViewOperation &&
          !canViewService
        "
        description="暂无查看权限"
      />

      <!-- 登录日志表格 -->
      <div v-if="canViewLogin" v-show="activeTab === 'login'">
        <PureTableBar
          title="登录日志"
          :columns="loginColumns"
          @refresh="() => loadTabData('login')"
        >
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
              <el-popconfirm
                v-if="canDeleteLogin"
                title="是否确认删除?"
                @confirm="loginOnbatchDel"
              >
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
      <div v-if="canViewOnline" v-show="activeTab === 'online'">
        <PureTableBar
          title="在线日志"
          :columns="onlineColumns"
          @refresh="() => loadTabData('online')"
        >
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
              <el-popconfirm
                v-if="canDeleteOnline"
                title="是否确认删除?"
                @confirm="onlineOnbatchDel"
              >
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
      <div v-if="canViewOperation" v-show="activeTab === 'operation'">
        <PureTableBar
          title="操作日志"
          :columns="operationColumns"
          @refresh="() => loadTabData('operation')"
        >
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
                v-if="canDeleteOperation"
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

      <!-- 客户分配记录日志表格 -->
      <div v-if="canViewService" v-show="activeTab === 'service'">
        <PureTableBar
          title="客户分配记录"
          :columns="serviceColumns"
          @refresh="() => loadTabData('service')"
        >
          <template v-slot="{ size, dynamicColumns }">
            <div
              v-if="serviceSelectedNum > 0"
              v-motion-fade
              class="bg-[var(--el-fill-color-light)] w-full h-[46px] mb-2 pl-4 flex items-center"
            >
              <div class="flex-auto">
                <span
                  style="font-size: var(--el-font-size-base)"
                  class="text-[rgba(42,46,54,0.5)] dark:text-[rgba(220,220,242,0.5)]"
                >
                  已选 {{ serviceSelectedNum }} 项
                </span>
                <el-button
                  type="primary"
                  text
                  @click="serviceOnSelectionCancel"
                >
                  取消选择
                </el-button>
              </div>
              <el-popconfirm
                v-if="canDeleteService"
                title="是否确认删除?"
                @confirm="serviceOnbatchDel"
              >
                <template #reference>
                  <el-button type="danger" text class="mr-1!">
                    批量删除
                  </el-button>
                </template>
              </el-popconfirm>
            </div>
            <pure-table
              ref="serviceTableRef"
              row-key="id"
              alignWhole="center"
              table-layout="auto"
              :loading="serviceLoading"
              :size="size"
              adaptive
              :adaptiveConfig="{ offsetBottom: 108 }"
              :data="serviceDataList"
              :columns="dynamicColumns"
              :pagination="{ ...servicePagination, size }"
              :header-cell-style="{
                background: 'var(--el-fill-color-light)',
                color: 'var(--el-text-color-primary)'
              }"
              @selection-change="serviceHandleSelectionChange"
              @page-size-change="serviceHandleSizeChange"
              @page-current-change="serviceHandleCurrentChange"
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
