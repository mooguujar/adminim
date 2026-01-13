<script setup lang="ts">
import { useIntegration } from "./utils/hook";
import { ref, computed, nextTick, onMounted } from "vue";
import { PureTableBar } from "@/components/RePureTableBar";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { hasPerms } from "@/utils/auth";
import {
  delay,
  subBefore,
  deviceDetection,
  useResizeObserver
} from "@pureadmin/utils";

import Delete from "~icons/ep/delete";
import EditPen from "~icons/ep/edit-pen";
import AddFill from "~icons/ri/add-circle-line";
import View from "~icons/ep/view";
import DocumentCopy from "~icons/ep/document-copy";
import Setting from "~icons/ep/setting";

defineOptions({
  name: "Integration"
});

const iconClass = computed(() => {
  return [
    "w-[22px]",
    "h-[22px]",
    "flex",
    "justify-center",
    "items-center",
    "outline-hidden",
    "rounded-[4px]",
    "cursor-pointer",
    "transition-colors",
    "hover:bg-[#0000000f]",
    "dark:hover:bg-[#ffffff1f]",
    "dark:hover:text-[#ffffffd9]"
  ];
});

const formRef = ref();
const tableRef = ref();
const contentRef = ref();

const canAdd = computed(() => hasPerms("INTEGRATION_ADD"));
const canEdit = computed(() => hasPerms("INTEGRATION_EDIT"));
const canDelete = computed(() => hasPerms("INTEGRATION_DELETE"));

const {
  form,
  loading,
  columns,
  dataList,
  pagination,
  onSearch,
  resetForm,
  openDialog,
  handleDelete,
  handlePreview,
  handleCopy,
  handleConfig,
  handleSizeChange,
  handleCurrentChange,
  handleSelectionChange
} = useIntegration(tableRef);
</script>

<template>
  <div class="main">
    <el-form
      ref="formRef"
      :inline="true"
      :model="form"
      class="search-form bg-bg_color w-[99/100] pl-8 pt-[12px] overflow-auto"
    >
      <el-form-item label="插件名称：" prop="pluginName">
        <el-input
          v-model="form.pluginName"
          placeholder="请输入插件名称"
          clearable
          class="!w-[180px]"
        />
      </el-form-item>
      <el-form-item label="绑定类型：" prop="bindType">
        <el-select
          v-model="form.bindType"
          placeholder="请选择绑定类型"
          clearable
          class="!w-[180px]"
        >
          <el-option label="绑定客服部门" value="dept" />
          <el-option label="绑定客服人员" value="user" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态：" prop="status">
        <el-select
          v-model="form.status"
          placeholder="请选择状态"
          clearable
          class="!w-[180px]"
        >
          <el-option label="启用" :value="1" />
          <el-option label="停用" :value="0" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          :icon="useRenderIcon('ri:search-line')"
          :loading="loading"
          @click="onSearch"
        >
          搜索
        </el-button>
        <el-button :icon="useRenderIcon(Delete)" @click="resetForm(formRef)">
          重置
        </el-button>
      </el-form-item>
    </el-form>

    <div ref="contentRef" class="flex flex-col w-full h-full mt-2">
      <PureTableBar title="集成管理" :columns="columns" @refresh="onSearch">
        <template #buttons>
          <el-button
            v-if="canAdd"
            type="primary"
            :icon="useRenderIcon(AddFill)"
            @click="openDialog()"
          >
            新增集成
          </el-button>
        </template>
        <template v-slot="{ size, dynamicColumns }">
          <pure-table
            align-whole="center"
            showOverflowTooltip
            table-layout="auto"
            :loading="loading"
            :size="size"
            adaptive
            :data="dataList"
            :columns="dynamicColumns"
            :pagination="pagination"
            :paginationSmall="size === 'small' ? true : false"
            :header-cell-style="{
              background: 'var(--el-fill-color-light)',
              color: 'var(--el-text-color-primary)'
            }"
            @selection-change="handleSelectionChange"
            @page-size-change="handleSizeChange"
            @page-current-change="handleCurrentChange"
          >
            <template #operation="{ row }">
              <el-button
                class="reset-margin"
                link
                type="primary"
                :size="size"
                :icon="useRenderIcon(View)"
                @click="handlePreview(row)"
              >
                预览
              </el-button>
              <el-button
                class="reset-margin"
                link
                type="primary"
                :size="size"
                :icon="useRenderIcon(DocumentCopy)"
                @click="handleCopy(row)"
              >
                复制代码
              </el-button>
              <el-button
                v-if="canEdit"
                class="reset-margin"
                link
                type="primary"
                :size="size"
                :icon="useRenderIcon(Setting)"
                @click="handleConfig(row)"
              >
                配置
              </el-button>
              <el-button
                v-if="canEdit"
                class="reset-margin"
                link
                type="primary"
                :size="size"
                :icon="useRenderIcon(EditPen)"
                @click="openDialog('修改', row)"
              >
                修改
              </el-button>
              <el-popconfirm
                v-if="canDelete"
                :title="`是否确认删除插件名称为${row.pluginName}的这条数据`"
                @confirm="handleDelete(row)"
              >
                <template #reference>
                  <el-button
                    class="reset-margin"
                    link
                    type="primary"
                    :size="size"
                    :icon="useRenderIcon(Delete)"
                  >
                    删除
                  </el-button>
                </template>
              </el-popconfirm>
            </template>
          </pure-table>
        </template>
      </PureTableBar>
    </div>
  </div>
</template>

<style scoped lang="scss">
:deep(.el-dropdown-menu__item i) {
  margin: 0;
}

:deep(.el-button:focus-visible) {
  outline: none;
}
</style>
