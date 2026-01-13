<template>
  <div class="chat-container">
    <div class="chat-warp">
      <div class="cha-left">
        <ChatLeft
          ref="chatLeftRef"
          :preset-session="presetSession"
          @select="handleSelectSession"
        />
      </div>
      <div class="cha-mid">
        <ChatMid
          :client-id="currentSession.clientId"
        :session-id="currentSession.sessionId"
        :user-name="currentSession.userName"
        :user-online="currentSession.userOnline"
        @updateClientId="handleUpdateClientId"
        @incoming-message="handleIncomingMessage"
        @unread-cleared="handleUnreadCleared"
        @updateUserStatus="handleUpdateUserStatus"
      />
      </div>
      <div class="cha-right">
        <ChatRight
          :session-id="currentSession.sessionId"
          :user-online="currentSession.userOnline"
          @endChat="handleSelectSession"
          @updateUserName="handleUpdateUserName"
          @updateUserStatus="handleUpdateUserStatus"
        />
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref } from "vue";
import { computed, reactive, watch } from "vue";
import { useRoute } from "vue-router";
import ChatMid from "./components/chat-mid.vue";
import ChatLeft from "./components/chat-left.vue";
import ChatRight from "./components/chat-right.vue";

const route = useRoute();

const chatLeftRef = ref<InstanceType<typeof ChatLeft> | null>(null);

const currentSession = reactive({
  clientId: 0,
  sessionId: 0,
  userName: "",
  userOnline: false,
  avatarUrl: ''
});

const presetSession = computed(() => {
  const sessionId = Number(route.query.sessionId ?? 0);
  const customerId = Number(route.query.customerId ?? 0);
  const userName = (route.query.userName as string) || "";
  return {
    sessionId: Number.isFinite(sessionId) ? sessionId : 0,
    customerId: Number.isFinite(customerId) ? customerId : 0,
    userName
  };
});

const applyRouteSession = () => {
  if (!presetSession.value.sessionId && !presetSession.value.customerId) return;
  currentSession.sessionId = presetSession.value.sessionId || 0;
  currentSession.clientId =
    presetSession.value.customerId || presetSession.value.sessionId || 0;
  currentSession.userName = presetSession.value.userName || "客户";
};

watch(
  () => [route.query.sessionId, route.query.customerId, route.query.userName],
  () => applyRouteSession(),
  { immediate: true }
);

const handleSelectSession = (session: {
  clientId: number;
  sessionId: number;
  userName: string;
  avatarUrl?: string;
}) => {
  currentSession.clientId = session.clientId;
  currentSession.sessionId = session.sessionId;
  currentSession.userName = session.userName;
  currentSession.avatarUrl = session.avatarUrl || "";
};

const handleIncomingMessage = (payload: {
  sessionId: number;
  senderType?: number;
  content?: string;
  time?: string;
  isCurrent?: boolean;
}) => {
  chatLeftRef.value?.applyIncomingMessage({
    ...payload,
    isCurrent:
      payload.isCurrent ?? payload.sessionId === currentSession.sessionId
  });
};

const handleUnreadCleared = (sessionId: number) => {
  chatLeftRef.value?.applyUnreadCleared(sessionId);
};

const handleUpdateUserName = (userName: string) => {
  console.log(100333 , userName);
  currentSession.userName = userName;
};

const handleUpdateUserStatus = (isOnline: boolean) => {
  currentSession.userOnline = isOnline;
};

const handleUpdateClientId = (clientId: number) => {
  if (clientId) currentSession.clientId = clientId;
};
</script>
<style lang="scss" scoped>
.chat-container {
  height: calc(100vh - 81px);
  padding: 24px;
  margin: 0 !important;
}

.chat-warp {
  display: flex;
  height: 100%;
  padding: 20px;
  background-color: #fff;
}

.cha-left {
  width: 320px;
  border-right: 1px solid #e5e5e5;
}

.cha-mid {
  flex: 1;
  border-right: 1px solid #e5e5e5;
}

.cha-right {
  width: 380px;
}
</style>
