import { getPrevConnect } from "@/api/im";
import { startHeartbeat, stopHeartbeat } from "@/utils/heartbeat";

const MAX_RECONNECT_ATTEMPTS = 3;

class WebSocketManager {
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private isConnecting = false;
  private reconnectCount = 0;
  private messageHandlers: Set<(data: any) => void> = new Set();
  private statusHandlers: Set<(connected: boolean) => void> = new Set();
  private clientId = 0;
  private isDestroyed = false;
  private beforeUnloadBound = false;

  // 连接状态
  get connected() {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  getClientId() {
    return this.clientId;
  }

  onMessage(handler: (data: any) => void) {
    this.messageHandlers.add(handler);
    return () => {
      this.messageHandlers.delete(handler);
    };
  }

  onStatusChange(handler: (connected: boolean) => void) {
    this.statusHandlers.add(handler);
    return () => {
      this.statusHandlers.delete(handler);
    };
  }

  enableReconnect() {
    this.isDestroyed = false;
  }

  private notifyMessage(data: any) {
    this.messageHandlers.forEach(handler => {
      try {
        handler(data);
      } catch (error) {
        console.error("消息处理错误:", error);
      }
    });
  }

  private notifyStatus(connected: boolean) {
    this.statusHandlers.forEach(handler => {
      try {
        handler(connected);
      } catch (error) {
        console.error("状态处理错误:", error);
      }
    });
  }

  private attemptReconnect() {
    if (this.isDestroyed || this.connected) return;

    if (this.reconnectCount >= MAX_RECONNECT_ATTEMPTS) {
      console.log("WebSocket 重连失败：已达到最大重试次数");
      return;
    }

    if (!this.reconnectTimer) {
      this.reconnectTimer = window.setTimeout(() => {
        this.reconnectTimer = null;
        if (!this.isDestroyed && !this.connected) {
          this.reconnectCount++;
          console.log(`正在尝试第 ${this.reconnectCount} 次重连...`);
          this.connect();
        }
      }, 5000);
    }
  }

  // 连接 WebSocket
  async connect() {
    this.enableReconnect();
    if (this.isDestroyed) return;
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }
    if (this.isConnecting) return;

    this.isConnecting = true;
    try {
      const res = await getPrevConnect();
      if (res.success && res.data) {
        const { webSocketUrl, clientId } = res.data;
        this.clientId = clientId;

        const socket = new WebSocket(webSocketUrl);
        this.ws = socket;

        if (!this.beforeUnloadBound) {
          window.addEventListener("beforeunload", () => {
            this.disconnect(1001, "beforeunload", true);
          });
          this.beforeUnloadBound = true;
        }

        socket.onopen = () => {
          if (socket !== this.ws) return;
          this.isConnecting = false;
          this.reconnectCount = 0; // 重置重连计数
          startHeartbeat(); // 启动心跳定时器
          this.notifyStatus(true);
          console.log("WebSocket 连接成功", { url: webSocketUrl });
        };

        socket.onmessage = event => {
          if (socket !== this.ws) return;
          try {
            const payload = JSON.parse(event.data);
            this.notifyMessage(payload);
          } catch (error) {
            console.error("解析消息失败:", error);
          }
        };

        socket.onerror = error => {
          if (socket !== this.ws) return;
          console.error("WebSocket 错误:", error);
          this.isConnecting = false;
          stopHeartbeat(); // 停止心跳定时器
          this.notifyStatus(false);
        };

        socket.onclose = event => {
          if (socket !== this.ws) return;
          this.ws = null;
          this.isConnecting = false;
          stopHeartbeat(); // 停止心跳定时器
          this.notifyStatus(false);
          console.warn("WebSocket 连接已关闭", {
            code: event?.code,
            reason: event?.reason,
            clean: event?.wasClean
          });

          if (!this.isDestroyed) {
            this.attemptReconnect();
          }
        };
      }
    } catch (error) {
      console.error("获取 WebSocket 连接地址失败:", error);
      this.isConnecting = false;
      this.notifyStatus(false);
      if (!this.isDestroyed) {
        this.attemptReconnect();
      }
    }
  }

  disconnect(code = 1000, reason = "manual", disableReconnect = true) {
    if (disableReconnect) this.isDestroyed = true;

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    stopHeartbeat(); // 停止心跳定时器

    if (this.ws) {
      // 移除事件监听器，避免触发自动重连
      this.ws.onclose = () => {};
      this.ws.onerror = () => {};
      this.ws.onmessage = () => {};
      try {
        this.ws.close(code, reason);
      } catch {
        // ignore
      }
      this.ws = null;
    }

    this.messageHandlers.clear();
    this.statusHandlers.clear();
    this.isConnecting = false;
    this.notifyStatus(false);
  }
}

export const wsManager = new WebSocketManager();
