import { sendHeartbeat } from "@/api/im";

const HEARTBEAT_INTERVAL = 15000;

let heartbeatTimer: number | null = null;

const tickHeartbeat = async () => {
  try {
    await sendHeartbeat({
      type: "heartbeat",
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error("HTTP 心跳发送失败", err);
  }
};

export const startHeartbeat = () => {
  if (heartbeatTimer) return;
  tickHeartbeat();
  heartbeatTimer = window.setInterval(tickHeartbeat, HEARTBEAT_INTERVAL);
};

export const stopHeartbeat = () => {
  if (!heartbeatTimer) return;
  clearInterval(heartbeatTimer);
  heartbeatTimer = null;
};
