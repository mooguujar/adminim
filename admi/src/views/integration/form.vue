<script setup lang="ts">
import { ref, onMounted, watch } from "vue";
import { formRules } from "./utils/rule";
import { FormProps } from "./utils/types";
import {
  getCustomerServiceDeptTree,
  getCustomerServiceUsers,
  type DeptDto,
  type UserDto
} from "@/api/system";

const props = withDefaults(defineProps<FormProps>(), {
  formInline: () => ({
    pluginName: "",
    siteUrl: "",
    bindType: "dept",
    deptIds: [],
    receptionistUserIds: [],
    status: 1
  })
});

const ruleFormRef = ref();
const newFormInline = ref(props.formInline);
const deptList = ref<DeptDto[]>([]);
const userList = ref<UserDto[]>([]);
const deptReady = ref(false);
const pendingDeptIds = ref<number[]>([]);
if (
  newFormInline.value.bindType === "dept" &&
  Array.isArray(newFormInline.value.deptIds) &&
  newFormInline.value.deptIds.length
) {
  pendingDeptIds.value = [...newFormInline.value.deptIds];
  newFormInline.value.deptIds = [];
}

watch(
  () => newFormInline.value.bindType,
  newVal => {
    if (newVal === "dept") {
      newFormInline.value.receptionistUserIds = [];
    } else if (newVal === "user") {
      newFormInline.value.deptIds = [];
    }
  }
);

onMounted(async () => {
  const { data } = await getCustomerServiceDeptTree();
  if (data) {
    deptList.value = data;
  }
  deptReady.value = true;
  const currentDeptIds = Array.isArray(newFormInline.value.deptIds)
    ? newFormInline.value.deptIds
    : [];
  if (
    pendingDeptIds.value.length &&
    newFormInline.value.bindType === "dept" &&
    currentDeptIds.length === 0
  ) {
    newFormInline.value.deptIds = pendingDeptIds.value;
  }
  const { data: userData } = await getCustomerServiceUsers();
  if (userData) {
    userList.value = userData;
  }
});

function getRef() {
  return ruleFormRef.value;
}

defineExpose({ getRef });
</script>

<template>
  <el-form
    ref="ruleFormRef"
    :model="newFormInline"
    :rules="formRules"
    label-width="120px"
  >
    <el-divider content-position="left">基础信息</el-divider>
    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="插件名称" prop="pluginName">
          <el-input
            v-model="newFormInline.pluginName"
            clearable
            placeholder="请输入插件名称"
          />
        </el-form-item>
      </el-col>
    </el-row>

    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="站点地址" prop="siteUrl">
          <el-input
            v-model="newFormInline.siteUrl"
            clearable
            placeholder="请输入站点地址"
          />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="状态" prop="status">
          <el-switch
            id="status"
            v-model="newFormInline.status"
            inline-prompt
            active-text="启用"
            inactive-text="停用"
            :active-value="1"
            :inactive-value="0"
          />
        </el-form-item>
      </el-col>
    </el-row>

    <el-divider content-position="left">绑定配置</el-divider>

    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="绑定方式" prop="bindType">
          <el-select
            v-model="newFormInline.bindType"
            placeholder="请选择绑定方式"
            class="w-full"
            clearable
          >
            <el-option label="绑定客服部门" value="dept" />
            <el-option label="绑定客服人员" value="user" />
          </el-select>
        </el-form-item>
      </el-col>
    </el-row>
    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item
          v-if="newFormInline.bindType === 'dept'"
          label="选择部门"
          prop="deptIds"
        >
          <el-tree-select
            v-if="deptReady"
            v-model="newFormInline.deptIds"
            :data="deptList"
            :props="{ label: 'deptName', value: 'id', children: 'children' }"
            placeholder="请选择部门"
            class="w-full"
            clearable
            filterable
            check-strictly
            multiple
          />
          <el-input
            v-else
            class="w-full"
            placeholder="部门加载中..."
            disabled
          />
        </el-form-item>
        <el-form-item
          v-if="newFormInline.bindType === 'user'"
          label="选择客服"
          prop="receptionistUserIds"
        >
          <el-select
            v-model="newFormInline.receptionistUserIds"
            placeholder="请选择客服人员"
            class="w-full"
            clearable
            filterable
            multiple
          >
            <el-option
              v-for="item in userList"
              :key="item.id"
              :label="item.username"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
      </el-col>
    </el-row>
  </el-form>
</template>
