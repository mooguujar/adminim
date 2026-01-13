<script setup lang="ts">
// vue 3 + vite use MQTT.js refer to https://github.com/mqttjs/MQTT.js/issues/1269
import * as mqtt from "mqtt/dist/mqtt.min";
import { reactive, ref, onUnmounted, watch } from "vue";

const protocol = location.protocol === "https:" ? "wss" : "ws";
const port = protocol === "wss" ? 8084 : 8083;

// https://github.com/mqttjs/MQTT.js#qos
const qosList = [0, 1, 2];

const connection = reactive({
  protocol,
  host: "broker.emqx.io",
  port,
  clientId: "emqx_vue3_" + Math.random().toString(16).substring(2, 8),
  username: "emqx_test",
  password: "emqx_test",
  clean: true,
  connectTimeout: 30 * 1000, // ms
  reconnectPeriod: 4000 // ms
  // for more options and details, please refer to https://github.com/mqttjs/MQTT.js#mqttclientstreambuilder-options
});

// 订阅 topic/mqttx 主题
const subscription = ref({
  topic: "topic/mqttx",
  qos: 0 as any
});

// 发布 topic/browser 主题
const publish = ref({
  topic: "topic/browser",
  qos: 0 as any,
  payload: '{ "msg": "Hello, I am browser." }'
});

let client = ref<mqtt.MqttClient | null>(null);

const receivedMessages = ref<string[]>([]);
const subscribedSuccess = ref(false);
const btnLoadingType = ref("");

const MAX_MESSAGES = 1000;

const initData = () => {
  client.value = null;
  btnLoadingType.value = "";
  subscribedSuccess.value = false;
  receivedMessages.value = [];
};

const createConnection = () => {
  // try {
  //   btnLoadingType.value = "connect";
  //   const { protocol, host, port, ...options } = connection;
  //   const connectUrl = `${protocol}://${host}:${port}/mqtt`;
  //   // 连接MQTT 服务器
  //   client.value = mqtt.connect(connectUrl, options);
  //   if (client.value) {
  //     client.value.on("connect", () => {
  //       btnLoadingType.value = "";
  //       console.log("connection successful");
  //     });
  //     client.value.on("reconnect", () => {
  //       console.log("reconnecting...");
  //     });
  //     client.value.on("error", error => {
  //       console.log("connection error:", error);
  //       // 出现错误时，可以考虑关闭连接并清理资源
  //       destroyConnection();
  //     });
  //     client.value.on("message", (topic: string, message) => {
  //       const messageStr = message.toString();
  //       console.log(`received message: ${messageStr} from topic: ${topic}`);
  //       receivedMessages.value.push(messageStr);
  //       // 防止消息数组无限增长
  //       if (receivedMessages.value.length > MAX_MESSAGES) {
  //         receivedMessages.value.shift();
  //       }
  //     });
  //   }
  // } catch (error) {
  //   btnLoadingType.value = "";
  //   console.log("mqtt.connect error:", error);
  // }
};

// subscribe topic
const doSubscribe = () => {
  if (!client.value || !client.value.connected) return;
  btnLoadingType.value = "subscribe";
  const { topic, qos } = subscription.value;
  client.value.subscribe(topic, { qos }, (error, granted) => {
    btnLoadingType.value = "";
    if (error) {
      console.log("subscribe error:", error);
      return;
    }
    subscribedSuccess.value = true;
    console.log("subscribe successfully:", granted);
  });
};

// unsubscribe topic
const doUnSubscribe = () => {
  if (!client.value) return;
  btnLoadingType.value = "unsubscribe";
  const { topic } = subscription.value;
  client.value.unsubscribe(topic, error => {
    btnLoadingType.value = "";
    subscribedSuccess.value = false;
    if (error) {
      console.log("unsubscribe error:", error);
      return;
    }
    console.log(`unsubscribed topic: ${topic}`);
  });
};

// publish message
const doPublish = () => {
  if (!client.value || !client.value.connected) return;
  btnLoadingType.value = "publish";
  const { topic, qos, payload } = publish.value;
  client.value.publish(topic, payload, { qos }, error => {
    btnLoadingType.value = "";
    if (error) {
      console.log("publish error:", error);
      return;
    }
    console.log(`published message: ${payload}`);
  });
};

// disconnect
const destroyConnection = () => {
  if (client.value) {
    btnLoadingType.value = "disconnect";
    try {
      // 强制关闭连接，并移除所有监听器
      client.value.end(true, () => {
        initData();
        console.log("disconnected successfully");
        btnLoadingType.value = "";
      });
    } catch (error) {
      btnLoadingType.value = "";
      console.log("disconnect error:", error);
    }
  }
};

const handleProtocolChange = (value: string) => {
  connection.port = value === "wss" ? 8084 : 8083;
};

// 监听客户端连接状态
const isConnected = ref(false);
watch(
  () => client.value?.connected,
  newValue => {
    isConnected.value = newValue ?? false;
  },
  { immediate: true }
);

onUnmounted(() => {
  destroyConnection();
});
</script>

<template>
  <el-card shadow="never" :body-style="{ padding: '20px' }">
    <template #header>
      <div>
        基于
        <el-link
          type="primary"
          underline="never"
          href="https://github.com/mqttjs/MQTT.js"
          target="_blank"
        >
          MQTT.js
        </el-link>
        和 免费的公共MQTT代理
        <el-link
          type="primary"
          underline="never"
          href="broker.emqx.io"
          target="_blank"
        >
          EMQX
        </el-link>
        实现的一套 MQTT 客户端
      </div>
      <el-link
        class="mt-2"
        href="https://github.com/pure-admin/vue-pure-admin/blob/main/src/views/able/mqtt-client.vue"
        target="_blank"
      >
        代码位置 src/views/able/mqtt-client.vue
      </el-link>
    </template>

    <el-card shadow="never">
      <h1>设置</h1>
      <el-form label-position="top" :model="connection">
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item prop="protocol" label="协议">
              <el-select
                v-model="connection.protocol"
                @change="handleProtocolChange"
              >
                <el-option label="ws://" value="ws" />
                <el-option label="wss://" value="wss" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item prop="host" label="主机">
              <el-input v-model="connection.host" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item prop="port" label="端口">
              <el-input
                v-model.number="connection.port"
                type="number"
                placeholder="8083/8084"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item prop="clientId" label="客户端ID">
              <el-input v-model="connection.clientId" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item prop="username" label="用户名">
              <el-input v-model="connection.username" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item prop="password" label="密码">
              <el-input v-model="connection.password" />
            </el-form-item>
          </el-col>

          <el-col :span="24">
            <el-button
              type="primary"
              :disabled="isConnected"
              :loading="btnLoadingType === 'connect'"
              @click="createConnection"
            >
              {{ isConnected ? "已连接" : "连接" }}
            </el-button>

            <el-button
              v-if="isConnected"
              type="danger"
              :loading="btnLoadingType === 'disconnect'"
              @click="destroyConnection"
            >
              断开连接
            </el-button>
          </el-col>
        </el-row>
      </el-form>
    </el-card>
    <el-card shadow="never" class="mt-4">
      <h1>订阅</h1>
      <el-form label-position="top" :model="subscription">
        <el-row :gutter="20" :align="'middle'">
          <el-col :span="8">
            <el-form-item prop="topic" label="主题">
              <el-input
                v-model="subscription.topic"
                :disabled="subscribedSuccess"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item prop="qos" label="通信质量">
              <el-select
                v-model="subscription.qos"
                :disabled="subscribedSuccess"
              >
                <el-option
                  v-for="qos in qosList"
                  :key="qos"
                  :label="qos"
                  :value="qos"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col>
            <el-button
              type="primary"
              class="sub-btn"
              :loading="btnLoadingType === 'subscribe'"
              :disabled="!isConnected || subscribedSuccess"
              @click="doSubscribe"
            >
              {{ subscribedSuccess ? "已订阅" : "订阅" }}
            </el-button>
            <el-button
              v-if="subscribedSuccess"
              type="primary"
              class="sub-btn"
              :loading="btnLoadingType === 'unsubscribe'"
              :disabled="!isConnected"
              @click="doUnSubscribe"
            >
              取消订阅
            </el-button>
          </el-col>
        </el-row>
      </el-form>
    </el-card>
    <el-card shadow="never" class="mt-4">
      <h1>发布</h1>
      <el-form label-position="top" :model="publish">
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item prop="topic">
              <template #label>
                <span>主题</span>
                <el-text type="info" size="small">
                  可将订阅主题设置为topic/browser，测试MQTT的自发自收。
                </el-text>
              </template>
              <el-input v-model="publish.topic" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item prop="payload" label="有效载荷">
              <el-input v-model="publish.payload" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item prop="qos" label="通信质量">
              <el-select v-model="publish.qos">
                <el-option
                  v-for="qos in qosList"
                  :key="qos"
                  :label="qos"
                  :value="qos"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <el-col :span="24">
        <el-button
          type="primary"
          :loading="btnLoadingType === 'publish'"
          :disabled="!isConnected"
          @click="doPublish"
        >
          发布
        </el-button>
      </el-col>
    </el-card>
    <el-card shadow="never" class="mt-4">
      <h1>接收</h1>
      <el-col :span="24">
        <el-input
          :model-value="receivedMessages.join('\n')"
          type="textarea"
          :rows="3"
          readonly
        />
      </el-col>
    </el-card>
  </el-card>
</template>
