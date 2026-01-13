import { http } from "@/utils/http";

export type UserResult = {
  success: boolean;
  data: {
    [x: string]: any;
    token: string;
    refreshToken: string;
    refreshTokenExpiresIn: number;
    userId: number;
    realName: string;
    expiresIn: number;
    permissions: Array<string>;
    roles: Array<{
      roleId: number;
      roleName: string;
      roleCode: string;
      roleDesc?: string;
      dataScope?: string;
    }>;
    /** 头像 */
    avatar: string;
    /** 头像URL */
    avatarUrl?: string | null;
    /** 用户名 */
    username: string;
    /** 是否首次登录 */
    isFirstLogin?: boolean;
    /** 是否需要强制重置密码 */
    forceResetPassword?: boolean;
    /** 在线状态 */
    onlineStatus?: number;
  };
  message: string;
};

export type RefreshTokenResult = {
  success: boolean;
  data: {
    /** 新的`token` */
    token: string;
    /** `token`有效期（秒） */
    expiresIn: number;
    /** 用于调用刷新`token`的`refreshToken` */
    refreshToken: string;
    /** `refreshToken`有效期（秒） */
    refreshTokenExpiresIn: number;
  };
};

export type UserInfo = {
  /** 头像 */
  avatar: string;
  /** 用户名 */
  username: string;
  /** 昵称 */
  nickname: string;
  /** 邮箱 */
  email: string;
  /** 联系电话 */
  phone: string;
  /** 简介 */
  description: string;
};

export type UserInfoResult = {
  success: boolean;
  data: UserInfo;
};

type ResultTable = {
  success: boolean;
  data?: {
    /** 列表数据 */
    list: Array<any>;
    /** 总条目数 */
    total?: number;
    /** 每页显示条目个数 */
    pageSize?: number;
    /** 当前页数 */
    currentPage?: number;
  };
};

/** 登录 */
export const getLogin = (data?: object) => {
  return http.request<UserResult>("post", "/api/auth/login", { data });
};

export const getCaptcha = () => {
  return http.request<Blob>("get", "/api/auth/captcha");
};

/** 刷新`token` */
export const refreshTokenApi = (data?: object) => {
  return http.request<RefreshTokenResult>("post", "/api/auth/refresh", { data });
};

/** 退出登录（单端/全端失效，强制 IM 断线） */
export const logoutApi = (data?: { refreshToken?: string }) => {
  return http.request<RefreshTokenResult>("post", "/api/auth/logout", { data });
};

/** 账户设置-个人信息 */
export const getMine = (data?: object) => {
  return http.request<UserInfoResult>("get", "/mine", { data });
};

/** 获取当前用户信息 */
export const getAuthMe = () => {
  return http.request<UserResult>("get", "/api/auth/me");
};

/** 账户设置-个人安全日志 */
export const getMineLogs = (data?: object) => {
  return http.request<ResultTable>("get", "/mine-logs", { data });
};

type ChangePasswordRequest = {
  oldPassword: string;
  newPassword: string;
};

/** 修改密码 */
export const updatePassword = (data: ChangePasswordRequest) => {
  const payload = {
    OldPassword: data.oldPassword,
    NewPassword: data.newPassword
  };
  return http.request<UserResult>("put", "/api/system/users/change-password", {
    data: payload
  });
};

