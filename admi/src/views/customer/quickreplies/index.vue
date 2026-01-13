<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from "vue";
import { useQuickReplies } from "./utils/hook";
import { PureTableBar } from "@/components/RePureTableBar";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { message } from "@/utils/message";
import { ElMessageBox } from "element-plus";
import { hasPerms } from "@/utils/auth";
import {
  updateCategory,
  deleteCategory,
  createCategory,
  downloadImportTemplate,
  importQuickReplies,
  exportQuickReplies
} from "@/api/quickReplies";

import Delete from "~icons/ep/delete";
import EditPen from "~icons/ep/edit-pen";
import Refresh from "~icons/ep/refresh";
import AddFill from "~icons/ri/add-circle-line";
import Search from "~icons/ep/search";
import Menu from "~icons/ep/menu";
import Upload from "~icons/ep/upload";
import Download from "~icons/ep/download";
import Rank from "~icons/ep/rank";
import ArrowDown from "~icons/ep/arrow-down";
import MoreFilled from "~icons/ep/more-filled";
import Setting from "~icons/ep/setting";

defineOptions({
  name: "QuickReplies"
});

const formRef = ref();
const tableRef = ref();

const {
  form,
  loading,
  columns,
  dataList,
  pagination,
  // 分类树相关
  categoryTree,
  level1Options,
  level2Options,
  level3Options,
  selectedLevel1,
  selectedLevel2,
  selectedLevel3,
  // 方法
  onSearch,
  resetForm,
  openDialog,
  handleDelete,
  handleSizeChange,
  handleCurrentChange,
  handleLevel1Select,
  handleLevel2Select,
  handleLevel3Select,
  fetchCategoryTree,
  // 批量操作
  getSelectedRows,
  handleBatchDelete,
  handleBatchMove
} = useQuickReplies(tableRef);

const canReplyAdd = computed(() => hasPerms("CUSTOMER_QUICK_REPLIES_ADD"));
const canReplyEdit = computed(() => hasPerms("CUSTOMER_QUICK_REPLIES_EDIT"));
const canReplyDelete = computed(() =>
  hasPerms("CUSTOMER_QUICK_REPLIES_DELETE")
);
const canImportReplies = computed(() =>
  hasPerms("CUSTOMER_QUICK_REPLIES_IMPORT")
);
const canExportReplies = computed(() =>
  hasPerms("CUSTOMER_QUICK_REPLIES_EXPORT")
);
const canCategoryAdd = computed(() =>
  hasPerms("CUSTOMER_QUICK_REPLIES_CATEGORY_ADD")
);
const canCategoryEdit = computed(() =>
  hasPerms("CUSTOMER_QUICK_REPLIES_CATEGORY_EDIT")
);
const canCategoryDelete = computed(() =>
  hasPerms("CUSTOMER_QUICK_REPLIES_CATEGORY_DELETE")
);
const canCategoryManage = computed(
  () =>
    canCategoryAdd.value || canCategoryEdit.value || canCategoryDelete.value
);
const canBatchMenu = computed(
  () => canReplyDelete.value || canReplyEdit.value
);

let searchTimer: number | null = null;

const debouncedSearch = () => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  searchTimer = window.setTimeout(() => {
    onSearch();
    searchTimer = null;
  }, 500);
};

const handleImmediateSearch = () => {
  if (searchTimer) {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
  onSearch();
};

watch(
  () => form.keyword,
  () => {
    debouncedSearch();
  }
);

onUnmounted(() => {
  if (searchTimer) {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
});

const categoryDialogVisible = ref(false);
const categoryDialogTitle = ref("编辑分类");
const categoryForm = ref({
  id: null as number | null,
  categoryName: "",
  level: 2, // 2=二级分类, 3=三级分类
  parentId: null as number | null
});
const categorySubmitting = ref(false);

function openAddCategoryDialog(level: 2 | 3, parentId?: number) {
  categoryDialogTitle.value = level === 2 ? "添加话术库" : "添加分类";
  categoryForm.value = {
    id: null,
    categoryName: "",
    level,
    parentId:
      level === 2 ? selectedLevel1.value : parentId || selectedLevel2.value
  };
  categoryDialogVisible.value = true;
}

function openEditCategoryDialog(
  item: { id: number; name: string },
  level: 2 | 3
) {
  categoryDialogTitle.value = level === 2 ? "编辑话术库" : "编辑分类";
  categoryForm.value = {
    id: item.id,
    categoryName: item.name,
    level,
    parentId: null
  };
  categoryDialogVisible.value = true;
}

async function submitCategoryForm() {
  if (!categoryForm.value.categoryName.trim()) {
    message("请输入分类名称", { type: "warning" });
    return;
  }

  categorySubmitting.value = true;
  try {
    if (categoryForm.value.id) {
      await updateCategory(categoryForm.value.id, {
        categoryName: categoryForm.value.categoryName.trim()
      });
      message("修改成功", { type: "success" });
    } else {
      await createCategory({
        categoryName: categoryForm.value.categoryName.trim(),
        parentId: categoryForm.value.parentId || undefined,
        level: categoryForm.value.level,
        status: 1
      });
      message("添加成功", { type: "success" });
    }
    categoryDialogVisible.value = false;
    await fetchCategoryTree();
  } catch (error: any) {
    message(error?.message || "操作失败", { type: "error" });
  } finally {
    categorySubmitting.value = false;
  }
}

function confirmDeleteCategory(
  item: { id: number; name: string },
  level: 2 | 3
) {
  const typeName = level === 2 ? "话术库" : "分类";
  ElMessageBox.confirm(
    `确定要删除${typeName}【${item.name}】吗？删除后该${typeName}下的所有内容将无法恢复。`,
    "删除确认",
    {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning"
    }
  )
    .then(async () => {
      try {
        const res: any = await deleteCategory(item.id);
        if (!res?.success) {
          message(res?.message || "删除失败", { type: "error" });
          return;
        }
        message(res?.message || "删除成功", { type: "success" });
        await fetchCategoryTree();
        // 如果删除的是当前选中的分类，重置选择
        if (level === 2 && selectedLevel2.value === item.id) {
          selectedLevel2.value = null;
          selectedLevel3.value = null;
        } else if (level === 3 && selectedLevel3.value === item.id) {
          selectedLevel3.value = null;
        }
        onSearch();
      } catch (error: any) {
        const apiMessage =
          error?.response?.data?.message || error?.message || "删除失败";
        message(apiMessage, { type: "error" });
      }
    })
    .catch(() => {});
}

function handleLevel2Command(
  command: string,
  item: { id: number; name: string }
) {
  if (command === "edit") {
    openEditCategoryDialog(item, 2);
  } else if (command === "delete") {
    confirmDeleteCategory(item, 2);
  }
}

function handleLevel3Command(
  command: string,
  item: { id: number; name: string }
) {
  if (command === "edit") {
    openEditCategoryDialog(item, 3);
  } else if (command === "delete") {
    confirmDeleteCategory(item, 3);
  }
}

const selectedCategoryName = computed(() => {
  if (!selectedLevel2.value) return "全部";
  const level2 = level2Options.value.find(c => c.id === selectedLevel2.value);
  return level2?.name || "全部";
});

const moveDialogVisible = ref(false);
const moveForm = ref({
  level1Id: null as number | null,
  level2Id: null as number | null,
  level3Id: null as number | null
});

const moveLevel2Options = computed(() => {
  if (!moveForm.value.level1Id) return [];
  const level1 = categoryTree.value.find(
    item => item.id === moveForm.value.level1Id
  );
  return (level1?.children || []).map(item => ({
    id: item.id,
    name: item.categoryName,
    children: item.children || []
  }));
});

const moveLevel3Options = computed(() => {
  if (!moveForm.value.level1Id || !moveForm.value.level2Id) return [];
  const level1 = categoryTree.value.find(
    item => item.id === moveForm.value.level1Id
  );
  const level2 = (level1?.children || []).find(
    item => item.id === moveForm.value.level2Id
  );
  return (level2?.children || []).map(item => ({
    id: item.id,
    name: item.categoryName
  }));
});

function handleBatchCommand(command: string) {
  const selectedRows = getSelectedRows();
  if (selectedRows.length === 0) {
    message("请先选择要操作的话术", { type: "warning" });
    return;
  }

  if (command === "delete") {
    ElMessageBox.confirm(
      `确定要删除选中的 ${selectedRows.length} 条话术吗？`,
      "批量删除确认",
      {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning"
      }
    )
      .then(() => {
        handleBatchDelete();
      })
      .catch(() => {});
  } else if (command === "move") {
    moveForm.value = {
      level1Id: selectedLevel1.value,
      level2Id: selectedLevel2.value,
      level3Id: null
    };
    moveDialogVisible.value = true;
  }
}

function onMoveLevel1Change() {
  moveForm.value.level2Id = null;
  moveForm.value.level3Id = null;
}

function onMoveLevel2Change() {
  moveForm.value.level3Id = null;
}

async function confirmMove() {
  if (!moveForm.value.level3Id) {
    message("请选择目标三级分类", { type: "warning" });
    return;
  }
  await handleBatchMove(moveForm.value.level3Id);
  moveDialogVisible.value = false;
}

const importExportDialogVisible = ref(false);
const importFile = ref<File | null>(null);
const importing = ref(false);
const exporting = ref(false);

function openImportExportDialog() {
  if (!selectedLevel2.value) {
    message("请先选择一个话术库（二级分类）", { type: "warning" });
    return;
  }
  importFile.value = null;
  importExportDialogVisible.value = true;
}

async function handleDownloadTemplate() {
  try {
    const res = await downloadImportTemplate();
    const blob = new Blob([res as any], { type: "text/csv;charset=utf-8" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "快捷回复导入模板.csv";
    link.click();
    window.URL.revokeObjectURL(url);
    message("模板下载成功", { type: "success" });
  } catch (error: any) {
    message(error?.message || "下载模板失败", { type: "error" });
  }
}

async function handleExport() {
  if (!selectedLevel2.value) {
    message("请先选择话术库", { type: "warning" });
    return;
  }
  exporting.value = true;
  try {
    const res = await exportQuickReplies(selectedLevel2.value);
    const blob = new Blob([res as any], { type: "text/csv;charset=utf-8" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const level2Name =
      level2Options.value.find(c => c.id === selectedLevel2.value)?.name ||
      "话术";
    link.download = `${level2Name}_快捷回复.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
    message("导出成功", { type: "success" });
  } catch (error: any) {
    message(error?.message || "导出失败", { type: "error" });
  } finally {
    exporting.value = false;
  }
}

function handleFileSelect(uploadFile: any) {
  importFile.value = uploadFile.raw;
}

function handleFileRemove() {
  importFile.value = null;
}

async function handleImport() {
  if (!importFile.value) {
    message("请先选择要上传的文件", { type: "warning" });
    return;
  }
  if (!selectedLevel2.value) {
    message("请先选择话术库", { type: "warning" });
    return;
  }

  importing.value = true;
  try {
    const res = await importQuickReplies(
      selectedLevel2.value,
      importFile.value
    );
    if (res.success && res.data) {
      const { total, success, failed, errors } = res.data;
      if (failed > 0 && errors?.length > 0) {
        message(`导入完成：共${total}条，成功${success}条，失败${failed}条`, {
          type: "warning"
        });
      } else {
        message(`导入成功：共导入${success}条话术`, { type: "success" });
      }
      importExportDialogVisible.value = false;
      await fetchCategoryTree();
      onSearch();
    } else {
      message(res.message || "导入失败", { type: "error" });
    }
  } catch (error: any) {
    message(error?.message || "导入失败", { type: "error" });
  } finally {
    importing.value = false;
  }
}

// 库管理相关
const libraryManageDialogVisible = ref(false);
const libraryManageList = computed(() => level1Options.value);
const libraryEditDialogVisible = ref(false);
const libraryEditForm = ref({
  id: null as number | null,
  categoryName: ""
});
const libraryEditSubmitting = ref(false);

function openLibraryManageDialog() {
  libraryManageDialogVisible.value = true;
}

function openLibraryAddDialog() {
  libraryEditForm.value = {
    id: null,
    categoryName: ""
  };
  libraryEditDialogVisible.value = true;
}

function openLibraryEditDialog(item: { id: number; name: string }) {
  libraryEditForm.value = {
    id: item.id,
    categoryName: item.name
  };
  libraryEditDialogVisible.value = true;
}

async function submitLibraryEditForm() {
  if (!libraryEditForm.value.categoryName.trim()) {
    message("请输入库名称", { type: "warning" });
    return;
  }

  libraryEditSubmitting.value = true;
  try {
    if (libraryEditForm.value.id) {
      await updateCategory(libraryEditForm.value.id, {
        categoryName: libraryEditForm.value.categoryName.trim()
      });
      message("修改成功", { type: "success" });
    } else {
      await createCategory({
        categoryName: libraryEditForm.value.categoryName.trim(),
        parentId: undefined,
        level: 1,
        status: 1
      });
      message("添加成功", { type: "success" });
    }
    libraryEditDialogVisible.value = false;
    await fetchCategoryTree();
  } catch (error: any) {
    message(error?.message || "操作失败", { type: "error" });
  } finally {
    libraryEditSubmitting.value = false;
  }
}

function confirmDeleteLibrary(item: { id: number; name: string }) {
  ElMessageBox.confirm(
    `确定要删除话术库【${item.name}】吗？删除后该库下的所有内容将无法恢复。`,
    "删除确认",
    {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning"
    }
  )
    .then(async () => {
      try {
        const res: any = await deleteCategory(item.id);
        if (!res?.success) {
          message(res?.message || "删除失败", { type: "error" });
          return;
        }
        message(res?.message || "删除成功", { type: "success" });
        await fetchCategoryTree();
        if (selectedLevel1.value === item.id) {
          selectedLevel2.value = null;
          selectedLevel3.value = null;
          const firstLevel1 = level1Options.value[0];
          if (firstLevel1) {
            handleLevel1Select(firstLevel1.id);
          }
        }
        onSearch();
      } catch (error: any) {
        const apiMessage =
          error?.response?.data?.message || error?.message || "删除失败";
        message(apiMessage, { type: "error" });
      }
    })
    .catch(() => {});
}
</script>

<template>
  <div class="quick-replies-container">
    <div class="top-header">
      <div class="header-left">
        <div class="library-select-wrapper">
          <el-select
            :model-value="selectedLevel1"
            class="library-select"
            @change="handleLevel1Select"
          >
            <el-option
              v-for="item in level1Options"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
          <el-icon
            v-if="canCategoryManage"
            class="setting-icon"
            @click="openLibraryManageDialog"
          >
            <component :is="Setting" />
          </el-icon>
        </div>
        <div class="tab-list">
          <div
            v-for="tab in level2Options"
            :key="tab.id"
            :class="['tab-item', { active: selectedLevel2 === tab.id }]"
          >
            <span class="tab-text" @click="handleLevel2Select(tab.id)">{{
              tab.name
            }}</span>
            <el-dropdown
              v-if="canCategoryEdit || canCategoryDelete"
              trigger="click"
              @command="(cmd: string) => handleLevel2Command(cmd, tab)"
              @click.stop
            >
              <el-icon class="tab-more-icon" @click.stop
                ><component :is="MoreFilled"
              /></el-icon>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item v-if="canCategoryEdit" command="edit"
                    >编辑</el-dropdown-item
                  >
                  <el-dropdown-item
                    v-if="canCategoryDelete"
                    command="delete"
                    divided
                    class="text-danger"
                    >删除</el-dropdown-item
                  >
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div>
      </div>
      <div class="header-right">
        <el-button
          v-if="canCategoryAdd"
          type="primary"
          plain
          @click="openAddCategoryDialog(2)"
          >添加话术库</el-button
        >
      </div>
    </div>

    <div class="main-content">
      <div class="category-sidebar">
        <div class="category-header">
          <span>全部分类</span>
          <el-icon
            v-if="canCategoryAdd"
            class="add-icon"
            @click="openAddCategoryDialog(3)"
            ><component :is="AddFill"
          /></el-icon>
        </div>
        <div class="category-list">
          <div
            :class="['category-item', { active: !selectedLevel3 }]"
            @click="handleLevel3Select(null)"
          >
            <el-icon><component :is="Menu" /></el-icon>
            <span>全部</span>
          </div>
          <div
            v-for="item in level3Options"
            :key="item.id"
            :class="['category-item', { active: selectedLevel3 === item.id }]"
          >
            <div class="category-main" @click="handleLevel3Select(item.id)">
              <el-icon><component :is="Menu" /></el-icon>
              <span>{{ item.name }}</span>
            </div>
            <el-dropdown
              v-if="canCategoryEdit || canCategoryDelete"
              trigger="click"
              @command="(cmd: string) => handleLevel3Command(cmd, item)"
            >
              <el-icon class="category-more-icon" @click.stop
                ><component :is="MoreFilled"
              /></el-icon>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item v-if="canCategoryEdit" command="edit"
                    >编辑</el-dropdown-item
                  >
                  <el-dropdown-item
                    v-if="canCategoryDelete"
                    command="delete"
                    divided
                    class="text-danger"
                    >删除</el-dropdown-item
                  >
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div>
      </div>

      <div class="content-area">
        <el-form ref="formRef" :inline="true" :model="form" class="search-form">
          <el-form-item label="" prop="keyword">
            <el-input
              v-model="form.keyword"
              placeholder="搜索话术标题/内容"
              clearable
              class="w-[240px]!"
              :prefix-icon="useRenderIcon(Search)"
              @keyup.enter="handleImmediateSearch"
              @clear="handleImmediateSearch"
            />
          </el-form-item>
          <el-form-item>
            <el-button class="reset-margin ml-3" @click="resetForm(formRef)">
              重 置
            </el-button>
            <el-dropdown
              v-if="canBatchMenu"
              class="reset-margin mx-3"
              trigger="click"
              @command="handleBatchCommand"
            >
              <el-button>
                批量操作
                <el-icon class="el-icon--right"
                  ><component :is="ArrowDown"
                /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item
                    v-if="canReplyDelete"
                    command="delete"
                    :icon="useRenderIcon(Delete)"
                  >
                    批量删除
                  </el-dropdown-item>
                  <el-dropdown-item
                    v-if="canReplyEdit"
                    command="move"
                    :icon="useRenderIcon(Rank)"
                  >
                    批量移动
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
            <el-button
              v-if="canReplyAdd"
              class="reset-margin ml-3"
              type="primary"
              :icon="useRenderIcon(AddFill)"
              @click="openDialog()"
            >
              添加话术
            </el-button>
            <el-button
              v-if="canImportReplies || canExportReplies"
              :icon="useRenderIcon(Upload)"
              @click="openImportExportDialog"
            >
              导入/导出
            </el-button>
          </el-form-item>
        </el-form>

        <!-- :title="`${selectedCategoryName} - 话术`" -->
        <PureTableBar title="话术" :columns="columns" @refresh="onSearch">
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
                  v-if="canReplyEdit"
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
                  v-if="canReplyDelete"
                  :title="`确定要删除话术【${row.replyName}】吗？`"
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
    </div>

    <el-dialog
      v-model="moveDialogVisible"
      title="批量移动话术"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form label-width="100px" label-position="left">
        <el-form-item label="一级分类">
          <el-select
            v-model="moveForm.level1Id"
            placeholder="请选择一级分类"
            class="w-full"
            @change="onMoveLevel1Change"
          >
            <el-option
              v-for="item in level1Options"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="二级分类">
          <el-select
            v-model="moveForm.level2Id"
            placeholder="请选择二级分类"
            class="w-full"
            :disabled="!moveForm.level1Id"
            @change="onMoveLevel2Change"
          >
            <el-option
              v-for="item in moveLevel2Options"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="目标三级分类">
          <el-select
            v-model="moveForm.level3Id"
            placeholder="请选择目标三级分类"
            class="w-full"
            :disabled="!moveForm.level2Id"
          >
            <el-option
              v-for="item in moveLevel3Options"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="moveDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmMove">确定移动</el-button>
      </template>
    </el-dialog>

    <!-- 分类编辑弹窗 -->
    <el-dialog
      v-model="categoryDialogVisible"
      :title="categoryDialogTitle"
      width="400px"
      :close-on-click-modal="false"
    >
      <el-form label-width="80px" label-position="left">
        <el-form-item label="名称" required>
          <el-input
            v-model="categoryForm.categoryName"
            placeholder="请输入名称"
            maxlength="20"
            show-word-limit
            clearable
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="categoryDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="categorySubmitting"
          @click="submitCategoryForm"
        >
          确定
        </el-button>
      </template>
    </el-dialog>

    <!-- 库管 弹窗 -->
    <el-dialog
      v-model="libraryManageDialogVisible"
      title="库管理"
      width="600px"
      :close-on-click-modal="false"
      class="library-manage-dialog"
    >
      <div class="library-manage-header">
        <el-button
          v-if="canCategoryAdd"
          type="primary"
          @click="openLibraryAddDialog"
        >
          <el-icon><component :is="AddFill" /></el-icon>
          新增库
        </el-button>
      </div>
      <div class="library-manage-list">
        <div
          v-for="item in libraryManageList"
          :key="item.id"
          class="library-item"
        >
          <div class="library-info">
            <span class="library-name">{{ item.name }}</span>
          </div>
          <div class="library-actions">
            <el-button
              v-if="canCategoryEdit"
              link
              type="primary"
              @click="openLibraryEditDialog(item)"
            >
              <el-icon><component :is="EditPen" /></el-icon>
              编辑
            </el-button>
            <el-button
              v-if="canCategoryDelete"
              link
              type="danger"
              @click="confirmDeleteLibrary(item)"
            >
              <el-icon><component :is="Delete" /></el-icon>
              删除
            </el-button>
          </div>
        </div>
        <div v-if="libraryManageList.length === 0" class="empty-tip">
          暂无话术库，请先添加
        </div>
      </div>
    </el-dialog>

    <!-- 库编辑 弹窗 -->
    <el-dialog
      v-model="libraryEditDialogVisible"
      :title="libraryEditForm.id ? '编辑话术库' : '新增话术库'"
      width="400px"
      :close-on-click-modal="false"
    >
      <el-form label-width="80px" label-position="left">
        <el-form-item label="库名称" required>
          <el-input
            v-model="libraryEditForm.categoryName"
            placeholder="请输入库名称"
            maxlength="20"
            show-word-limit
            clearable
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="libraryEditDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="libraryEditSubmitting"
          @click="submitLibraryEditForm"
        >
          确定
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="importExportDialogVisible"
      title="批量导出/导入"
      width="900px"
      :close-on-click-modal="false"
      class="import-export-dialog"
    >
      <div class="import-export-content">
        <div v-if="canExportReplies" class="export-section">
          <div class="section-icon">
            <el-icon :size="40"><component :is="Upload" /></el-icon>
          </div>
          <h3 class="section-title">批量导出</h3>
          <p class="section-desc">将当前话术库的数据全部导出</p>
          <el-button type="primary" :loading="exporting" @click="handleExport">
            <el-icon><component :is="Upload" /></el-icon>
            导出Excel
          </el-button>
        </div>

        <div v-if="canExportReplies && canImportReplies" class="divider" />

        <div v-if="canImportReplies" class="import-section">
          <div class="section-icon">
            <el-icon :size="40"><component :is="Download" /></el-icon>
          </div>
          <h3 class="section-title">批量导入</h3>
          <div class="section-tips">
            <p>① 可下载Excel模板，填写后再点击上传</p>
            <p>
              ②
              或在左侧导出的Excel中修改后，再分批导入，可覆盖原有话术（注意每次导入限制不超过1000条，超过部分将自动忽略）
            </p>
          </div>
          <el-upload
            class="upload-area"
            :auto-upload="false"
            :show-file-list="true"
            :limit="1"
            accept=".csv,.xlsx,.xls"
            :on-change="handleFileSelect"
            :on-remove="handleFileRemove"
          >
            <el-button type="primary">
              <el-icon><component :is="Download" /></el-icon>
              上传Excel
            </el-button>
          </el-upload>
          <a
            v-if="canImportReplies"
            class="download-template"
            @click="handleDownloadTemplate"
            >下载模板</a
          >
        </div>
      </div>
      <template #footer>
        <el-button @click="importExportDialogVisible = false">取 消</el-button>
        <el-button
          v-if="canImportReplies"
          type="primary"
          :loading="importing"
          :disabled="!importFile"
          @click="handleImport"
        >
          确定导入
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
.quick-replies-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--el-bg-color);
}

.top-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  background: #fff;
  border-bottom: 1px solid var(--el-border-color-light);

  .header-left {
    display: flex;
    gap: 20px;
    align-items: center;

    .library-select-wrapper {
      display: flex;
      gap: 8px;
      align-items: center;

      .library-select {
        width: 120px;
      }

      .setting-icon {
        font-size: 18px;
        color: var(--el-text-color-regular);
        cursor: pointer;
        transition: all 0.3s;

        &:hover {
          color: var(--el-color-primary);
        }
      }
    }

    .tab-list {
      display: flex;
      gap: 24px;

      .tab-item {
        display: flex;
        gap: 4px;
        align-items: center;
        padding: 4px 0;
        font-size: 14px;
        color: var(--el-text-color-regular);
        cursor: pointer;
        border-bottom: 2px solid transparent;
        transition: all 0.3s;

        .tab-text {
          &:hover {
            color: var(--el-color-primary);
          }
        }

        .tab-more-icon {
          font-size: 14px;
          cursor: pointer;
          opacity: 0;
          transition: opacity 0.2s;

          &:hover {
            color: var(--el-color-primary);
          }
        }

        &:hover .tab-more-icon {
          opacity: 1;
        }

        &.active {
          color: var(--el-color-primary);
          border-bottom-color: var(--el-color-primary);

          .tab-more-icon {
            opacity: 1;
          }
        }
      }
    }
  }
}

.main-content {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.category-sidebar {
  display: flex;
  flex-direction: column;
  width: 180px;
  background: #fff;
  border-right: 1px solid var(--el-border-color-light);

  .category-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px;
    font-weight: 500;
    border-bottom: 1px solid var(--el-border-color-light);

    .add-icon {
      color: var(--el-color-primary);
      cursor: pointer;
    }
  }

  .category-list {
    flex: 1;
    overflow-y: auto;

    .category-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 16px;
      color: var(--el-text-color-regular);
      cursor: pointer;
      transition: all 0.3s;

      .category-main {
        display: flex;
        flex: 1;
        gap: 8px;
        align-items: center;
      }

      .category-more-icon {
        font-size: 14px;
        cursor: pointer;
        opacity: 0;
        transition: opacity 0.2s;

        &:hover {
          color: var(--el-color-primary);
        }
      }

      &:hover {
        background: var(--el-fill-color-light);

        .category-more-icon {
          opacity: 1;
        }
      }

      &.active {
        color: var(--el-color-primary);
        background: var(--el-color-primary-light-9);

        .category-more-icon {
          opacity: 1;
        }
      }
    }
  }
}

.content-area {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 16px;
  overflow: hidden;
}

.search-form {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  margin-bottom: 16px;
  background: #fff;
  border-radius: 4px;

  :deep(.el-form-item) {
    margin-right: 12px;
    margin-bottom: 0;
  }
}

:deep(.el-dropdown-menu__item i) {
  margin: 0;
}

:deep(.el-button:focus-visible) {
  outline: none;
}

.text-danger {
  color: var(--el-color-danger) !important;
}

// 限制表格行高
:deep(.pure-table) {
  .el-table__body {
    tr {
      height: 40px !important;
    }

    td {
      height: 40px !important;
      padding-top: 0 !important;
      padding-bottom: 0 !important;
      vertical-align: middle;
      
      .cell {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        max-height: 40px !important;
        line-height: 40px !important;
      }
    }
  }
}

// 库管理弹窗样式
.library-manage-dialog {
  :deep(.el-dialog__body) {
    padding: 20px;
  }

  .library-manage-header {
    margin-bottom: 16px;
  }

  .library-manage-list {
    .library-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 16px;
      margin-bottom: 8px;
      background: var(--el-fill-color-light);
      border-radius: 4px;
      transition: all 0.3s;

      &:hover {
        background: var(--el-fill-color);
      }

      .library-info {
        flex: 1;

        .library-name {
          font-size: 14px;
          font-weight: 500;
          color: var(--el-text-color-primary);
        }
      }

      .library-actions {
        display: flex;
        gap: 8px;
        align-items: center;
      }
    }

    .empty-tip {
      padding: 40px 0;
      color: var(--el-text-color-secondary);
      text-align: center;
    }
  }
}

// 导入/导出弹窗样式
.import-export-dialog {
  :deep(.el-dialog__body) {
    padding: 20px 30px 30px;
  }
}

.import-export-content {
  display: flex;
  gap: 30px;

  .export-section,
  .import-section {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  .section-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 80px;
    height: 80px;
    margin-bottom: 20px;
    color: var(--el-color-primary);
    background: #ecf5ff;
    border-radius: 50%;
  }

  .section-title {
    margin: 0 0 12px;
    font-size: 18px;
    font-weight: 500;
    color: var(--el-text-color-primary);
  }

  .section-desc {
    margin: 0 0 20px;
    font-size: 14px;
    color: var(--el-text-color-secondary);
  }

  .section-tips {
    margin-bottom: 20px;
    text-align: left;

    p {
      margin: 0;
      font-size: 14px;
      line-height: 1.8;
      color: var(--el-text-color-secondary);
    }
  }

  .divider {
    width: 1px;
    margin: 0 10px;
    background: var(--el-border-color-light);
  }

  .upload-area {
    margin-bottom: 16px;

    :deep(.el-upload-list) {
      margin-top: 10px;
    }
  }

  .download-template {
    font-size: 14px;
    color: var(--el-color-primary);
    text-decoration: underline;
    cursor: pointer;

    &:hover {
      opacity: 0.8;
    }
  }
}
</style>
