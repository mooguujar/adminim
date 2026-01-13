import { useUserStoreHook } from "@/store/modules/user";
import {
  storageLocal,
  isString,
  isIncludeAllChildren
} from "@pureadmin/utils";

export interface DataInfo<T = number> {
  /** token */
  accessToken: string;
  /** `accessToken`的过期时间（时间戳） */
  expires: T;
  /** 用于调用刷新accessToken的接口时所需的token */
  refreshToken: string;
  /** `refreshToken`的过期时间（时间戳） */
  refreshExpires?: T;
  /** 头像 */
  avatar?: string;
  /** 用户名 */
  username?: string;
  /** 昵称 */
  nickname?: string;
  /** 当前登录用户的角色 */
  roles?: Array<string>;
  /** 当前登录用户的按钮级别权限 */
  permissions?: Array<string>;
  /** 在线状态 */
  onlineStatus?: number;
}

export interface TokenPayload {
  accessToken: string;
  refreshToken?: string;
  expires?: number | Date;
  expiresIn?: number;
  refreshExpires?: number | Date;
  refreshTokenExpiresIn?: number;
  avatar?: string;
  username?: string;
  nickname?: string;
  roles?: Array<string>;
  permissions?: Array<string>;
  /** 在线状态 */
  onlineStatus?: number;
}

export const userKey = "user-info";
export const TokenKey = "authorized-token";
/**
 * 通过`multiple-tabs`是否存在，判断用户是否已经登录系统，
 * 从而支持多标签页打开已经登录的系统后无需再登录。
 * */
export const multipleTabsKey = "multiple-tabs";

/** 获取`token` */
export function getToken(): DataInfo<number> | undefined {
  return storageLocal().getItem<DataInfo<number>>(TokenKey);
}

function resolveExpires(
  expires?: number | Date,
  expiresIn?: number
): number {
  if (typeof expiresIn === "number" && !Number.isNaN(expiresIn)) {
    return Date.now() + expiresIn * 1000;
  }
  if (expires instanceof Date) {
    return expires.getTime();
  }
  if (typeof expires === "number") {
    return expires;
  }
  return 0;
}

/**
 * @description 设置`token`以及一些必要信息并采用无感刷新`token`方案
 * 无感刷新：后端返回`accessToken`（访问接口使用的`token`）、`refreshToken`（用于调用刷新`accessToken`的接口时所需的`token`，`refreshToken`的过期时间（比如30天）应大于`accessToken`的过期时间（比如2小时））、`expires`（`accessToken`的过期时间）
 * 将`accessToken`、`expires`、`refreshToken`存放在localStorage中
 * 将`avatar`、`username`、`nickname`、`roles`、`permissions`、`refreshToken`、`expires`放在key值为`user-info`的localStorage里
 */
export function setToken(data: TokenPayload) {
  const accessToken = data.accessToken;
  const refreshToken =
    data.refreshToken ??
    storageLocal().getItem<DataInfo<number>>(userKey)?.refreshToken ??
    "";
  const expires = resolveExpires(data.expires, data.expiresIn);
  const refreshExpires = resolveExpires(
    data.refreshExpires,
    data.refreshTokenExpiresIn
  );
  storageLocal().setItem(TokenKey, {
    accessToken,
    expires,
    refreshToken,
    refreshExpires
  });
  storageLocal().setItem(multipleTabsKey, "true");

  function setUserKey({ avatar, username, nickname, roles, permissions, onlineStatus }) {
    useUserStoreHook().SET_AVATAR(avatar);
    useUserStoreHook().SET_USERNAME(username);
    useUserStoreHook().SET_NICKNAME(nickname);
    useUserStoreHook().SET_ROLES(roles);
    useUserStoreHook().SET_PERMS(permissions);
    useUserStoreHook().SET_ONLINESTATUS(onlineStatus);
    storageLocal().setItem(userKey, {
      refreshToken,
      expires,
      refreshExpires,
      avatar,
      username,
      nickname,
      roles,
      permissions,
      onlineStatus
    });
  }

  if (data.username && data.roles) {
    const { username, roles } = data;
    setUserKey({
      avatar: data?.avatar ?? "",
      username,
      nickname: data?.nickname ?? "",
      roles,
      permissions: data?.permissions ?? [],
      onlineStatus: data?.onlineStatus ?? 1
    });
  } else {
    const avatar =
      storageLocal().getItem<DataInfo<number>>(userKey)?.avatar ?? "";
    const username =
      storageLocal().getItem<DataInfo<number>>(userKey)?.username ?? "";
    const nickname =
      storageLocal().getItem<DataInfo<number>>(userKey)?.nickname ?? "";
    const roles =
      storageLocal().getItem<DataInfo<number>>(userKey)?.roles ?? [];
    const permissions =
      storageLocal().getItem<DataInfo<number>>(userKey)?.permissions ?? [];
    const onlineStatus =
      storageLocal().getItem<DataInfo<number>>(userKey)?.onlineStatus ?? 1;
    setUserKey({
      avatar,
      username,
      nickname,
      roles,
      permissions,
      onlineStatus
    });
  }
}

/** 删除`token`以及key值为`user-info`的localStorage信息 */
export function removeToken() {
  storageLocal().removeItem(TokenKey);
  storageLocal().removeItem(multipleTabsKey);
  storageLocal().removeItem(userKey);
}

/** 格式化token（jwt格式） */
export const formatToken = (token: string): string => {
  return "Bearer " + token;
};

/** 是否有按钮级别的权限（根据登录接口返回的`permissions`字段进行判断）*/
export const hasPerms = (value: string | Array<string>): boolean => {
  if (!value) return false;
  const allPerms = "*:*:*";
  const { permissions } = useUserStoreHook();
  if (!permissions) return false;
  if (permissions.length === 1 && permissions[0] === allPerms) return true;
  const isAuths = isString(value)
    ? permissions.includes(value)
    : isIncludeAllChildren(value, permissions);
  return isAuths ? true : false;
};
