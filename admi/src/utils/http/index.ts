import Axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type CustomParamsSerializer
} from "axios";
import { router } from "@/router";
import type {
  PureHttpError,
  RequestMethods,
  PureHttpResponse,
  PureHttpRequestConfig
} from "./types.d";
import { stringify } from "qs";
import { getToken, formatToken } from "@/utils/auth";
import { useUserStoreHook } from "@/store/modules/user";
import { message } from "@/utils/message";

const { VITE_API_BASE_URL } = import.meta.env;

// 相关配置请参考：www.axios-js.com/zh-cn/docs/#axios-request-config-1
const defaultConfig: AxiosRequestConfig = {
  // 请求超时时间
  baseURL: VITE_API_BASE_URL || "https://gateway.im30v.com",
  timeout: 10000,
  headers: {
    Accept: "application/json, text/plain, */*",
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest"
  },
  // 数组格式参数序列化（https://github.com/axios/axios/issues/5142）
  paramsSerializer: {
    serialize: stringify as unknown as CustomParamsSerializer
  }
};

class PureHttp {
  constructor() {
    this.httpInterceptorsRequest();
    this.httpInterceptorsResponse();
  }

  /** `token`过期后，暂存待执行的请求 */
  private static requests: Array<(token: string | null) => void> = [];

  /** 防止重复刷新`token` */
  private static isRefreshing = false;

  /** 初始化配置对象 */
  private static initConfig: PureHttpRequestConfig = {};

  /** 保存当前`Axios`实例对象 */
  private static axiosInstance: AxiosInstance = Axios.create(defaultConfig);

  /** 请求拦截 */
  private httpInterceptorsRequest(): void {
    PureHttp.axiosInstance.interceptors.request.use(
      async (config: PureHttpRequestConfig): Promise<any> => {
        // 优先判断post/get等方法是否传入回调，否则执行初始化设置等回调
        if (typeof config.beforeRequestCallback === "function") {
          config.beforeRequestCallback(config);
          return config;
        }
        if (PureHttp.initConfig.beforeRequestCallback) {
          PureHttp.initConfig.beforeRequestCallback(config);
          return config;
        }
        /** 请求白名单，放置一些不需要`token`的接口（通过设置请求白名单，防止`token`过期后再请求造成的死循环问题） */
        const whiteList = [
          "/api/auth/refresh",
          "/api/auth/login",
          "/api/auth/captcha"
        ];
        return whiteList.some(url => config.url.endsWith(url))
          ? config
          : new Promise(resolve => {
              const data = getToken();
              if (data?.accessToken) {
                config.headers["Authorization"] = formatToken(
                  data.accessToken
                );
              }
              resolve(config);
            });
      },
      error => {
        return Promise.reject(error);
      }
    );
  }

  /** 响应拦截 */
  private httpInterceptorsResponse(): void {
    const instance = PureHttp.axiosInstance;
    instance.interceptors.response.use(
      (response: PureHttpResponse) => {
        const $config = response.config;
        // 优先判断post/get等方法是否传入回调，否则执行初始化设置等回调
        if (typeof $config.beforeResponseCallback === "function") {
          $config.beforeResponseCallback(response);
          return response.data;
        }
        if (PureHttp.initConfig.beforeResponseCallback) {
          PureHttp.initConfig.beforeResponseCallback(response);
          return response.data;
        }
        return response.data;
      },
      (error: PureHttpError) => {
        const $error = error;
        $error.isCancelRequest = Axios.isCancel($error);
        const status = $error?.response?.status;
        if (status === 401) {
          const config = $error.config as PureHttpRequestConfig;
          const requestUrl = config?.url ?? "";
          const whiteList = [
            "/api/auth/refresh",
            "/api/auth/login",
            "/api/auth/captcha"
          ];
          const isAuthRequest = whiteList.some(url =>
            requestUrl.endsWith(url)
          );

          if (isAuthRequest || config?.__isRetryRequest) {
            message("登录已失效，请重新登录", { type: "warning" });
            useUserStoreHook().logOut(4001, "kick-out", true);
            router.push("/login");
            return Promise.reject($error);
          }

          const tokenInfo = getToken();
          if (!tokenInfo?.refreshToken) {
            message("登录已失效，请重新登录", { type: "warning" });
            useUserStoreHook().logOut(4001, "kick-out", true);
            router.push("/login");
            return Promise.reject($error);
          }

          return new Promise((resolve, reject) => {
            PureHttp.requests.push((token: string | null) => {
              if (!token) {
                reject($error);
                return;
              }
              config.__isRetryRequest = true;
              config.headers = config.headers ?? {};
              config.headers["Authorization"] = formatToken(token);
              resolve(PureHttp.axiosInstance.request(config));
            });

            if (!PureHttp.isRefreshing) {
              PureHttp.isRefreshing = true;
              useUserStoreHook()
                .handRefreshToken({ refreshToken: tokenInfo.refreshToken })
                .then(res => {
                  const token = res?.data?.token;
                  PureHttp.requests.forEach(cb => cb(token ?? null));
                  PureHttp.requests = [];
                })
                .catch(() => {
                  PureHttp.requests.forEach(cb => cb(null));
                  PureHttp.requests = [];
                  message("登录已失效，请重新登录", { type: "warning" });
                  useUserStoreHook().logOut(4001, "kick-out", true);
                  router.push("/login");
                })
                .finally(() => {
                  PureHttp.isRefreshing = false;
                });
            }
          });
        }
        // 所有的响应异常 区分来源为取消请求/非取消请求
        return Promise.reject($error);
      }
    );
  }

  /** 通用请求工具函数 */
  public request<T>(
    method: RequestMethods,
    url: string,
    param?: AxiosRequestConfig,
    axiosConfig?: PureHttpRequestConfig
  ): Promise<T> {
    const config = {
      method,
      url,
      ...param,
      ...axiosConfig
    } as PureHttpRequestConfig;

    // 单独处理自定义请求/响应回调
    return new Promise((resolve, reject) => {
      PureHttp.axiosInstance
        .request(config)
        .then((response: undefined) => {
          resolve(response);
        })
        .catch(error => {
          reject(error);
        });
    });
  }

  /** 单独抽离的`post`工具函数 */
  public post<T, P>(
    url: string,
    params?: AxiosRequestConfig<P>,
    config?: PureHttpRequestConfig
  ): Promise<T> {
    return this.request<T>("post", url, params, config);
  }

  /** 单独抽离的`get`工具函数 */
  public get<T, P>(
    url: string,
    params?: AxiosRequestConfig<P>,
    config?: PureHttpRequestConfig
  ): Promise<T> {
    return this.request<T>("get", url, params, config);
  }
}

export const http = new PureHttp();
