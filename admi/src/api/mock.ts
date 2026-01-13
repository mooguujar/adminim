/**
 * Mock API 占位实现
 * 注意：这些函数仅用于演示，实际使用时需要替换为真实的后端接口
 */

type Result = {
  success: boolean;
  data?: any;
  message?: string;
};

/**
 * 表单文件上传（占位实现）
 * 实际使用时需要替换为真实的上传接口
 */
export const formUpload = (_formData: FormData): Promise<Result> => {
  // 占位实现：返回成功响应
  // 实际使用时应该调用真实的上传接口，例如：
  // return http.request<Result>("post", "/api/upload", { data: formData });

  console.warn("formUpload: 这是占位实现，请替换为真实的上传接口");
  return Promise.resolve({
    success: true,
    data: { url: "" },
    message: "上传成功（占位实现）"
  });
};

/**
 * 获取地图 JSON 数据（占位实现）
 * 实际使用时需要替换为真实的地图数据接口
 */
export const mapJson = (): Promise<Result> => {
  // 占位实现：返回空数组
  // 实际使用时应该调用真实的地图数据接口，例如：
  // return http.request<Result>("get", "/api/map/data");

  console.warn("mapJson: 这是占位实现，请替换为真实的地图数据接口");
  return Promise.resolve({
    success: true,
    data: [],
    message: "获取地图数据成功（占位实现）"
  });
};
