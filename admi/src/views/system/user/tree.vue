<script setup lang="ts">
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { ref, computed, watch, getCurrentInstance } from "vue";
import { hasPerms } from "@/utils/auth";

import Dept from "~icons/ri/git-branch-line";
import Delete from "~icons/ep/delete";
import EditPen from "~icons/ep/edit-pen";
import More2Fill from "~icons/ri/more-2-fill?width=18&height=18";
import AddFill from "~icons/ri/add-circle-line";
import OfficeBuilding from "~icons/ep/office-building";
import LocationCompany from "~icons/ep/add-location";
import ExpandIcon from "./svg/expand.svg?component";
import UnExpandIcon from "./svg/unexpand.svg?component";

interface Tree {
  id: number;
  name: string;
  highlight?: boolean;
  children?: Tree[];
}

const props = defineProps({
  treeLoading: {
    type: Boolean,
    default: false
  },
  treeData: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits([
  "tree-select",
  "tree-add",
  "tree-edit",
  "tree-delete"
]);

const treeRef = ref();
const isExpand = ref(true);
const searchValue = ref("");
const highlightMap = ref({});
const { proxy } = getCurrentInstance();
const defaultProps = {
  children: "children",
  label: "name"
};
const buttonClass = computed(() => {
  return [
    "h-[20px]!",
    "text-sm!",
    "reset-margin",
    "text-(--el-text-color-regular)!",
    "dark:text-white!",
    "dark:hover:text-primary!"
  ];
});

const canDeptAdd = computed(() => hasPerms("SYSTEM_DEPT_ADD"));
const canDeptEdit = computed(() => hasPerms("SYSTEM_DEPT_EDIT"));
const canDeptDelete = computed(() => hasPerms("SYSTEM_DEPT_DELETE"));
const canDeptAction = computed(
  () => canDeptAdd.value || canDeptEdit.value || canDeptDelete.value
);

const filterNode = (value: string, data: Tree) => {
  if (!value) return true;
  return data.name.includes(value) || (data as any).deptName?.includes(value);
};

function nodeClick(value) {
  const nodeId = value.$treeNodeId;
  highlightMap.value[nodeId] = highlightMap.value[nodeId]?.highlight
    ? Object.assign({ id: nodeId }, highlightMap.value[nodeId], {
        highlight: false
      })
    : Object.assign({ id: nodeId }, highlightMap.value[nodeId], {
        highlight: true
      });
  Object.values(highlightMap.value).forEach((v: Tree) => {
    if (v.id !== nodeId) {
      v.highlight = false;
    }
  });
  emit(
    "tree-select",
    highlightMap.value[nodeId]?.highlight
      ? Object.assign({ ...value, selected: true })
      : Object.assign({ ...value, selected: false })
  );
}

function toggleRowExpansionAll(status) {
  isExpand.value = status;
  const nodes = (proxy.$refs["treeRef"] as any).store._getAllNodes();
  for (let i = 0; i < nodes.length; i++) {
    nodes[i].expanded = status;
  }
}

/** 重置部门树状态（选中状态、搜索框值、树初始化） */
function onTreeReset() {
  highlightMap.value = {};
  searchValue.value = "";
  toggleRowExpansionAll(true);
}

watch(searchValue, val => {
  treeRef.value!.filter(val);
});

function handleCommand(command: string, data: any) {
  if (command === "add") {
    emit("tree-add", data);
  } else if (command === "edit") {
    emit("tree-edit", data);
  } else if (command === "delete") {
    emit("tree-delete", data);
  }
}

defineExpose({ onTreeReset });
</script>

<template>
  <div
    v-loading="treeLoading"
    class="h-full bg-bg_color overflow-hidden relative"
    :style="{ minHeight: `calc(100vh - 141px)` }"
  >
    <div class="flex items-center h-[34px]">
      <el-input
        v-model="searchValue"
        class="ml-2"
        size="small"
        placeholder="请输入部门名称"
        clearable
      >
        <template #suffix>
          <el-icon class="el-input__icon">
            <IconifyIconOffline
              v-show="searchValue.length === 0"
              icon="ri/search-line"
            />
          </el-icon>
        </template>
      </el-input>
      <el-dropdown :hide-on-click="false">
        <More2Fill class="w-[28px] cursor-pointer outline-hidden" />
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item>
              <el-button
                link
                type="primary"
                :icon="useRenderIcon(AddFill)"
                @click="handleCommand('add', {id: 0})"
                >新增</el-button
              >
            </el-dropdown-item>
            <el-dropdown-item>
              <el-button
                :class="buttonClass"
                link
                type="primary"
                :icon="useRenderIcon(isExpand ? ExpandIcon : UnExpandIcon)"
                @click="toggleRowExpansionAll(isExpand ? false : true)"
              >
                {{ isExpand ? "折叠全部" : "展开全部" }}
              </el-button>
            </el-dropdown-item>
            <!-- <el-dropdown-item>
              <el-button
                :class="buttonClass"
                link
                type="primary"
                :icon="useRenderIcon(Reset)"
                @click="onTreeReset"
              >
                重置状态
              </el-button>
            </el-dropdown-item> -->
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
    <el-divider />
    <el-scrollbar height="calc(90vh - 88px)">
      <el-tree
        v-if="treeData && treeData.length > 0"
        ref="treeRef"
        :data="treeData"
        node-key="id"
        size="small"
        :props="defaultProps"
        default-expand-all
        :expand-on-click-node="false"
        :filter-node-method="filterNode"
        @node-click="nodeClick"
      >
        <template #default="{ node, data }">
          <div
            :class="[
              'rounded-sm',
              'flex',
              'items-center',
              'justify-between',
              'w-full',
              'pr-2',
              'select-none',
              'hover:text-primary',
              searchValue.trim().length > 0 &&
                node.label.includes(searchValue) &&
                'text-red-500',
              highlightMap[node.id]?.highlight ? 'dark:text-primary' : ''
            ]"
            :style="{
              color: highlightMap[node.id]?.highlight
                ? 'var(--el-color-primary)'
                : '',
              background: highlightMap[node.id]?.highlight
                ? 'var(--el-color-primary-light-7)'
                : 'transparent'
            }"
          >
            <div class="flex items-center">
              <IconifyIconOffline
                :icon="
                  data.type === 1
                    ? OfficeBuilding
                    : data.type === 2
                      ? LocationCompany
                      : Dept
                "
              />
              <span class="w-[100px]! truncate! ml-1" :title="node.label">
                {{ node.label }}
              </span>
            </div>

            <el-dropdown
              v-if="canDeptAction"
              trigger="hover"
              @command="command => handleCommand(command, data)"
            >
              <span class="el-dropdown-link" @click.stop>
                <IconifyIconOffline
                  :icon="More2Fill"
                  class="text-gray-400 hover:text-primary"
                />
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item v-if="canDeptAdd" command="add">
                    <el-button
                      link
                      type="primary"
                      :icon="useRenderIcon(AddFill)"
                      >新增</el-button
                    >
                  </el-dropdown-item>
                  <el-dropdown-item v-if="canDeptEdit" command="edit">
                    <el-button
                      link
                      type="primary"
                      :icon="useRenderIcon(EditPen)"
                      >修改</el-button
                    >
                  </el-dropdown-item>
                  <el-dropdown-item v-if="canDeptDelete" command="delete">
                    <el-button link type="danger" :icon="useRenderIcon(Delete)"
                      >删除</el-button
                    >
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </template>
      </el-tree>
      <div v-else class="flex items-center justify-center h-full text-gray-400">
        暂无数据
      </div>
    </el-scrollbar>
  </div>
</template>

<style lang="scss" scoped>
:deep(.el-divider) {
  margin: 0;
}

:deep(.el-tree) {
  --el-tree-node-hover-bg-color: transparent;
}
</style>
