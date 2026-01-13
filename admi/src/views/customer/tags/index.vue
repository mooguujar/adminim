<script setup lang="ts">
import { ref, computed } from "vue";
import { useTags } from "./utils/hook";
import { PureTableBar } from "@/components/RePureTableBar";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { hasPerms } from "@/utils/auth";

import Delete from "~icons/ep/delete";
import EditPen from "~icons/ep/edit-pen";
import Refresh from "~icons/ep/refresh";
import AddFill from "~icons/ri/add-circle-line";
import Search from "~icons/ep/search";

defineOptions({
  name: "CustomerTags"
});

const formRef = ref();
const tableRef = ref();
const tagCategoryOptions = [
  { label: "全部", value: "ALL" },
  { label: "我创建", value: "MINE" },
  { label: "公共", value: "PUBLIC" }
];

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
  handleSizeChange,
  handleCurrentChange,
  handleSortChange
} = useTags(tableRef);

const canAddTag = computed(() => hasPerms("CUSTOMER_TAGS_ADD"));
const canEditTag = computed(() => hasPerms("CUSTOMER_TAGS_EDIT"));
const canDeleteTag = computed(() => hasPerms("CUSTOMER_TAGS_DELETE"));
</script>

<template>
  <div class="main-content">
    <el-form
      ref="formRef"
      :inline="true"
      :model="form"
      class="search-form bg-bg_color w-full pl-8 pt-[12px] overflow-auto"
    >
      <el-form-item label="" prop="keyword">
        <el-input
          v-model="form.keyword"
          placeholder="搜索标签名称"
          clearable
          class="w-[240px]!"
          :prefix-icon="useRenderIcon(Search)"
          @keyup.enter="onSearch"
        />
      </el-form-item>
      <el-form-item label="标签分类" prop="tagCategory">
        <el-select
          v-model="form.tagCategory"
          placeholder="请选择"
          class="w-[180px]!"
        >
          <el-option
            v-for="item in tagCategoryOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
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
        <el-button :icon="useRenderIcon(Refresh)" @click="resetForm(formRef)">
          重置
        </el-button>
      </el-form-item>
    </el-form>

    <PureTableBar title="标签管理" :columns="columns" @refresh="onSearch">
      <template #buttons>
        <el-button
          v-if="canAddTag"
          type="primary"
          :icon="useRenderIcon(AddFill)"
          @click="openDialog()"
        >
          新建标签
        </el-button>
      </template>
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
          @sort-change="handleSortChange"
        >
          <template #operation="{ row }">
            <el-button
              v-if="canEditTag"
              class="reset-margin"
              link
              type="primary"
              :size="size"
              :icon="useRenderIcon(EditPen)"
              @click="openDialog('编辑', row)"
            >
              编辑
            </el-button>
            <el-popconfirm
              v-if="canDeleteTag"
              :title="`确定要删除标签【${row.tagName}】吗？`"
              @confirm="handleDelete(row)"
            >
              <template #reference>
                <el-button
                  class="reset-margin"
                  link
                  type="danger"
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
</template>

<style lang="scss" scoped>
:deep(.el-dropdown-menu__item i) {
  margin: 0;
}

:deep(.el-button:focus-visible) {
  outline: none;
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
