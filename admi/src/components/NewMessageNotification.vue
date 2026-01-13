<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { CircleClose, InfoFilled } from "@element-plus/icons-vue";
import { wsManager } from "@/utils/websocket";
import { useUserStoreHook } from "@/store/modules/user";
import { unlockNotifyAudio, playNotifySound } from "@/utils/notifyAudio";

const router = useRouter();
const username = computed(() => useUserStoreHook()?.username || "");

const visible = ref(false);
const notificationInfo = ref<{
  title: string;
  message: string;
  type: "info" | "success" | "error";
  customerName?: string;
  sessionId?: number;
  customerId?: number;
}>({
  title: "新消息提醒",
  message: "",
  type: "info",
  customerName: "",
  sessionId: undefined,
  customerId: undefined
});

onMounted(() => {
  // 在用户首次交互时解锁音频播放（ws 异步触发的通知音才不会被拦截）
  const handler = () => void unlockNotifyAudio();
  window.addEventListener("pointerdown", handler, { once: true });
  window.addEventListener("keydown", handler, { once: true });
});

const showNotification = (
  opts: {
    title?: string;
    message: string;
    type?: "info" | "success" | "error";
    sessionId?: number;
    customerId?: number;
    customerName?: string;
  }
) => {
  notificationInfo.value = {
    title: opts.title || "新消息提醒",
    message: opts.message,
    type: opts.type || "info",
    sessionId: opts.sessionId,
    customerId: opts.customerId,
    customerName: opts.customerName
  };
  visible.value = true;
  void playNotifySound();

  setTimeout(() => {
    visible.value = false;
  }, 7000);
};

const closeNotification = () => {
  visible.value = false;
};

const handleClickNotification = () => {
  if (notificationInfo.value.sessionId || notificationInfo.value.customerId) {
    router.push({
      path: "/chat",
      query: {
        sessionId: notificationInfo.value.sessionId?.toString() || "",
        customerId: notificationInfo.value.customerId?.toString() || "",
        userName: notificationInfo.value.customerName
      }
    });
    closeNotification();
  }
};

// 监听 WebSocket 消息
const buildAssignmentNotice = (payload: any) => {
  const currentUser = username.value;
  const assignedBy = payload.assignedBy || "系统";
  const assignedTo = payload.assignedToUserName || "";
  const customerName = payload.customerName || "客户";
  const isAssigned =
    payload.type === "session_assigned" || payload.eventType === "session_assigned";
  const isMe = assignedTo && currentUser && assignedTo === currentUser;
  const target = isMe ? "你" : assignedTo || "你";

  const text = isAssigned
    ? `${assignedBy}给${target}分配了一个新会话:${customerName}`
    : `新会话:${customerName}暂未分配`;

  let type: "success" | "info" | "error" = "info";
  if (isAssigned && isMe) type = "success";
  else if (!isAssigned) type = "error";
  else type = "info";

  return { text, type };
};

wsManager.onMessage(payload => {
  const isAssignedEvent =
    payload.type === "session_assigned" ||
    payload.eventType === "session_assigned" ||
    payload.type === "session_unassigned" ||
    payload.eventType === "session_unassigned";

  if (isAssignedEvent) {
    const sessionId = payload.sessionId ? Number(payload.sessionId) : undefined;
    const customerId = payload.customerId ? Number(payload.customerId) : undefined;
    const { text, type } = buildAssignmentNotice(payload);
    showNotification({
      title: "会话通知",
      message: text,
      type,
      sessionId,
      customerId,
      customerName: payload.customerName || ""
    });
    return;
  }

  if (payload.type === "message" || payload.messageType) {
    const senderType = Number(payload.senderType);
    if (senderType === 1) {
      const customerName = payload.visitorName || payload.customerName || "客户";
      const sessionId = payload.sessionId ? Number(payload.sessionId) : undefined;
      const customerId = payload.customerId ? Number(payload.customerId) : undefined;
      let preview = "[消息]";

      if (payload.messageType === 2) {
        preview = "[图片]";
      } else if (payload.messageType === 4) {
        preview = payload.fileName ? `[文件] ${payload.fileName}` : "[文件]";
      } else if (payload.messageType === 7) {
        preview = "[语音]";
      } else if (payload.messageType === 8) {
        preview = "[视频]";
      } else {
        const content = payload.content || payload.message || "";
        preview = content.length > 30 ? content.substring(0, 30) + "..." : content;
      }

      showNotification({
        title: "新消息提醒",
        message: `客户"${customerName}"发送了一条新消息: ${preview}`,
        type: "info",
        sessionId,
        customerId,
        customerName
      });
    }
  }
});
</script>

<template>
  <Teleport to="body">
    <Transition name="message-notification">
      <div
        v-if="visible"
        :class="['new-message-notification', notificationInfo.type]"
        @click="handleClickNotification"
      >
        <div class="notification-header">
          <el-icon class="info-icon"><InfoFilled /></el-icon>
          <span class="notification-title">{{ notificationInfo.title }}</span>
          <el-icon class="close-icon" @click.stop="closeNotification"
            ><CircleClose
          /></el-icon>
        </div>
        <div class="notification-body">
          {{ notificationInfo.message }}
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style lang="scss">
.new-message-notification {
  position: fixed !important;
  bottom: 20px !important;
  right: 20px !important;
  z-index: 99999 !important;
  min-width: 400px;
  max-width: 600px;
  padding: 0;
  background: #e6f4ff;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  cursor: pointer;
  transition: all 0.3s ease;
  pointer-events: auto;

  &:hover {
    background: #d1ebff;
    transform: translateY(-2px);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
  }

  .notification-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 16px;
    border-bottom: 1px solid rgba(64, 158, 255, 0.2);

    .info-icon {
      font-size: 18px;
      color: #409eff;
    }

    .notification-title {
      flex: 1;
      font-size: 15px;
      font-weight: 600;
      color: #303133;
    }

    .close-icon {
      font-size: 16px;
      color: #909399;
      cursor: pointer;
      transition: color 0.2s;

      &:hover {
        color: #606266;
      }
    }
  }

  .notification-body {
    padding: 12px 16px;
    font-size: 14px;
    line-height: 1.5;
    color: #606266;
  }
}

.new-message-notification.success {
  background: #f0f9eb;
  border: 1px solid #c2e7b0;
  .notification-header {
    border-bottom-color: rgba(103, 194, 58, 0.2);
    .info-icon {
      color: #67c23a;
    }
  }
}

.new-message-notification.error {
  background: #fef0f0;
  border: 1px solid #fbc4c4;
  .notification-header {
    border-bottom-color: rgba(245, 108, 108, 0.2);
    .info-icon {
      color: #f56c6c;
    }
  }
}

.message-notification-enter-active,
.message-notification-leave-active {
  transition: all 0.3s ease;
}

.message-notification-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.message-notification-leave-to {
  opacity: 0;
  transform: translateY(20px);
}
</style>
