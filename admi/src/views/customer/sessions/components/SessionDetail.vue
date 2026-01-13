<script setup lang="ts">
import { ref, watch, nextTick } from "vue";
import { useRouter } from "vue-router";
import { getSessionMessages } from "@/api/customer";
import { ElMessageBox, ElMessage } from "element-plus";
import { CircleClose, Document, Loading } from "@element-plus/icons-vue";
import Message from "~icons/ep/message";
import Location from "~icons/ep/location";
import Globe from "~icons/ep/guide";

const props = defineProps({
  row: {
    type: Object,
    default: () => ({})
  }
});

const emit = defineEmits(["close"]);

const router = useRouter();

function handleReply() {
  if (!props.row?.sessionId) return;
  router.push({
    path: "/chat",
    query: {
      sessionId: props.row.sessionId,
      customerId: props.row.customerId,
      userName: props.row.customerName
    }
  });
}

function handleCloseSession() {
  ElMessageBox.confirm("确认要关闭当前会话吗？", "提示", {
    confirmButtonText: "确认",
    cancelButtonText: "取消",
    type: "warning"
  })
    .then(() => {
      // Here you would call the API to close the session
      // await closeSession(props.row.sessionId);
      ElMessage.success("会话已关闭");
      emit("close");
    })
    .catch(() => {});
}

const messages = ref([]);
const loading = ref(false);
const scrollContainer = ref<HTMLElement | null>(null);

  const extractImgSrc = (html?: string | null) => {
  if (!html) return "";
  const match = html.match(/<img[^>]*src=["']([^"']+)["']/i);
  return match?.[1] || "";
};

const deriveFileName = (url?: string | null, fallback?: string | null) => {
  if (fallback) return fallback;
  if (!url) return "";
  try {
    const cleanUrl = url.split("?")[0];
    const parts = cleanUrl.split("/");
    const name = parts[parts.length - 1];
    return decodeURIComponent(name || "");
  } catch {
    return "";
  }
};

const formatContentWithSender = (content: string | undefined | null) => {
  return content || "";
};

const videoErrors = ref<Map<number, boolean>>(new Map());

const handleVideoError = (msgId: number) => {
  videoErrors.value.set(msgId, true);
};

const hasVideoError = (msgId: number) => {
  return videoErrors.value.get(msgId) === true;
};

async function loadMessages() {
  if (!props.row?.sessionId) return;
  loading.value = true;
  try {
    const res = await getSessionMessages(props.row.sessionId, { pageSize: 50 });
    if (res.success && res.data) {
      const messageList = Array.isArray(res.data)
        ? res.data
        : Array.isArray((res.data as any)?.items)
          ? (res.data as any).items
          : [];
      messages.value = messageList.map((msg: any) => {
        const fileUrlFromContent = extractImgSrc(msg.content || msg.message);
        const fileUrl = msg.fileUrl || fileUrlFromContent || "";
        const messageType = Number(msg.messageType) || (fileUrl ? 2 : 1);
        return {
          id: msg.messageId || msg.id || Date.now(),
          type: Number(msg.senderType) === 1 ? "received" : "sent",
          senderType: Number(msg.senderType),
          messageType,
          fileUrl,
          fileName: deriveFileName(fileUrl, msg.fileName || ""),
          fileSize: msg.fileSize || null,
          content: formatContentWithSender(msg.content || msg.message),
          time: new Date(msg.sentTime || msg.createTime).toLocaleTimeString(
            "zh-CN",
            {
              hour: "2-digit",
              minute: "2-digit"
            }
          )
        };
      });
      nextTick(() => {
         if (scrollContainer.value) {
        scrollContainer.value.scrollTop = scrollContainer.value.scrollHeight;
      }
      });
    }
  } catch (error) {
    console.error(error);
  } finally {
    loading.value = false;
  }
}

watch(
  () => props.row,
  () => {
    loadMessages();
  },
  { deep: true, immediate: true }
);
</script>

<template>
  <div class="detail-container h-full flex">
    <!-- Left: Chat Area -->
    <div class="flex-1 flex flex-col border-r border-gray-200 pr-4">
      <div
        ref="scrollContainer"
        class="flex-1 bg-gray-50 rounded-lg p-4 overflow-y-auto relative"
      >
        <div
          v-if="loading"
          class="absolute inset-0 flex items-center justify-center"
        >
          <el-icon class="is-loading"><Loading /></el-icon>
        </div>
        <div
          v-else-if="messages.length === 0"
          class="h-full flex flex-col items-center justify-center text-gray-400"
        >
          <div class="text-4xl mb-2">
            <IconifyIconOffline :icon="Message" />
          </div>
          <div>暂无聊天记录</div>
        </div>
        <div v-else class="space-y-4 p-2">
          <div
            v-for="(msg, index) in messages"
            :key="index"
            class="flex w-full"
            :class="msg.senderType === 1 ? 'justify-start' : 'justify-end'"
          >
            <div
              class="max-w-[70%] rounded-lg p-3 relative"
              :class="
                msg.senderType === 1
                  ? 'bg-white border border-gray-200 text-gray-800'
                  : 'bg-blue-500 text-white'
              "
            >
              <!-- Content Handling -->
              <template v-if="msg.messageType == 2 || extractImgSrc(msg.content)">
                <div class="cursor-pointer">
                  <el-image
                    :src="msg.fileUrl || extractImgSrc(msg.content)"
                    :preview-src-list="[(msg.fileUrl || extractImgSrc(msg.content))]"
                    fit="contain"
                    class="rounded max-h-[200px]"
                    :lazy="true"
                    :hide-on-click-modal="true"
                    :initial-index="0"
                  >
                    <template #error>
                      <div class="flex items-center justify-center bg-gray-100 h-[100px] w-[100px] text-gray-400 text-xs">
                        图片加载失败
                      </div>
                    </template>
                  </el-image>
                </div>
              </template>

              <template
                v-else-if="
                  (msg.messageType == 8 || (msg.messageType as any) == 'video') &&
                  msg.fileUrl
                "
              >
                <div class="min-w-[200px]">
                  <template v-if="hasVideoError(msg.id)">
                    <div class="flex flex-col items-center justify-center bg-gray-100 p-4 rounded text-gray-500">
                      <el-icon class="text-xl mb-1"><CircleClose /></el-icon>
                      <span class="text-xs">视频地址无法播放</span>
                    </div>
                  </template>
                  <video
                    v-else
                    :src="msg.fileUrl"
                    controls
                    preload="metadata"
                    class="w-full rounded max-h-[300px]"
                    @error="handleVideoError(msg.id)"
                  >
                    您的浏览器不支持视频播放
                  </video>
                </div>
              </template>

              <template v-else-if="msg.messageType == 4 || (msg.messageType as any) == 'file'">
                <a
                  class="flex items-center gap-2 hover:opacity-80 underline decoration-dotted"
                  :href="msg.fileUrl"
                  target="_blank"
                  rel="noreferrer"
                >
                  <el-icon><Document /></el-icon>
                  <span>{{ msg.fileName || "未知文件" }}</span>
                </a>
              </template>

              <div v-else class="text-sm break-words">{{ msg.content }}</div>
              
              <div
                class="text-xs mt-1"
                :class="
                  msg.senderType === 1 ? 'text-gray-400' : 'text-blue-100'
                "
              >
                {{ msg.time }}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div
        class="mt-4 flex gap-2 justify-end border-t pt-4 bg-white sticky bottom-0 z-10"
      >
        <el-button
          type="primary"
          @click="handleReply"
          >回聊</el-button
        >
        <el-button @click="handleCloseSession">关闭会话</el-button>
      </div>
    </div>

    <!-- Right: Customer Info -->
    <div class="w-[300px] pl-4 flex flex-col gap-6">
      <!-- Header with Avatar -->
      <div class="text-center">
        <el-avatar :size="64" :src="row.customerAvatar" class="mb-2">
          {{ row.customerName?.charAt(0) }}
        </el-avatar>
        <div class="font-bold text-lg">{{ row.customerName }}</div>
        <div class="text-green-500 text-sm mt-1">
          <span class="inline-block w-2 h-2 rounded-full bg-green-500 mr-1" />
          在线
        </div>
      </div>

      <!-- Basic Info Tags -->
      <div class="flex flex-wrap gap-2 justify-center">
        <el-tag size="small" effect="plain">{{ row.sessionId }} 会话ID</el-tag>
        <el-tag size="small" type="success" effect="plain"
          >{{ row.channelType }} 来源渠道</el-tag
        >
        <el-tag size="small" type="warning" effect="plain"
          >{{ row.agentName || "未分配" }} 接待成员</el-tag
        >
      </div>

      <el-divider class="!my-0" />

      <!-- Contact Info -->
      <div class="space-y-3 text-sm text-gray-600">
        <div class="flex items-center">
          <span class="w-20 text-gray-400">邮箱</span>
          <span>{{ row.email || "-" }}</span>
        </div>
        <div class="flex items-center">
          <span class="w-20 text-gray-400">手机</span>
          <span>{{ row.phone || "-" }}</span>
        </div>
      </div>

      <el-divider class="!my-0" />

      <!-- Tags -->
      <div>
        <div class="text-sm font-bold mb-2">客户标签</div>
        <div class="flex flex-wrap gap-2">
          <el-tag size="small" type="warning" effect="plain">VIP</el-tag>
          <el-tag size="small" type="danger" effect="plain">重要客户</el-tag>
        </div>
      </div>

      <el-divider class="!my-0" />

      <!-- Personal Info -->
      <div>
        <div class="text-sm font-bold mb-2">个人信息</div>
        <div class="space-y-3 text-sm text-gray-600">
          <div class="flex items-center">
            <IconifyIconOffline :icon="Globe" class="mr-2" />
            <span>中文</span>
          </div>
          <div class="flex items-center">
            <IconifyIconOffline :icon="Location" class="mr-2" />
            <span>中国 北京</span>
          </div>
        </div>
      </div>

      <el-divider class="!my-0" />

      <!-- Session Info -->
      <div>
        <div class="text-sm font-bold mb-2">会话信息</div>
        <!-- Add session specific info here if needed -->
      </div>
    </div>
  </div>
</template>

<style scoped>
:deep(.el-divider__text) {
  font-size: 12px;
  color: #909399;
}
</style>
