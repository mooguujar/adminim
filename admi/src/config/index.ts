import type { App } from "vue";

let config: object = {};
const { VITE_PUBLIC_PATH } = import.meta.env;

const setConfig = (cfg?: unknown) => {
  config = Object.assign(config, cfg);
};

const getConfig = (key?: string): PlatformConfigs => {
  if (typeof key === "string") {
    const arr = key.split(".");
    if (arr && arr.length) {
      let data = config;
      arr.forEach(v => {
        if (data && typeof data[v] !== "undefined") {
          data = data[v];
        } else {
          data = null;
        }
      });
      return data;
    }
  }
  return config;
};

/** 获取项目动态全局配置 */
export const getPlatformConfig = async (app: App): Promise<undefined> => {
  app.config.globalProperties.$config = getConfig();

  // 使用 fetch 直接请求静态文件，避免被 HTTP 拦截器拦截
  // 确保 URL 格式正确：如果 VITE_PUBLIC_PATH 以 / 结尾，直接拼接；否则添加 /
  const basePath = VITE_PUBLIC_PATH || "/";
  const configUrl = basePath.endsWith("/")
    ? `${basePath}platform-config.json`
    : `${basePath}/platform-config.json`;
  // 加时间戳避免 CDN 或代理返回空白缓存
  const urlWithTs = `${configUrl}?t=${Date.now()}`;

  try {
    const response = await fetch(urlWithTs, {
      method: "GET",
      headers: {
        "Cache-Control": "no-cache"
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const text = await response.text();
    if (!text || !text.trim()) {
      console.error("加载 platform-config.json 返回空响应");
      return app.config.globalProperties.$config;
    }
    const config = JSON.parse(text);
    let $config = app.config.globalProperties.$config;
    // 自动注入系统配置
    if (app && $config && typeof config === "object") {
      $config = Object.assign($config, config);
      app.config.globalProperties.$config = $config;
      // 设置全局配置
      setConfig($config);
    }
    return $config;
  } catch (error) {
    console.error("加载 platform-config.json 失败:", error);
    // 如果加载失败，使用默认配置，不抛出错误，避免阻塞应用启动
    return app.config.globalProperties.$config;
  }
};

/** 本地响应式存储的命名空间 */
const responsiveStorageNameSpace = () => getConfig().ResponsiveStorageNameSpace;

export { getConfig, setConfig, responsiveStorageNameSpace };
