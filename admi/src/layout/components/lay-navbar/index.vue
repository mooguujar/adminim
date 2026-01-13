<script setup lang="ts">
import { useNav } from "@/layout/hooks/useNav";
import { onMounted, onUnmounted, ref, reactive, computed } from "vue";
import { useUserStoreHook } from "@/store/modules/user";
import { updatePassword } from "@/api/user";
import { updateSelfOnlineStatus } from "@/api/home";
import { message } from "@/utils/message";
import LaySearch from "../lay-search/index.vue";
import LayNotice from "../lay-notice/index.vue";
import LayNavMix from "../lay-sidebar/NavMix.vue";
import { useTranslationLang } from "@/layout/hooks/useTranslationLang";
import LaySidebarFullScreen from "../lay-sidebar/components/SidebarFullScreen.vue";
import LaySidebarBreadCrumb from "../lay-sidebar/components/SidebarBreadCrumb.vue";
import LaySidebarTopCollapse from "../lay-sidebar/components/SidebarTopCollapse.vue";

import GlobalizationIcon from "@/assets/svg/globalization.svg?component";
import AccountSettingsIcon from "~icons/ri/user-settings-line";
import LogoutCircleRLine from "~icons/ri/logout-circle-r-line";
import Setting from "~icons/ri/settings-3-line";
import Check from "~icons/ep/check";
import User from "~icons/ri/user-line";
import EyeIcon from "~icons/ri/eye-line";
import EyeOffIcon from "~icons/ri/eye-off-line";

const {
  layout,
  device,
  logout,
  onPanel,
  pureApp,
  username,
  onlineStatus,
  userAvatar,
  avatarsStyle,
  toggleSideBar,
  toAccountSettings,
  getDropdownItemStyle,
  getDropdownItemClass
} = useNav();

const { t, locale, translationCh, translationEn } = useTranslationLang();

const pwdDialogVisible = ref(false);
const pwdFormRef = ref();
const pwdForm = reactive({
  oldPassword: "",
  newPassword: "",
  confirmPassword: ""
});
const onlineStatusTimer = ref<number | null>(null);
const statusSwitching = ref(false);

// 在线状态显示配置
const statusConfig = computed(() => {
  const status = onlineStatus.value;
  if (status === 1) {
    return { label: "在线", type: "success" as const, icon: EyeIcon };
  } else if (status === 2) {
    return { label: "隐身", type: "warning" as const, icon: EyeOffIcon };
  } else {
    return { label: "离线", type: "info" as const, icon: EyeOffIcon };
  }
});

// 切换在线状态（仅在线和隐身之间切换）
async function toggleOnlineStatus(targetStatus: 1 | 2) {
  if (statusSwitching.value) return;
  if (onlineStatus.value === targetStatus) return;
  
  statusSwitching.value = true;
  try {
    const { success, message: msg } = await updateSelfOnlineStatus({
      onlineStatus: targetStatus
    });
    if (success) {
      useUserStoreHook().SET_ONLINESTATUS(targetStatus);
      message(targetStatus === 1 ? "已切换为在线" : "已切换为隐身", { type: "success" });
    } else {
      message(msg || "状态切换失败", { type: "error" });
    }
  } catch (error) {
    message("状态切换失败", { type: "error" });
  } finally {
    statusSwitching.value = false;
  }
}

const validateConfirmPwd = (rule: any, value: any, callback: any) => {
  if (value === "") {
    callback(new Error("请再次输入密码"));
  } else if (value !== pwdForm.newPassword) {
    callback(new Error("两次输入密码不一致!"));
  } else {
    callback();
  }
};

const pwdRules = reactive({
  oldPassword: [{ required: true, message: "请输入旧密码", trigger: "blur" }],
  newPassword: [
    { required: true, message: "请输入新密码", trigger: "blur" },
    { min: 6 as number, message: "密码长度不能少于6位", trigger: "blur" }
  ],
  confirmPassword: [
    { required: true, validator: validateConfirmPwd, trigger: "blur" }
  ]
} as any);

function openPwdDialog() {
  pwdForm.oldPassword = "";
  pwdForm.newPassword = "";
  pwdForm.confirmPassword = "";
  pwdDialogVisible.value = true;
}

function handleUpdatePassword() {
  pwdFormRef.value.validate(async valid => {
    if (valid) {
      try {
         const { success, message: msg } = await updatePassword({
          oldPassword: pwdForm.oldPassword,
          newPassword: pwdForm.newPassword
        });
        if (success) {
        message("修改成功，请重新登录", { type: "success" });
        pwdDialogVisible.value = false;
        logout();
        } else {
          message(msg, { type: "error" });
        }
      } catch (error) {}
    }
  });
}

onMounted(() => {
  useUserStoreHook().updateUserInfo();
  if (onlineStatusTimer.value) {
    window.clearInterval(onlineStatusTimer.value);
  }
  onlineStatusTimer.value = window.setInterval(() => {
    useUserStoreHook().updateUserInfo();
  }, 60000);
});

onUnmounted(() => {
  if (onlineStatusTimer.value) {
    window.clearInterval(onlineStatusTimer.value);
    onlineStatusTimer.value = null;
  }
});
</script>

<template>
  <el-dialog
      v-model="pwdDialogVisible"
      title="修改密码"
      width="400px"
      append-to-body
    >
      <el-form
        ref="pwdFormRef"
        :model="pwdForm"
        :rules="pwdRules"
        label-width="100px"
      >
        <el-form-item label="旧密码" prop="oldPassword">
          <el-input
            v-model="pwdForm.oldPassword"
            type="password"
            placeholder="请输入旧密码"
            show-password
          />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input
            v-model="pwdForm.newPassword"
            type="password"
            placeholder="请输入新密码"
            show-password
          />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input
            v-model="pwdForm.confirmPassword"
            type="password"
            placeholder="请确认新密码"
            show-password
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="pwdDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleUpdatePassword"
            >确认</el-button
          >
        </div>
      </template>
    </el-dialog>
  <div class="navbar bg-[#fff] shadow-xs shadow-[rgba(0,21,41,0.08)]">
    <LaySidebarTopCollapse
      v-if="device === 'mobile'"
      class="hamburger-container"
      :is-active="pureApp.sidebar.opened"
      @toggleClick="toggleSideBar"
    />

    <LaySidebarBreadCrumb
      v-if="layout !== 'mix' && device !== 'mobile'"
      class="breadcrumb-container"
    />

    <LayNavMix v-if="layout === 'mix'" />

    <div v-if="layout === 'vertical'" class="vertical-header-right">
      <!-- 菜单搜索 -->
      <LaySearch id="header-search" />
      <!-- 用户头像和用户名 -->
      <el-dropdown trigger="click">
        <span class="el-dropdown-link navbar-bg-hover select-none">
          <el-avatar :size="22" :src="userAvatar" :style="avatarsStyle">
            <el-icon v-if="!userAvatar" :size="14"><User /></el-icon>
          </el-avatar>
          <p v-if="username" class="dark:text-white">{{ username }}</p>
        </span>
        <template #dropdown>
          <el-dropdown-menu class="logout user-dropdown">
            <el-dropdown-item @click="openPwdDialog">
              <IconifyIconOffline
                :icon="AccountSettingsIcon"
                style="margin: 5px"
              />
              修改密码
            </el-dropdown-item>
            <el-dropdown-item @click="logout">
              <IconifyIconOffline
                :icon="LogoutCircleRLine"
                style="margin: 5px"
              />
              {{ t("buttons.pureLoginOut") }}
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
      <!-- 在线状态下拉菜单（独立） -->
      <el-dropdown trigger="click" class="status-dropdown">
        <span class="status-dropdown-trigger navbar-bg-hover select-none">
          <el-tag :type="statusConfig.type" size="small">
            <!-- <component :is="statusConfig.icon" class="status-icon" /> -->
            {{ statusConfig.label }}
          </el-tag>
        </span>
        <template #dropdown>
          <el-dropdown-menu class="status-dropdown-menu">
            <el-dropdown-item
              :class="{ 'is-active': onlineStatus === 1 }"
              @click="toggleOnlineStatus(1)"
            >
              <span class="status-item">
                <span class="status-dot online" />
                <span>在线</span>
              </span>
            </el-dropdown-item>
            <el-dropdown-item 
              :class="{ 'is-active': onlineStatus === 2 }"
              @click="toggleOnlineStatus(2)"
            >
              <span class="status-item">
                <span class="status-dot invisible" />
                <span>隐身</span>
              </span>
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
      <span
        class="set-icon navbar-bg-hover"
        :title="t('buttons.pureOpenSystemSet')"
        @click="onPanel"
      >
        <IconifyIconOffline :icon="Setting" />
      </span>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.navbar {
  width: 100%;
  height: 48px;
  overflow: hidden;

  .hamburger-container {
    float: left;
    height: 100%;
    line-height: 48px;
    cursor: pointer;
  }

  .vertical-header-right {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    min-width: 280px;
    height: 48px;
    color: #000000d9;

    .el-dropdown-link {
      display: flex;
      align-items: center;
      justify-content: space-around;
      height: 48px;
      padding: 10px;
      color: #000000d9;
      cursor: pointer;

      p {
        font-size: 14px;
      }

    }
  }

  .breadcrumb-container {
    float: left;
    margin-left: 16px;
  }
}

.translation {
  ::v-deep(.el-dropdown-menu__item) {
    padding: 5px 40px;
  }

  .check-zh {
    position: absolute;
    left: 20px;
  }

  .check-en {
    position: absolute;
    left: 20px;
  }
}

.logout {
  width: 120px;

  ::v-deep(.el-dropdown-menu__item) {
    display: inline-flex;
    flex-wrap: wrap;
    min-width: 100%;
  }
}

.user-dropdown {
  width: 120px !important;
}

.status-dropdown {
  margin-left: -8px;
  
  .status-dropdown-trigger {
    display: flex;
    align-items: center;
    height: 48px;
    padding: 0 10px;
    cursor: pointer;
    
    .el-tag {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      cursor: pointer;
      
      .status-icon {
        width: 14px;
        height: 14px;
      }
    }
  }
}

.status-dropdown-menu {
  min-width: 120px;
  
  .el-dropdown-menu__item {
    padding: 8px 16px;
    
    &.is-active {
      background-color: var(--el-dropdown-menuItem-hover-fill);
    }
    
    .status-item {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      
      .status-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        
        &.online {
          background-color: #67c23a;
        }
        
        &.invisible {
          background-color: #909399;
        }
      }
      
      .check-icon {
        margin-left: auto;
        color: var(--el-color-primary);
      }
    }
  }
}
</style>
