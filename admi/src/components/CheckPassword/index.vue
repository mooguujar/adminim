<script setup lang="ts">
import { ref, reactive, watch, onMounted } from "vue";
import { useRoute } from "vue-router";
import { message } from "@/utils/message";
import { storageLocal } from "@pureadmin/utils";
import { updatePassword } from "@/api/user";
import { useUserStoreHook } from "@/store/modules/user";
import { getToken } from "@/utils/auth";
import type { FormInstance, FormRules } from "element-plus";

const changePasswordVisible = ref(false);
const passwordLoading = ref(false);
const passwordFormRef = ref<FormInstance>();
const passwordForm = reactive({
  oldPassword: "",
  newPassword: "",
  confirmPassword: ""
});

const passwordComplexity = /^(?=.*[A-Za-z])(?=.*\d).{6,}$/;

const validateNewPassword = (rule: any, value: string, callback: any) => {
  if (!value) {
    callback();
    return;
  }
  if (value === passwordForm.oldPassword) {
    callback(new Error("新密码不能与旧密码相同"));
    return;
  }
  if (value.length < 6) {
    callback(new Error("密码长度至少6位"));
    return;
  }
  if (!passwordComplexity.test(value)) {
    callback(new Error("密码必须包含字母和数字"));
    return;
  }
  callback();
};

const validateConfirmPassword = (rule: any, value: any, callback: any) => {
  if (value === "") {
    callback(new Error("请再次输入密码"));
  } else if (value !== passwordForm.newPassword) {
    callback(new Error("两次输入密码不一致!"));
  } else {
    callback();
  }
};

const passwordRules = reactive<FormRules>({
  oldPassword: [
    { required: true, message: "请输入旧密码", trigger: "blur" }
  ],
  newPassword: [
    { required: true, message: "请输入新密码", trigger: "blur" },
    { validator: validateNewPassword as any, trigger: ["blur", "change"] }
  ],
  confirmPassword: [
    {
      required: true,
      validator: validateConfirmPassword as any,
      trigger: "blur"
    }
  ]
});

const handleChangePassword = async (formEl: FormInstance | undefined) => {
  if (!formEl) return;
  await formEl.validate(async valid => {
    if (valid) {
      passwordLoading.value = true;
      try {
        const { success, message: msg } = await updatePassword({
          oldPassword: passwordForm.oldPassword,
          newPassword: passwordForm.newPassword
        });
        if (success) {
          message("密码修改成功，请重新登录", { type: "success" });
          changePasswordVisible.value = false;
          useUserStoreHook().logOut();
        } else {
          message(msg, { type: "error" });
        }
      } catch (error) {
        console.error(error);
      } finally {
        passwordLoading.value = false;
      }
    }
  });
};

const userStore = useUserStoreHook();
const route = useRoute();

watch(
  [() => userStore.isFirstLogin, () => route.path],
  ([isFirst]) => {
    // 必须同时满足：是首次登录 且 已登录（有token）
    const token = getToken();
    changePasswordVisible.value = !!isFirst && !!token?.accessToken;
  },
  { immediate: true }
);

onMounted(() => {
    const token = getToken();
    if (storageLocal().getItem("isFirstLogin") && !!token?.accessToken) {
        changePasswordVisible.value = true;
    }
});
</script>

<template>
    <el-dialog
      v-model="changePasswordVisible"
      title="首次登录修改密码"
      width="400px"
      :close-on-click-modal="false"
      :close-on-press-escape="false"
      :show-close="false"
      center
      append-to-body
    >
      <el-form
      ref="passwordFormRef"
      :model="passwordForm"
      :rules="passwordRules"
      label-width="100px"
    >
      <el-form-item label="旧密码" prop="oldPassword">
        <el-input
          v-model="passwordForm.oldPassword"
          type="password"
          placeholder="请输入旧密码"
          show-password
        />
      </el-form-item>
      <el-form-item label="新密码" prop="newPassword">
          <el-input
            v-model="passwordForm.newPassword"
            type="password"
            placeholder="请输入新密码"
            show-password
          />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input
            v-model="passwordForm.confirmPassword"
            type="password"
            placeholder="请再次输入新密码"
            show-password
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" :loading="passwordLoading" @click="handleChangePassword(passwordFormRef)">
            确认修改
          </el-button>
        </div>
      </template>
    </el-dialog>
</template>
