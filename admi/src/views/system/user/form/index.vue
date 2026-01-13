<script setup lang="ts">
import { ref, watch } from "vue";
import ReCol from "@/components/ReCol";
import { formRules } from "../utils/rule";
import { FormProps } from "../utils/types";
import { usePublicHooks } from "../../hooks";
import { uploadMaterial } from "@/api/materials";
import { message } from "@/utils/message";
import { createFormData } from "@pureadmin/utils";
import User from "~icons/ri/user-line";

const props = withDefaults(defineProps<FormProps>(), {
  formInline: () => ({
    title: "新增",
    higherDeptOptions: [],
    parentId: 0,
    realName: "",
    username: "",
    password: "",
    email: "",
    gender: 1,
    status: 1,
    dailySessionLimit: null,
    welcomeEnabled: false,
    welcomeMessage: "",
    remark: "",
    avatarUrl: null
  })
});

const genderOptions = [
  {
    value: 1,
    label: "男"
  },
  {
    value: 2,
    label: "女"
  }
];
const ruleFormRef = ref();
const { switchStyle } = usePublicHooks();
const newFormInline = ref(props.formInline);
const uploadRef = ref();
const uploading = ref(false);

watch(
  () => props.formInline,
  (newVal) => {
    newFormInline.value = { ...newVal };
  },
  { deep: true }
);

const onChange = async (uploadFile: any) => {
  if (!uploadFile.raw) return;
  
  uploading.value = true;
  try {
    const formData = createFormData({
      files: [uploadFile.raw]
    });
    const uploadRes = await uploadMaterial(formData);
    if (uploadRes.success && uploadRes.data?.fileUrl) {
      newFormInline.value.avatarUrl = uploadRes.data.fileUrl;
      message("上传头像成功", { type: "success" });
      uploadRef.value?.clearFiles();
    } else {
      message("上传头像失败", { type: "error" });
    }
  } catch (error) {
    console.error("上传头像失败:", error);
    message("上传头像失败", { type: "error" });
  } finally {
    uploading.value = false;
  }
};

function getRef() {
  return ruleFormRef.value;
}

function getFormModel() {
  return newFormInline.value;
}

defineExpose({ getRef, getFormModel });
</script>

<template>
  <el-form
    ref="ruleFormRef"
    :model="newFormInline"
    :rules="formRules"
    label-width="82px"
  >
    <el-row :gutter="30">
      <re-col :value="24" :xs="24" :sm="24">
        <el-form-item label="用户头像">
          <div class="flex items-center gap-4">
            <el-avatar :size="80" :src="newFormInline.avatarUrl">
              <el-icon v-if="!newFormInline.avatarUrl" :size="40"><User /></el-icon>
            </el-avatar>
            <el-upload
              ref="uploadRef"
              accept="image/*"
              action="#"
              :limit="1"
              :auto-upload="false"
              :show-file-list="false"
              :on-change="onChange"
              :disabled="uploading"
            >
              <el-button plain :loading="uploading">上传头像</el-button>
            </el-upload>
            <el-button
              v-if="newFormInline.avatarUrl"
              type="danger"
              plain
              @click="newFormInline.avatarUrl = null"
            >
              删除头像
            </el-button>
          </div>
        </el-form-item>
      </re-col>
      <re-col :value="12" :xs="24" :sm="24">
        <el-form-item label="真实姓名" prop="realName">
          <el-input
            v-model="newFormInline.realName"
            clearable
            placeholder="请输入真实姓名"
          />
        </el-form-item>
      </re-col>
      <re-col :value="12" :xs="24" :sm="24">
        <el-form-item label="登录账号" prop="username">
          <el-input
            v-model="newFormInline.username"
            :disabled="newFormInline.title !== '新增'"
            clearable
            placeholder="请输入登录账号"
          />
        </el-form-item>
      </re-col>

      <re-col
        v-if="newFormInline.title === '新增'"
        :value="12"
        :xs="24"
        :sm="24"
      >
        <el-form-item label="用户密码" prop="password">
          <el-input
            v-model="newFormInline.password"
            clearable
            placeholder="请输入用户密码"
          />
        </el-form-item>
      </re-col>
      <re-col :value="12" :xs="24" :sm="24">
        <el-form-item label="邮箱" prop="email">
          <el-input
            v-model="newFormInline.email"
            clearable
            placeholder="请输入邮箱"
          />
        </el-form-item>
      </re-col>

      <re-col :value="12" :xs="24" :sm="24">
        <el-form-item label="日接待上限">
          <el-input
            v-model="newFormInline.dailySessionLimit"
            class="!w-full"
            placeholder="请输入上限，0为不限制"
            @input="
              val =>
                (newFormInline.dailySessionLimit = val.replace(/[^\d]/g, ''))
            "
          />
        </el-form-item>
      </re-col>

      <re-col :value="12" :xs="24" :sm="24">
        <el-form-item label="欢迎语开关">
          <el-switch v-model="newFormInline.welcomeEnabled" />
        </el-form-item>
      </re-col>

      <re-col :value="24" :xs="24" :sm="24">
        <el-form-item label="欢迎语内容">
          <el-input
            v-model="newFormInline.welcomeMessage"
            type="textarea"
            :rows="3"
            maxlength="200"
            show-word-limit
            placeholder="请输入欢迎语"
          />
        </el-form-item>
      </re-col>
      <re-col :value="12" :xs="24" :sm="24">
        <el-form-item label="用户性别">
          <el-select
            v-model="newFormInline.gender"
            placeholder="请选择用户性别"
            class="w-full"
            clearable
          >
            <el-option
              v-for="(item, index) in genderOptions"
              :key="index"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
      </re-col>

      <re-col :value="12" :xs="24" :sm="24">
        <el-form-item label="归属部门" prop="parentId">
          <el-cascader
            v-model="newFormInline.parentId"
            class="w-full"
            :options="newFormInline.higherDeptOptions"
            :props="{
              value: 'id',
              label: 'name',
              emitPath: false,
              checkStrictly: true
            }"
            clearable
            filterable
            placeholder="请选择归属部门"
          >
            <template #default="{ node, data }">
              <span>{{ data.name }}</span>
              <span v-if="!node.isLeaf"> ({{ data.children.length }}) </span>
            </template>
          </el-cascader>
        </el-form-item>
      </re-col>
      <re-col :value="12" :xs="24" :sm="24">
        <el-form-item label="用户角色" prop="roleIds">
          <el-select
            v-model="newFormInline.roleIds"
            multiple
            filterable
            placeholder="请选择用户角色"
            class="w-full"
            clearable
          >
            <el-option
              v-for="item in newFormInline.roleOptions"
              :key="item.id"
              :label="item.roleName"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
      </re-col>
      <re-col
        v-if="newFormInline.title === '新增'"
        :value="12"
        :xs="24"
        :sm="24"
      >
        <el-form-item label="用户状态">
          <el-switch
            v-model="newFormInline.status"
            inline-prompt
            :active-value="1"
            :inactive-value="0"
            active-text="启用"
            inactive-text="停用"
            :style="switchStyle"
          />
        </el-form-item>
      </re-col>

      <re-col>
        <el-form-item label="备注">
          <el-input
            v-model="newFormInline.remark"
            placeholder="请输入备注信息"
            type="textarea"
          />
        </el-form-item>
      </re-col>
    </el-row>
  </el-form>
</template>
