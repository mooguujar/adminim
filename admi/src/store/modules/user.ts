import { defineStore } from "pinia";
import {
  type userType,
  store,
  router,
  resetRouter,
  routerArrays,
  storageLocal
} from "../utils";
import {
  type UserResult,
  type RefreshTokenResult,
  getLogin,
  refreshTokenApi,
  getAuthMe,
  logoutApi
} from "@/api/user";
import { useMultiTagsStoreHook } from "./multiTags";
import {
  type DataInfo,
  setToken,
  removeToken,
  userKey,
  getToken
} from "@/utils/auth";
import { startHeartbeat, stopHeartbeat } from "@/utils/heartbeat";
import { wsManager } from "@/utils/websocket";

export const useUserStore = defineStore("pure-user", {
  state: (): userType => ({
    // 头像
    avatar: storageLocal().getItem<DataInfo<number>>(userKey)?.avatar ?? "",
    // 用户名
    username: storageLocal().getItem<DataInfo<number>>(userKey)?.username ?? "",
    // 昵称
    nickname: storageLocal().getItem<DataInfo<number>>(userKey)?.nickname ?? "",
    // 页面级别权限
    roles: storageLocal().getItem<DataInfo<number>>(userKey)?.roles ?? [],
    // 按钮级别权限
    permissions:
      storageLocal().getItem<DataInfo<number>>(userKey)?.permissions ?? [],
    // 前端生成的验证码（按实际需求替换）
    verifyCode: "",
    // 判断登录页面显示哪个组件（0：登录（默认）、1：手机登录、2：二维码登录、3：注册、4：忘记密码）
    currentPage: 0,
    // 是否勾选了登录页的免登录
    isRemembered: false,
    // 登录页的免登录存储几天，默认7天
    loginDay: 7,
    // 在线状态
    onlineStatus: storageLocal().getItem<DataInfo<number>>(userKey)?.onlineStatus ?? 1,
    // 是否首次登录
    isFirstLogin: storageLocal().getItem<boolean>("isFirstLogin") ?? false
  }),
  actions: {
    /** 存储头像 */
    SET_AVATAR(avatar: string) {
      this.avatar = avatar;
    },
    /** 存储用户名 */
    SET_USERNAME(username: string) {
      this.username = username;
    },
    /** 存储昵称 */
    SET_NICKNAME(nickname: string) {
      this.nickname = nickname;
    },
    /** 存储角色 */
    SET_ROLES(roles: Array<string>) {
      this.roles = roles;
    },
    /** 存储按钮级别权限 */
    SET_PERMS(permissions: Array<string>) {
      this.permissions = permissions;
    },
    /** 存储前端生成的验证码 */
    SET_VERIFYCODE(verifyCode: string) {
      this.verifyCode = verifyCode;
    },
    /** 存储登录页面显示哪个组件 */
    SET_CURRENTPAGE(value: number) {
      this.currentPage = value;
    },
    /** 存储是否勾选了登录页的免登录 */
    SET_ISREMEMBERED(bool: boolean) {
      this.isRemembered = bool;
    },
    /** 设置登录页的免登录存储几天 */
    SET_LOGINDAY(value: number) {
      this.loginDay = Number(value);
    },
    /** 存储在线状态 */
    SET_ONLINESTATUS(onlineStatus: number) {
      this.onlineStatus = onlineStatus;
    },
    /** 设置是否首次登录 */
    SET_ISFIRSTLOGIN(bool: boolean) {
      this.isFirstLogin = bool;
      storageLocal().setItem("isFirstLogin", bool);
    },
    /** 获取并更新当前用户信息 */
    async updateUserInfo() {
      return new Promise<UserResult>((resolve, reject) => {
        getAuthMe()
          .then(data => {
            if (data?.success) {
              const onlineStatus = data.data?.onlineStatus ?? 0;
              const avatarUrl = data.data?.avatarUrl || data.data?.avatar || "";
              
              this.SET_ONLINESTATUS(onlineStatus);
              this.SET_NICKNAME(data.data?.realName || "");
              this.SET_USERNAME(data.data?.username || "");
              this.SET_AVATAR(avatarUrl);
              
              // 更新本地存储
              const userInfo = storageLocal().getItem<DataInfo<number>>(userKey);
              if (userInfo) {
                storageLocal().setItem(userKey, {
                  ...userInfo,
                  avatar: avatarUrl
                });
              }
            }
            resolve(data);
          })
          .catch(error => {
            reject(error);
          });
      });
    },
    /** 登入 */
    async loginByUsername(data) {
      return new Promise<UserResult>((resolve, reject) => {
        getLogin(data)
          .then(data => {
            if (data?.success) {
              const now = Date.now();
              const expiresIn = Number(data.data?.expiresIn ?? 0);
              const refreshExpiresIn = Number(
                data.data?.refreshTokenExpiresIn ?? 0
              );
              const accessToken = String(data.data?.token ?? "");
              const refreshToken = String(data.data?.refreshToken ?? "");
              const roles = Array.isArray(data.data?.roles)
                ? data.data.roles.map(
                    role => role.roleCode || role.roleName || String(role.roleId)
                  )
                : [];
              const permissions = Array.isArray(data.data?.permissions)
                ? data.data.permissions
                : [];
              const expiresDate = new Date(now + expiresIn * 1000);
              const avatarUrl = data.data?.avatarUrl || data.data?.avatar || "";
              setToken({
                accessToken,
                refreshToken,
            expires: expiresDate,
            refreshExpires:
              refreshExpiresIn > 0
                ? new Date(now + refreshExpiresIn * 1000)
                : undefined,
            username: data.data?.username,
            nickname: data.data?.realName,
            avatar: avatarUrl,
            onlineStatus: data.data?.onlineStatus,
            roles,
            permissions
          });
          startHeartbeat();
          wsManager.enableReconnect();
          // 初始化 WebSocket 连接
          wsManager.connect();
        }
        resolve(data);
      })
          .catch(error => {
            reject(error);
          });
      });
    },
    /** 前端登出（调用后端登出接口，关闭 WS） */
    async logOut(code = 1000, reason = "logout", skipApi = false) {
      this.username = "";
      this.roles = [];
      this.permissions = [];
      // 清除首次登录状态
      this.isFirstLogin = false;
      storageLocal().removeItem("isFirstLogin");
      
      if (!skipApi) {
        const tokenInfo = getToken();
        try {
          await logoutApi({
            refreshToken: tokenInfo?.refreshToken
          });
        } catch (error) {
          console.error("调用登出接口失败:", error);
        }
      }

      removeToken();
      stopHeartbeat();
      // 断开 WebSocket 连接
      wsManager.disconnect(code, reason, true);
      useMultiTagsStoreHook().handleTags("equal", [...routerArrays]);
      resetRouter();
      router.push("/login");
    },
    /** 刷新`token` */
    async handRefreshToken(data) {
      return new Promise<RefreshTokenResult>((resolve, reject) => {
        refreshTokenApi(data)
          .then(data => {
            if (data) {
              const now = Date.now();
              const expiresIn = Number(data.data?.expiresIn ?? 0);
              const refreshExpiresIn = Number(
                data.data?.refreshTokenExpiresIn ?? 0
              );
              setToken({
                accessToken: String(data.data?.token ?? ""),
                refreshToken: String(data.data?.refreshToken ?? ""),
                expires: now + expiresIn * 1000,
                refreshExpires:
                  refreshExpiresIn > 0
                    ? now + refreshExpiresIn * 1000
                    : 0
              });
              resolve(data);
            }
          })
          .catch(error => {
            reject(error);
          });
      });
    }
  }
});

export function useUserStoreHook() {
  return useUserStore(store);
}
