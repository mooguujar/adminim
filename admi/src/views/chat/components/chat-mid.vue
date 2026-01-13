<script setup lang="ts">
import { ref, nextTick, watch, onMounted, onUnmounted, computed } from "vue";
import {
  Document,
  PictureFilled,
  Paperclip,
  Promotion,
  CircleClose
} from "@element-plus/icons-vue";
import { sendMessage as sendMessageApi, SendMessageRequest } from "@/api/im";
import { markSessionRead, getSessionMessages } from "@/api/customer";
import { wsManager } from "@/utils/websocket";
import {
  getQuickReplyList,
  getCategoryTree,
  type QuickReplyDto,
  type QuickReplyCategoryDto
} from "@/api/quickReplies";
import { uploadMaterial } from "@/api/materials";
import { ElMessage } from "element-plus";
import { Search } from "@element-plus/icons-vue";
import MaterialsDialog from "@/views/customer/materials/index.vue";
import { MaterialType } from "@/api/materials";
import dayjs from "dayjs";
import { useUserStoreHook } from "@/store/modules/user";
import userAvatar from "@/assets/user.jpg";

defineOptions({ name: "ChatMid" });

const props = defineProps<{
  clientId?: number;
  sessionId?: number;
  userName?: string;
  userOnline?: boolean; // 用户在线状态
  readonly?: boolean; // 只读模式
  avatarUrl?: string; //
}>();

const emit = defineEmits<{
  (e: "message-received", data: { sessionId: number; message: any }): void;
  (e: "unread-cleared", sessionId: number): void;
  (e: "updateUserStatus", isOnline: boolean): void;
  (e: "updateClientId", clientId: number): void;
  (
    e: "incoming-message",
    data: {
      sessionId: number;
      senderType?: number;
      content?: string;
      preview?: string;
      time?: string;
      isCurrent?: boolean;
      visitorName?: string;
      clientId?: number;
      eventType?: string;
    }
  ): void;
}>();

const currentUser = ref({
  id: props.clientId || 0,
  name: props.userName || "未选择用户",
  online: false,
  unread: 0,
  avatarUrl: null as string | null
});

const currentAgentAvatar = computed(() => {
  const avatar = useUserStoreHook()?.avatar;
  return avatar && avatar !== "" ? avatar : null;
});

const sending = ref(false);

const MAX_MESSAGES = 500;
const isUnmounting = ref(false);

const messages = ref<
  Array<{
    id: number;
    avatarUrl?: string | null;
    type: "received" | "sent";
    messageType?: number;
    fileUrl?: string | null;
    fileName?: string | null;
    fileSize?: number | null;
    senderType?: number;
    senderName?: string; // 发送方名称
    content: string;
    time: string;
    timestamp?: string; // ISO时间戳
  }>
>([]);

const inputContent = ref("");

const quickReplies = ref(["这是我收藏的常用回复语"]);

const messagesWithDateSeparator = computed(() => {
  const result: Array<any> = [];
  let lastDate = "";

  console.log(100222, messages.value);
  messages.value.forEach((msg, index) => {
    const msgTimestamp = msg.timestamp || new Date().toISOString();
    const msgDate = dayjs(msgTimestamp).format("YYYY-MM-DD");

    if (msgDate !== lastDate) {
      const today = dayjs().format("YYYY-MM-DD");
      const dateLabel =
        msgDate === today
          ? "今天"
          : dayjs(msgTimestamp).format("YYYY年MM月DD日");

      result.push({
        id: `date-${msgDate}`,
        type: "date-separator",
        dateLabel
      });
      lastDate = msgDate;
    }

    result.push(msg);
  });

  return result;
});

const showEmojiPanel = ref(false);

const emojiList = ref([
  "😊",
  "😄",
  "😁",
  "😆",
  "😅",
  "🤣",
  "😂",
  "🙂",
  "😉",
  "😍",
  "🥰",
  "😘",
  "😗",
  "😚",
  "😋",
  "😛",
  "😜",
  "🤪",
  "😝",
  "🤑",
  "🤗",
  "🤭",
  "🤫",
  "🤔",
  "🤐",
  "🤨",
  "😐",
  "😑",
  "😶",
  "😏",
  "😒",
  "🙄",
  "😬",
  "🤥",
  "😌",
  "😔",
  "😪",
  "🤤",
  "😴",
  "😷",
  "🤒",
  "🤕",
  "🤢",
  "🤮",
  "🤧",
  "🥵",
  "🥶",
  "🥴",
  "😵",
  "🤯",
  "😎",
  "🤓",
  "🧐",
  "😕",
  "😟",
  "🙁",
  "😮",
  "😯",
  "😲",
  "😳",
  "🥺",
  "😦",
  "😧",
  "😨",
  "😰",
  "😥",
  "😢",
  "😭",
  "😱",
  "😖",
  "😣",
  "😞",
  "😓",
  "😩",
  "😫",
  "🥱",
  "😤",
  "😡",
  "😠",
  "🤬",
  "👍",
  "👎",
  "👌",
  "✌️",
  "🤞",
  "🤟",
  "🤘",
  "🤙",
  "👋",
  "🤚",
  "✋",
  "🖐️",
  "👏",
  "🙌",
  "👐",
  "🤲",
  "🤝",
  "🙏",
  "❤️",
  "💔"
]);

const messageListRef = ref<HTMLElement | null>(null);

const videoErrors = ref<Map<number, boolean>>(new Map());

const handleVideoError = (msgId: number) => {
  videoErrors.value.set(msgId, true);
};

const hasVideoError = (msgId: number) => {
  return videoErrors.value.get(msgId) === true;
};

const handleQuickReply = (text: string) => {
  inputContent.value = text;
};

console.log(100222, props.clientId, props.sessionId);

const sendMessage = async (
  data_?:
    | {
        content?: string;
        messageType?: "text" | "image" | "video" | "file";
        fileUrl?: string;
        fileName?: string;
        fileSize?: number;
      }
    | undefined
) => {
  const sessionId = props.sessionId;
  const receiveClientId = props.clientId || props.sessionId;
  if (!sessionId || !receiveClientId) {
    ElMessage.warning("请先选择聊天用户");
    return;
  }

  let content = inputContent.value.trim();
  let messageType: "text" | "image" | "video" | "file" = "text";
  let fileUrl = "";
  let fileName = "";
  let fileSize = 0;

  let requestData: SendMessageRequest;

  if (data_ && typeof data_ === "object") {
    messageType = data_.messageType || "text";
    fileUrl = data_.fileUrl || "";
    fileName = data_.fileName || "";
    fileSize = data_.fileSize || 0;
    content = data_.content || content;
  }

  if (messageType === "image" && fileUrl) {
    // 发送图片
    requestData = {
      receiveClientId,
      images: [
        {
          url: fileUrl,
          fileName: fileName || "图片"
        }
      ],
      sessionId: props.sessionId,
      isReceipt: true
    };
  } else if (messageType === "video" && fileUrl) {
    // 发送视频
    requestData = {
      receiveClientId,
      videoUrl: fileUrl,
      fileSize: fileSize || 0,
      sessionId: props.sessionId,
      isReceipt: true
    };
  } else if (messageType === "file" && fileUrl) {
    // 发送文件
    requestData = {
      receiveClientId,
      fileUrl: fileUrl,
      fileName: fileName || "文件",
      fileSize: fileSize || 0,
      sessionId: props.sessionId,
      isReceipt: true
    };
  } else {
    // 发送文本
    if (!content.trim()) {
      ElMessage.warning("请输入消息内容");
      return;
    }
      requestData = {
        receiveClientId,
        text: content,
        sessionId: props.sessionId,
        isReceipt: true
      };
    }

  sending.value = true;

  try {
    const res = await sendMessageApi(requestData);

    if (res.success) {
      const sentTime = res.data?.sentTime
        ? new Date(res.data.sentTime).toLocaleTimeString("zh-CN", {
            hour: "2-digit",
            minute: "2-digit"
          })
        : new Date().toLocaleTimeString("zh-CN", {
            hour: "2-digit",
            minute: "2-digit"
          });

      let displayContent = content;
      if (messageType === "image" && fileUrl) {
        displayContent = `<img src="${fileUrl}" alt="${fileName || "图片"}">`;
      } else if (messageType === "video" && fileUrl) {
        displayContent = fileUrl;
      } else if (messageType === "file" && fileUrl) {
        displayContent = fileUrl;
      }

      const sentTimestamp = res.data?.sentTime || new Date().toISOString();
      const responseData = res.data as any;

      messages.value.push({
        id: Date.now(),
        type: "sent",
        avatarUrl: currentAgentAvatar.value,
        senderType: 2,
        senderName: responseData?.senderName || useUserStoreHook().nickname || "客服",
        content: displayContent,
        messageType:
          messageType === "text"
            ? 1
            : messageType === "image"
              ? 2
              : messageType === "video"
                ? 8
                : 4,
        fileUrl: fileUrl || undefined,
        fileName: fileName || undefined,
        fileSize: fileSize || undefined,
        time: sentTime,
        timestamp: sentTimestamp
      });

      if (messages.value.length > MAX_MESSAGES) {
        messages.value.shift();
      }

      inputContent.value = "";

      nextTick(() => {
        if (messageListRef.value) {
          messageListRef.value.scrollTop = messageListRef.value.scrollHeight;
        }
      });

      const preview = getMessagePreview(
        messageType === "text"
          ? 1
          : messageType === "image"
            ? 2
            : messageType === "video"
              ? 8
              : 4,
        formatContentWithSender(displayContent),
        fileName || null
      );
      emit("incoming-message", {
        sessionId: Number(props.sessionId),
        senderType: 2, // 2 表示客服/坐席发送
        content: formatContentWithSender(displayContent),
        preview,
        time: res.data?.sentTime || new Date().toISOString(),
        isCurrent: true
      });
    } else {
      ElMessage.error(res.message || "发送消息失败");
    }
  } catch (error) {
    console.error("发送消息失败:", error);
    ElMessage.error("发送消息失败，请稍后重试");
  } finally {
    sending.value = false;
  }
};

watch(
  () => ({
    clientId: props.clientId,
    userName: props.userName,
    sessionId: props.sessionId,
    userOnline: props.userOnline,
    avatarUrl: props.avatarUrl
  }),
  (newVal, oldVal) => {
    currentUser.value.id = newVal.clientId || 0;
    currentUser.value.name = newVal.userName || "未选择用户";
    currentUser.value.online =
      newVal.userOnline !== undefined ? newVal.userOnline : !!newVal.clientId;
    currentUser.value.avatarUrl =
      newVal.avatarUrl !== undefined ? newVal.avatarUrl || null : null;

    if (newVal.sessionId && newVal.sessionId !== oldVal?.sessionId) {
      messages.value = []; // 清空当前消息
      videoErrors.value.clear(); // 清除视频错误状态
      loadSessionMessages();
      markAsRead(newVal.sessionId);
    }
  }
);

let wsUnsubscribe: (() => void) | null = null;

const formatContentWithSender = (content: string | undefined | null) => {
  return content || "";
};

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

const formatFileSize = (size?: number | null) => {
  if (!size || size <= 0) return "";
  if (size < 1024) return `${size}B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)}KB`;
  return `${(size / (1024 * 1024)).toFixed(1)}MB`;
};

const buildAssignmentNotice = (payload: any) => {
  const username = useUserStoreHook()?.username || "";
  const assignedBy = payload.assignedBy || "系统";
  const assignedTo = payload.assignedToUserName || "";
  const customerName = payload.customerName || "客户";
  const isAssigned =
    payload.type === "session_assigned" || payload.eventType === "session_assigned";
  const isMe = assignedTo && username && assignedTo === username;
  const target = isMe ? "你" : assignedTo || "你";

  const text = isAssigned
    ? `${assignedBy}给${target}分配了一个新会话:${customerName}`
    : `新会话:${customerName}暂未分配`;

  return { text };
};

const getMessagePreview = (
  messageType: number,
  content: string,
  fileName?: string | null
) => {
  switch (messageType) {
    case 2: // image
      return "[图片]";
    case 4: // file
      return fileName ? `[文件] ${fileName}` : "[文件]";
    case 7: // voice
      return "[语音]";
    case 8: // video
      return "[视频]";
    case 9: // quick-buttons
      return "[快捷按钮]";
    case 3: // mixed
      return content || "[混合消息]";
    default: // 1 -> text
      return content || "[文本]";
  }
};

const handleWebSocketMessage = (payload: any) => {
  if (
    payload.type === "session_assigned" ||
    payload.eventType === "session_assigned" ||
    payload.type === "session_unassigned" ||
    payload.eventType === "session_unassigned"
  ) {
    const sessionId = Number(payload.sessionId);
    const time = payload.timestamp || payload.time || new Date().toISOString();
    const { text } = buildAssignmentNotice(payload);

    emit("incoming-message", {
      sessionId,
      senderType: 4,
      content: text,
      preview: text,
      time,
      isCurrent: sessionId === props.sessionId,
      visitorName: payload.customerName,
      clientId: payload.customerId || undefined,
      eventType: payload.eventType || payload.type
    });
    return;
  }

  if (payload.type === "message" || payload.messageType) {
    const msgSessionId = Number(payload.sessionId);
    const messageContent = payload.content || payload.message;
    const messageTime =
      payload.sentTime || payload.time || new Date().toISOString();
    const senderType = Number(payload.senderType);
    const rawMessageType = Number(payload.messageType) || 1;
    const fileUrlFromContent = extractImgSrc(messageContent);
    const fileUrl = payload.fileUrl || fileUrlFromContent || "";
    let messageType = rawMessageType || (fileUrl ? 2 : 1);
    // 按协议：1文本/2文件/3视频，图片可以由 fileUrl 推断
    if (messageType === 2 && /\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i.test(fileUrl)) {
      messageType = 2; // 仍保留文件类型，但预览用图片判断
    }
    if (messageType === 3 && !fileUrl) {
      // 没有视频地址，降级为文本
      messageType = 1;
    }
    const fileName = deriveFileName(fileUrl, payload.fileName || "");
    const fileSize = payload.fileSize || null;
    const incomingClientId =
      payload.clientId !== undefined && payload.clientId !== null
        ? Number(payload.clientId)
        : msgSessionId || 0;

    const preview = getMessagePreview(
      messageType,
      formatContentWithSender(messageContent),
      fileName
    );

    emit("incoming-message", {
      sessionId: msgSessionId,
      senderType,
      content: formatContentWithSender(messageContent),
      preview,
      time: messageTime,
      isCurrent: msgSessionId === props.sessionId,
      visitorName: payload.visitorName,
      clientId: incomingClientId || undefined
    });

    if (
      msgSessionId === props.sessionId &&
      (senderType === 1 ||
        senderType === 2 ||
        senderType === 3 ||
        senderType === 4)
    ) {
      const wasOnline = currentUser.value.online;
      if (senderType === 1) {
        currentUser.value.online = true;
        if (!wasOnline) {
          emit("updateUserStatus", true);
        }
      }
      const formattedTime = new Date(messageTime).toLocaleTimeString("zh-CN", {
        hour: "2-digit",
        minute: "2-digit"
      });

      const data: any = {
        id: payload.messageId || Date.now(),
        avatarUrl: payload.avatarUrl || null,
        type: senderType === 1 ? "received" : "sent",
        senderType,
        messageType,
        fileUrl,
        fileName,
        fileSize,
        senderName: payload.senderName || "",
        content: formatContentWithSender(messageContent),
        time: formattedTime,
        timestamp: messageTime
      };

      if (incomingClientId) {
        currentUser.value.id = incomingClientId;
        emit("updateClientId", incomingClientId);
      }

      messages.value.push(data);
      // console.log(100222111, messages.value);

      if (messages.value.length > MAX_MESSAGES) {
        messages.value.shift();
      }

      nextTick(() => {
        if (messageListRef.value) {
          messageListRef.value.scrollTop = messageListRef.value.scrollHeight;
        }
      });

      markAsRead(msgSessionId);
    }
  }
};

const markAsRead = async (sessionId: number) => {
  if (!sessionId) return;

  try {
    await markSessionRead(sessionId);
    emit("unread-cleared", sessionId);
  } catch (error) {
    console.error("标记已读失败:", error);
  }
};

const loadSessionMessages = async () => {
  const sid = props.sessionId;
  if (!sid) return;
  try {
    const res = await getSessionMessages(sid, { pageSize: 50 });
    if (res.success && res.data) {
      const messageList = Array.isArray(res.data)
        ? res.data
        : Array.isArray((res.data as any)?.items)
          ? (res.data as any).items
          : [];
      // console.log(100222222, messageList);
      messages.value = messageList.map((msg: any) => {
        const rawContent = msg.content || msg.message;
        const normalizedContent =
          typeof rawContent === "string" ? rawContent.trim() : rawContent;
        const fileUrlFromContent = extractImgSrc(rawContent);
        const contentUrl =
          typeof normalizedContent === "string" &&
          /^https?:\/\//i.test(normalizedContent)
            ? normalizedContent
            : "";
        const fileUrl = (
          msg.fileUrl ||
          fileUrlFromContent ||
          contentUrl ||
          ""
        ).trim();
        let messageType = Number(msg.messageType) || (fileUrl ? 2 : 1);
        // 按协议：1文本/2文件/3视频，图片可通过 url 判断
        if (
          messageType === 2 &&
          /\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i.test(fileUrl)
        ) {
          messageType = 2;
        }
        if (messageType === 3 && !fileUrl) {
          messageType = 1;
        }
        const content = rawContent;
        const msgTimestamp = msg.sentTime || msg.createTime;
        return {
          ...msg,
          id: msg.messageId || msg.id || Date.now(),
          type: Number(msg.senderType) === 1 ? "received" : "sent",
          senderType: Number(msg.senderType),
          senderName:
            msg.senderName || (Number(msg.senderType) === 2 ? "客服" : ""),
          messageType,
          fileUrl,
          fileName: deriveFileName(fileUrl, msg.fileName || ""),
          fileSize: msg.fileSize || null,
          content: formatContentWithSender(content || msg.message),
          time: new Date(msgTimestamp).toLocaleTimeString("zh-CN", {
            hour: "2-digit",
            minute: "2-digit"
          }),
          timestamp: msgTimestamp
        };
      });

      nextTick(() => {
        if (messageListRef.value) {
          messageListRef.value.scrollTop = messageListRef.value.scrollHeight;
        }
      });
    }
  } catch (error) {
    console.error("加载 失败:", error);
  }
};

onMounted(async () => {
  if (!wsManager.connected) {
    await wsManager.connect();
  }

  wsUnsubscribe = wsManager.onMessage(handleWebSocketMessage);

  if (props.sessionId) {
    loadSessionMessages();
    markAsRead(props.sessionId);
  }
});

onUnmounted(() => {
  isUnmounting.value = true;
  if (wsUnsubscribe) {
    wsUnsubscribe();
    wsUnsubscribe = null;
  }
  if (searchTimer) {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
});

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey) {
    e.preventDefault(); // 阻止默认换行行为
    sendMessage(null);
  }
};

const toggleEmojiPanel = () => {
  showEmojiPanel.value = !showEmojiPanel.value;
};

const selectEmoji = (emoji: string) => {
  inputContent.value += emoji;
  showEmojiPanel.value = false;
};

const closeEmojiPanel = () => {
  showEmojiPanel.value = false;
};

const materialsDialogVisible = ref(false);

// 素材库弹窗
const uploadImage = () => {
  materialsDialogVisible.value = true;
};

const closeMaterialsDialog = () => {
  materialsDialogVisible.value = false;
};

const handleMaterialSelect = async (material: {
  fileUrl: string;
  materialType: number;
  materialName: string;
}) => {
  materialsDialogVisible.value = false;
  if (!props.clientId || !props.sessionId) {
    ElMessage.warning("请先选择聊天用户");
    return;
  }

  let messageType: "image" | "video" | "file" = "image";

  switch (material.materialType) {
    case MaterialType.Image:
      messageType = "image";
      break;
    case MaterialType.Video:
      messageType = "video";
      break;
    case MaterialType.File:
    default:
      messageType = "file";
  }

  await sendMessage({
    messageType,
    fileUrl: material.fileUrl,
    fileName: material.materialName
  });
};

const quickReplyDialogVisible = ref(false);
const quickReplyList = ref<QuickReplyDto[]>([]);
const quickReplyLoading = ref(false);
const quickReplyKeyword = ref("");
const categoryTree = ref<QuickReplyCategoryDto[]>([]);
const selectedLevel1Id = ref<number | null>(null);

const level1Options = computed(() => {
  return categoryTree.value.map(item => ({
    id: item.id,
    name: item.categoryName
  }));
});

const openQuickReplyDialog = async () => {
  quickReplyDialogVisible.value = true;
  quickReplyKeyword.value = "";
  await loadCategoryTree();
  if (!selectedLevel1Id.value && level1Options.value.length > 0) {
    selectedLevel1Id.value = level1Options.value[0].id;
  }
  await loadQuickReplies();
};

const closeQuickReplyDialog = () => {
  quickReplyDialogVisible.value = false;
};

const loadCategoryTree = async () => {
  try {
    const res = await getCategoryTree({ status: 1 });
    if (res.success && res.data) {
      categoryTree.value = res.data;
    }
  } catch (error) {
    console.error("加载分类失败:", error);
  }
};

const loadQuickReplies = async () => {
  if (!selectedLevel1Id.value) return;

  quickReplyLoading.value = true;
  try {
    const res = await getQuickReplyList({
      keyword: quickReplyKeyword.value || undefined,
      categoryId: selectedLevel1Id.value,
      status: 1,
      pageSize: 100
    });
    if (res.success && res.data) {
      quickReplyList.value = res.data.items || [];
    }
  } catch (error) {
    console.error("加载话术失败:", error);
  } finally {
    quickReplyLoading.value = false;
  }
};

const handleLevel1Change = (id: number) => {
  selectedLevel1Id.value = id;
  loadQuickReplies();
};

let searchTimer: number | null = null;

const debouncedSearch = () => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  searchTimer = window.setTimeout(() => {
    loadQuickReplies();
    searchTimer = null;
  }, 500);
};

const handleQuickReplySearch = () => {
  if (searchTimer) {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
  loadQuickReplies(); // 立即执行搜索
};

watch(quickReplyKeyword, () => {
  if (quickReplyDialogVisible.value) {
    debouncedSearch();
  }
});

const selectQuickReply = (reply: QuickReplyDto) => {
  inputContent.value = reply.replyContent;
  quickReplyDialogVisible.value = false;
};

const formatDate = (timestamp: string) => {
  return dayjs(timestamp).format("YYYY年MM月DD日 HH:mm");
};

const formatMessageTime = (timestamp: string) => {
  if (!timestamp) return "";
  return dayjs(timestamp).format("MM-DD HH:mm");
};

const getReplyTag = (categoryId: number): string => {
  for (const level1 of categoryTree.value) {
    for (const level2 of level1.children || []) {
      for (const level3 of level2.children || []) {
        if (level3.id === categoryId) {
          return level2.categoryName;
        }
      }
      if (level2.id === categoryId) {
        return level2.categoryName;
      }
    }
  }
  return "常用语";
};

// 上传附件
const fileInputRef = ref<HTMLInputElement | null>(null);
const uploadingAttachment = ref(false);

const uploadAttachment = () => {
  if (!props.clientId || !props.sessionId) {
    ElMessage.warning("请先选择聊天用户");
    return;
  }
  fileInputRef.value?.click();
};

const handlePaste = async (event: ClipboardEvent) => {
  if (!props.clientId || !props.sessionId) {
    return; //
  }

  const items = event.clipboardData?.items;
  if (!items) return;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.type.indexOf("image") !== -1) {
      event.preventDefault(); // 阻止默认粘贴行为

      const file = item.getAsFile();
      if (!file) return;

      const maxSize = 100 * 1024 * 1024;
      if (file.size > maxSize) {
        ElMessage.warning("图片大小不能超过 100MB");
        return;
      }

      uploadingAttachment.value = true;

      try {
        const formData = new FormData();
        const fileName = `screenshot_${Date.now()}.png`;
        formData.append("file", file);
        formData.append("materialName", fileName);

        const uploadRes = await uploadMaterial(formData);

        if (uploadRes.success && uploadRes.data?.fileUrl) {
          sendMessage({
            messageType: "image",
            fileUrl: uploadRes.data.fileUrl,
            fileName: fileName
          });
        } else {
          ElMessage.error("上传图片失败");
        }
      } catch (error: any) {
        console.error("上传图片失败:", error);
        ElMessage.error(error?.message || "上传图片失败");
      } finally {
        uploadingAttachment.value = false;
      }
      break; // 只处理第一个图片
    }
  }
};

const handleFileSelect = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  const isImage = file.type.startsWith("image/");
  const isVideo = file.type.startsWith("video/");

  // 只支持图片和视频
  if (!isImage && !isVideo) {
    ElMessage.warning("请选择图片或视频文件");
    input.value = "";
    return;
  }

  const maxSize = 10 * 1024 * 1024;
  if (file.size > maxSize) {
    ElMessage.warning("文件大小不能超过 10MB");
    input.value = "";
    return;
  }

  uploadingAttachment.value = true;

  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("materialName", file.name);

    const uploadRes = await uploadMaterial(formData);

    if (uploadRes.success && uploadRes.data?.fileUrl) {
      if (isVideo) {
        sendMessage({
          messageType: "video",
          fileUrl: uploadRes.data.fileUrl,
          fileName: file.name,
          fileSize: file.size
        });
      } else if (isImage) {
        sendMessage({
          messageType: "image",
          fileUrl: uploadRes.data.fileUrl,
          fileName: file.name
        });
      }
    } else {
      ElMessage.error(isVideo ? "上传视频失败" : "上传图片失败");
    }
  } catch (error: any) {
    console.error("上传文件失败:", error);
    ElMessage.error(
      error?.message || (isVideo ? "上传视频失败" : "上传图片失败")
    );
  } finally {
    uploadingAttachment.value = false;
    input.value = "";
  }
};
</script>

<template>
  <div class="chat-mid" @click="closeEmojiPanel">
    <div v-if="!props.sessionId" class="empty-session">
      <div class="empty-icon">
        <svg
          width="184"
          height="152"
          viewBox="0 0 184 152"
          xmlns="http://www.w3.org/2000/svg"
        >
          <title>暂无数据</title>
          <g fill="none" fill-rule="evenodd">
            <g transform="translate(24 31.67)">
              <ellipse
                fill-opacity=".8"
                fill="#F5F5F7"
                cx="67.797"
                cy="106.89"
                rx="67.797"
                ry="12.668"
              />
              <path
                d="M122.034 69.674L98.109 40.229c-1.148-1.386-2.826-2.225-4.593-2.225h-51.44c-1.766 0-3.444.839-4.592 2.225L13.56 69.674v15.383h108.475V69.674z"
                fill="#AEB8C2"
              />
              <path
                d="M101.537 86.214L80.63 61.102c-1.001-1.207-2.507-1.867-4.048-1.867H31.724c-1.54 0-3.047.66-4.048 1.867L6.769 86.214v13.792h94.768V86.214z"
                fill="url(#linearGradient-1)"
                transform="translate(13.56)"
              />
              <path
                d="M33.83 0h67.933a4 4 0 0 1 4 4v93.344a4 4 0 0 1-4 4H33.83a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4z"
                fill="#F5F5F7"
              />
              <path
                d="M42.678 9.953h50.237a2 2 0 0 1 2 2V36.91a2 2 0 0 1-2 2H42.678a2 2 0 0 1-2-2V11.953a2 2 0 0 1 2-2zM42.94 49.767h49.713a2.262 2.262 0 1 1 0 4.524H42.94a2.262 2.262 0 0 1 0-4.524zM42.94 61.53h49.713a2.262 2.262 0 1 1 0 4.525H42.94a2.262 2.262 0 0 1 0-4.525zM121.813 105.032c-.775 3.071-3.497 5.36-6.735 5.36H20.515c-3.238 0-5.96-2.29-6.734-5.36a7.309 7.309 0 0 1-.222-1.79V69.675h26.318c2.907 0 5.25 2.448 5.25 5.42v.04c0 2.971 2.37 5.37 5.277 5.37h34.785c2.907 0 5.277-2.421 5.277-5.393V75.1c0-2.972 2.343-5.426 5.25-5.426h26.318v33.569c0 .617-.077 1.216-.221 1.789z"
                fill="#DCE0E6"
              />
            </g>
            <path
              d="M149.121 33.292l-6.83 2.65a1 1 0 0 1-1.317-1.23l1.937-6.207c-2.589-2.944-4.109-6.534-4.109-10.408C138.802 8.102 148.92 0 161.402 0 173.881 0 184 8.102 184 18.097c0 9.995-10.118 18.097-22.599 18.097-4.528 0-8.744-1.066-12.28-2.902z"
              fill="#DCE0E6"
            />
            <g transform="translate(149.65 15.383)" fill="#FFF">
              <ellipse cx="20.654" cy="3.167" rx="2.849" ry="2.815" />
              <path d="M5.698 5.63H0L2.898.704zM9.259.704h4.985V5.63H9.259z" />
            </g>
          </g>
        </svg>
      </div>
      <p class="empty-text">请选择一个会话开始聊天</p>
    </div>

    <template v-else>
      <div v-if="!props.readonly" class="chat-header">
        <div class="user-info">
          <div class="avatar-wrap">
            <el-avatar :size="44" :src="currentUser.avatarUrl" class="avatar">
              <span v-if="!currentUser.avatarUrl" class="avatar-text">{{
                currentUser.name.charAt(0)
              }}</span>
            </el-avatar>
            <span v-if="currentUser.unread > 0" class="unread-badge">{{
              currentUser.unread
            }}</span>
          </div>
          <div class="user-detail">
            <div class="user-name-row">
              <span class="user-name">{{ currentUser.name }}</span>
              <el-tag
                :class="[
                  'status-tag',
                  currentUser.online ? 'online' : 'offline'
                ]"
                size="small"
                effect="plain"
              >
                <span class="status-dot" />
                {{ currentUser.online ? "在线" : "离线" }}
              </el-tag>
            </div>
          </div>
        </div>
      </div>

      <!-- 消息  -->
      <div ref="messageListRef" class="message-list">
        <template v-if="messagesWithDateSeparator.length > 0">
          <template v-for="msg in messagesWithDateSeparator" :key="msg.id">
            <div v-if="msg.type === 'date-separator'" class="date-separator">
              <span class="date-label">{{ msg.dateLabel }}</span>
            </div>

            <div
              v-else
              class="message-item"
              :class="[
                msg.type,
                msg.senderType === 3
                  ? 'system'
                  : msg.senderType === 4
                    ? 'robot'
                    : ''
              ]"
            >
              <template v-if="msg.senderType === 3">
                <div class="system-message">
                  {{ msg.content }}
                  <span class="system-time">{{
                    formatDate(msg.timestamp || "")
                  }}</span>
                </div>
              </template>

              <template v-else>
                <div v-if="msg.type === 'received'" class="message-avatar">
                  <el-avatar
                    :size="36"
                    :src="currentUser.avatarUrl"
                    class="avatar"
                  >
                    <span v-if="!currentUser.avatarUrl" class="avatar-text">{{
                      currentUser.name.charAt(0)
                    }}</span>
                  </el-avatar>
                </div>
                <div class="message-content">
                  <!-- {{ msg }}
                {{ extractImgSrc(msg.content) }} -->
                  <template v-if="msg.messageType == 3">
                    <div class="message-bubble mixed-bubble">
                      <div v-if="msg.fileUrl" class="mixed-image">
                        <el-image
                          :src="msg.fileUrl"
                          :preview-src-list="[msg.fileUrl!]"
                          fit="contain"
                          :lazy="true"
                          :hide-on-click-modal="true"
                          :initial-index="0"
                        >
                          <template #error>
                            <div class="image-error">图片加载失败</div>
                          </template>
                        </el-image>
                      </div>
                      <div v-if="msg.content" class="mixed-text">
                        {{ msg.content }}
                      </div>
                    </div>
                  </template>
                  <template
                    v-else-if="
                      msg.messageType == 2 || extractImgSrc(msg.content)
                    "
                  >
                    <div class="message-bubble image-bubble">
                      <el-image
                        :src="msg.fileUrl || extractImgSrc(msg.content)"
                        :preview-src-list="[
                          (msg.fileUrl || extractImgSrc(msg.content))!
                        ]"
                        fit="contain"
                        :lazy="true"
                        :hide-on-click-modal="true"
                        :initial-index="0"
                      >
                        <template #error>
                          <div class="image-error">图片加载失败</div>
                        </template>
                      </el-image>
                      <!-- <div v-if="msg.fileName" class="file-name">
                    {{ msg.fileName }}
                  </div> -->
                    </div>
                  </template>

                  <template
                    v-else-if="
                      (msg.messageType == 3 ||
                        msg.messageType == 8 ||
                        (msg.messageType as any) == 'video') &&
                      msg.fileUrl
                    "
                  >
                    <div class="message-bubble video-bubble">
                      <template v-if="hasVideoError(msg.id)">
                        <div class="video-error">
                          <el-icon class="error-icon">
                            <CircleClose />
                          </el-icon>
                          <span class="error-text">视频地址无法播放</span>
                        </div>
                      </template>
                      <video
                        v-else
                        :src="msg.fileUrl"
                        controls
                        preload="metadata"
                        class="chat-video"
                        @error="handleVideoError(msg.id)"
                      >
                        您的浏览器不支持视频播放
                      </video>
                    </div>
                  </template>
                  <template
                    v-else-if="
                      msg.messageType == 4 || (msg.messageType as any) == 'file'
                    "
                  >
                    <a
                      class="message-bubble link-bubble"
                      :href="msg.fileUrl"
                      target="_blank"
                      rel="noreferrer"
                    >
                      {{ msg.content || msg.fileUrl }}
                    </a>
                  </template>
                  <div v-else class="message-bubble">{{ msg.content }}</div>
                  <div class="message-time">
                    {{ formatMessageTime(msg.timestamp || "") }}
                    <span
                      v-if="
                        msg.type === 'sent' &&
                        (msg.senderName ||
                          msg.senderType === 3 ||
                          msg.senderType === 4)
                      "
                      class="sender-name"
                    >
                      {{
                        msg.senderType === 3 || msg.senderType === 4
                          ? "自动回复"
                          : msg.senderName
                      }}
                    </span>
                  </div>
                </div>
                <div v-if="msg.type === 'sent'" class="message-avatar">
                  <el-avatar
                    :size="36"
                    :src="msg.avatarUrl"
                    class="avatar sent-avatar"
                  >
                    <span v-if="!msg.avatarUrl" class="avatar-text">客</span>
                  </el-avatar>
                </div>
              </template>
            </div>
          </template>
        </template>
        <div v-else class="empty-messages" />
      </div>

      <div v-if="!props.readonly" class="quick-reply-area">
        <div class="quick-reply-list">
          <div
            v-for="(reply, index) in quickReplies"
            :key="index"
            class="quick-reply-item"
            @click="handleQuickReply(reply)"
          >
            {{ reply }}
          </div>
        </div>
      </div>

      <div v-if="!props.readonly" class="input-area">
        <div class="toolbar">
          <el-tooltip content="快捷话术" placement="top">
            <div class="tool-btn" @click="openQuickReplyDialog">
              <el-icon :size="18">
                <Document />
              </el-icon>
            </div>
          </el-tooltip>
          <el-tooltip content="表情" placement="top">
            <div class="tool-btn emoji-btn" @click.stop="toggleEmojiPanel">
              <svg
                class="emoji-icon"
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="currentColor"
              >
                <path
                  d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-4-8c.79 0 1.5-.71 1.5-1.5S8.79 9 8 9s-1.5.71-1.5 1.5S7.21 12 8 12zm8 0c.79 0 1.5-.71 1.5-1.5S16.79 9 16 9s-1.5.71-1.5 1.5.71 1.5 1.5 1.5zm-4 5.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"
                />
              </svg>
              <!-- 表情选择面板 -->
              <Transition name="emoji-fade">
                <div v-if="showEmojiPanel" class="emoji-panel" @click.stop>
                  <div class="emoji-panel-header">选择表情</div>
                  <div class="emoji-grid">
                    <span
                      v-for="(emoji, index) in emojiList"
                      :key="index"
                      class="emoji-item"
                      @click="selectEmoji(emoji)"
                    >
                      {{ emoji }}
                    </span>
                  </div>
                </div>
              </Transition>
            </div>
          </el-tooltip>
          <el-tooltip content="图片" placement="top">
            <div class="tool-btn" @click="uploadImage">
              <el-icon :size="18">
                <PictureFilled />
              </el-icon>
            </div>
          </el-tooltip>
          <el-tooltip content="附件" placement="top">
            <div
              class="tool-btn"
              :class="{ 'is-loading': uploadingAttachment }"
              @click="uploadAttachment"
            >
              <el-icon v-if="!uploadingAttachment" :size="18">
                <Paperclip />
              </el-icon>
              <el-icon v-else :size="18" class="is-loading">
                <Promotion />
              </el-icon>
            </div>
          </el-tooltip>
          <!-- 隐藏的文件选择输入框 -->
          <input
            ref="fileInputRef"
            type="file"
            accept="image/*,video/*"
            style="display: none"
            @change="handleFileSelect"
          />
        </div>
        <div class="input-wrapper">
          <el-input
            v-model="inputContent"
            type="textarea"
            :rows="3"
            placeholder="请输入消息内容..."
            resize="none"
            @keydown="handleKeydown"
            @paste="handlePaste"
          />
        </div>
        <div class="send-bar">
          <el-button
            type="primary"
            class="send-btn"
            :loading="sending"
            :disabled="!props.clientId"
            @click="sendMessage(null)"
          >
            <el-icon v-if="!sending" class="send-icon">
              <Promotion />
            </el-icon>
            <span>{{ sending ? "发送中..." : "发送" }}</span>
          </el-button>
        </div>
      </div>

      <!-- 素材库弹窗 -->
      <el-dialog
        v-model="materialsDialogVisible"
        title="选择素材"
        width="900px"
        top="5vh"
        destroy-on-close
        class="materials-dialog"
        @close="closeMaterialsDialog"
      >
        <MaterialsDialog
          :show-upload-btn="false"
          selectable
          @select="handleMaterialSelect"
        />
      </el-dialog>

      <!-- 快捷话术弹窗 -->
      <el-dialog
        v-model="quickReplyDialogVisible"
        title="快捷话术"
        width="700px"
        top="10vh"
        destroy-on-close
        class="quick-reply-dialog"
        @close="closeQuickReplyDialog"
      >
        <div class="quick-reply-panel">
          <!-- 库类型选择 -->
          <div class="lib-type-row">
            <div
              v-for="item in level1Options"
              :key="item.id"
              :class="[
                'lib-type-item',
                { active: selectedLevel1Id === item.id }
              ]"
              @click="handleLevel1Change(item.id)"
            >
              {{ item.name }}
            </div>
          </div>

          <!-- 搜索框 -->
          <div class="search-row">
            <el-input
              v-model="quickReplyKeyword"
              placeholder="搜索话术..."
              clearable
              :prefix-icon="Search"
              @keyup.enter="handleQuickReplySearch"
              @clear="handleQuickReplySearch"
            />
          </div>

          <!-- 话术列表 -->
          <div v-loading="quickReplyLoading" class="reply-list">
            <div
              v-if="quickReplyList.length === 0 && !quickReplyLoading"
              class="empty-tip"
            >
              暂无话术
            </div>
            <div
              v-for="reply in quickReplyList"
              :key="reply.id"
              class="reply-item"
              @click="selectQuickReply(reply)"
            >
              <div class="reply-header">
                <span class="reply-title">{{ reply.replyName }}</span>
                <el-tag size="small" type="primary" effect="plain">
                  {{ getReplyTag(reply.categoryId) }}
                </el-tag>
              </div>
              <div class="reply-content">{{ reply.replyContent }}</div>
            </div>
          </div>
        </div>
      </el-dialog>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.chat-mid {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #f5f7fa;
}

// 未选择
.empty-session {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #fff;

  .empty-icon {
    height: 100px;
    margin-bottom: 16px;

    svg {
      max-width: 100%;
      height: 100%;
      margin: auto;
    }
  }

  .empty-text {
    margin: 0;
    font-size: 14px;
    color: #909399;
  }
}

.chat-header {
  flex-shrink: 0;
  padding: 12px 16px;
  background: #fff;
  border-bottom: 1px solid #ebeef5;
}

.user-info {
  display: flex;
  align-items: center;
}

.avatar-wrap {
  position: relative;
  margin-right: 12px;
}

.avatar {
  color: #909399;
  background: #e8e8e8;
}

.avatar-text {
  font-size: 18px;
  font-weight: 500;
}

.unread-badge {
  position: absolute;
  top: -4px;
  left: -4px;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 6px;
  font-size: 12px;
  font-weight: 500;
  color: #fff;
  background: #f56c6c;
  border-radius: 10px;
}

.user-detail {
  flex: 1;
}

.user-name-row {
  display: flex;
  gap: 8px;
  align-items: center;
}

.user-name {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
}

.status-tag {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 4px;

  &.online {
    color: #67c23a;
    background: #f0f9eb;
    border-color: #b3e19d;

    .status-dot {
      background: #67c23a;
    }
  }

  &.offline {
    color: #909399;
    background: #f4f4f5;
    border-color: #dcdfe6;

    .status-dot {
      background: #909399;
    }
  }
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.message-list {
  flex: 1;
  min-height: 0; //  允许flex子元素收缩
  padding: 16px;
  overflow: hidden auto;
  background: #f5f7fa;
}

.empty-messages {
  height: 100%;
}

.date-separator {
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 16px 0;

  .date-label {
    padding: 4px 12px;
    font-size: 12px;
    color: #909399;
    background: #f5f7fa;
    border-radius: 12px;
  }
}

.message-item {
  display: flex;
  align-items: flex-start;
  margin-bottom: 16px;

  &.received {
    justify-content: flex-start;

    .message-bubble {
      color: #303133;
      background: #fff;
      border-radius: 0 12px 12px;
    }

    .message-time {
      text-align: left;
    }
  }

  &.sent {
    justify-content: flex-end;

    .message-bubble {
      color: #fff;
      background: #409eff;
      border-radius: 12px 0 12px 12px;
    }

    .message-time {
      text-align: right;
    }

    .message-content {
      align-items: flex-end;
    }
  }
}

.message-avatar {
  flex-shrink: 0;

  .avatar {
    color: #909399;
    background: #e8e8e8;
  }

  .sent-avatar {
    color: #fff;
    background: #409eff;
  }

  .avatar-text {
    font-size: 14px;
  }
}

.message-content {
  display: flex;
  flex-direction: column;
  max-width: 60%;
  margin: 0 10px;
}

.file-bubble,
.link-bubble {
  display: inline-flex;
  flex-direction: column;
  gap: 4px;
  color: #409eff;
  text-decoration: none;
}

.file-title {
  display: flex;
  gap: 6px;
  align-items: center;
  color: #303133;
}

.file-meta {
  font-size: 12px;
  color: #909399;
}

.message-bubble {
  padding: 10px 14px;
  font-size: 14px;
  line-height: 1.5;
  word-break: break-word;
  box-shadow: 0 1px 2px rgb(0 0 0 / 5%);

  &.image-bubble {
    padding: 6px;
    cursor: pointer;
    background: transparent !important;
    box-shadow: none;

    :deep(img) {
      display: block;
      max-width: 200px;
      max-height: 200px;
      border-radius: 8px;

      &:hover {
        opacity: 0.9;
      }
    }

    .image-error {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 200px;
      height: 150px;
      font-size: 12px;
      color: #909399;
      background: #f5f7fa;
      border-radius: 8px;
    }
  }

  &.video-bubble {
    padding: 6px;
    background: transparent !important;
    box-shadow: none;

    .chat-video {
      display: block;
      max-width: 300px;
      max-height: 200px;
      border-radius: 8px;
      outline: none;
    }

    .video-error {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 300px;
      min-height: 150px;
      padding: 20px;
      color: #909399;
      background: #ccc;
      border-radius: 8px;

      .error-icon {
        font-size: 32px;
        color: #f56c6c;
      }

      .error-text {
        font-size: 14px;
        color: #606266;
      }
    }
  }

  &.mixed-bubble {
    display: flex;
    flex-direction: column;
    gap: 8px;

    .mixed-image :deep(img) {
      display: block;
      max-width: 200px;
      max-height: 200px;
      border-radius: 8px;
    }

    .mixed-text {
      word-break: break-word;
    }
  }
}

.system-message {
  width: 100%;
  padding: 8px 16px;
  font-size: 13px;
  line-height: 1.5;
  color: #909399;
  text-align: center;
  background: #f5f7fa;
  border-radius: 4px;

  .system-time {
    margin-left: 8px;
    color: #c0c4cc;
  }
}

.message-item.system .message-bubble {
  color: #606266;
  background: #f5f7fa;
  border: 1px dashed #dcdfe6;
}

.message-time {
  margin-top: 4px;
  font-size: 12px;
  color: #909399;

  .sender-name {
    margin-right: 6px;
    color: #2b6ae7;
    font-weight: 500;
  }
}

.quick-reply-area {
  flex-shrink: 0;
  max-height: 98px;
  padding: 12px 16px;
  overflow: hidden;
  background: #fff;
  border-top: 1px solid #ebeef5;
}

.quick-reply-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.quick-reply-item {
  max-width: calc(50% - 5px); //
  padding: 6px 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 13px;
  color: #606266;
  white-space: nowrap;
  cursor: pointer;
  background: #fff;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  transition: all 0.2s;

  &:hover {
    color: #409eff;
    background: #ecf5ff;
    border-color: #409eff;
  }
}

// 输入区域
.input-area {
  flex-shrink: 0; // 不压缩
  background: #fff;
  border-top: 1px solid #ebeef5;
}

.toolbar {
  display: flex;
  gap: 4px;
  align-items: center;
  padding: 8px 16px;
}

.tool-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  color: #606266;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;

  &:hover {
    color: #409eff;
    background: #ecf5ff;
  }
}

.emoji-icon {
  display: block;
}

.emoji-btn {
  position: relative;
}

.emoji-panel {
  position: absolute;
  bottom: 40px;
  left: 0;
  z-index: 1000;
  width: 320px;
  overflow: hidden;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgb(0 0 0 / 15%);
}

.emoji-panel-header {
  padding: 10px 14px;
  font-size: 13px;
  color: #909399;
  background: #fafafa;
  border-bottom: 1px solid #ebeef5;
}

.emoji-grid {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  gap: 2px;
  max-height: 200px;
  padding: 10px;
  overflow-y: auto;
}

.emoji-item {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  font-size: 18px;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;

  &:hover {
    background: #ecf5ff;
    transform: scale(1.2);
  }
}

// 表情面板动画
.emoji-fade-enter-active,
.emoji-fade-leave-active {
  transition: all 0.2s ease;
}

.emoji-fade-enter-from,
.emoji-fade-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

.input-wrapper {
  padding: 0 16px;

  :deep(.el-textarea__inner) {
    padding: 0;
    font-size: 14px;
    line-height: 1.6;
    border: none;
    box-shadow: none;

    &:focus {
      box-shadow: none;
    }
  }
}

.send-bar {
  display: flex;
  justify-content: flex-end;
  padding: 10px 16px;
}

.send-btn {
  padding: 8px 20px;
  font-size: 14px;
  border-radius: 6px;

  .send-icon {
    margin-right: 4px;
  }
}

// 素材库弹窗样式
:deep(.materials-dialog) {
  display: flex;
  flex-direction: column;
  max-height: 80vh;
  margin: 10vh auto !important;

  :deep(.el-dialog__header) {
    flex-shrink: 0;
  }

  .el-dialog__body {
    flex: 1;
    min-height: 0;
    padding: 0;
    overflow: auto;
    max-height: 80vh;
  }

  :deep(.materials-container) {
    display: flex;
    flex-direction: column;
    height: 100%;
    max-height: calc(80vh - 120px);
    padding: 16px;
    overflow: hidden;
  }

  :deep(.materials-content) {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
}

// 快捷话术弹窗样式
.quick-reply-dialog {
  :deep(.el-dialog__body) {
    padding: 0;
  }
}

.quick-reply-panel {
  padding: 20px;

  .lib-type-row {
    display: flex;
    gap: 12px;
    align-items: center;
    padding-bottom: 12px;
    margin-bottom: 16px;
    border-bottom: 1px solid var(--el-border-color-light);

    .lib-type-item {
      padding: 6px 16px;
      font-size: 14px;
      color: var(--el-text-color-regular);
      cursor: pointer;
      background: var(--el-fill-color-light);
      border-radius: 4px;
      transition: all 0.3s;

      &:hover {
        color: var(--el-color-primary);
        background: var(--el-color-primary-light-9);
      }

      &.active {
        color: #fff;
        background: var(--el-color-primary);
      }
    }
  }

  .search-row {
    margin-bottom: 16px;

    :deep(.el-input__wrapper) {
      border-radius: 20px;
    }
  }

  .reply-list {
    max-height: 400px;
    overflow-y: auto;

    .empty-tip {
      padding: 40px 0;
      color: #909399;
      text-align: center;
    }

    .reply-item {
      padding: 16px;
      cursor: pointer;
      border-bottom: 1px solid #f0f2f5;
      transition: background-color 0.2s;

      &:hover {
        background-color: #f5f7fa;
      }

      &:last-child {
        border-bottom: none;
      }

      .reply-header {
        display: flex;
        gap: 10px;
        align-items: center;
        margin-bottom: 8px;

        .reply-title {
          font-size: 15px;
          font-weight: 500;
          color: #303133;
        }
      }

      .reply-content {
        display: -webkit-box;
        overflow: hidden;
        text-overflow: ellipsis;
        -webkit-line-clamp: 2;
        line-clamp: 2;
        font-size: 14px;
        line-height: 1.5;
        color: #606266;
        -webkit-box-orient: vertical;
      }
    }
  }
}
</style>
