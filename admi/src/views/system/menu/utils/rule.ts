import { reactive } from "vue";
import type { FormRules } from "element-plus";

/** 自定义表单规则校验 */
export const getFormRules = (formModel: { permissionType?: number }) =>
  reactive(<FormRules>{
    permissionName: [
      { required: true, message: "权限名称为必填项", trigger: "blur" }
    ],
    permissionCode: [
      { required: true, message: "权限标识为必填项", trigger: "blur" }
    ],
    path: [
      {
        trigger: "blur",
        validator: (_rule, value, callback) => {
          if (Number(formModel?.permissionType) !== 1) {
            callback();
            return;
          }
          if (String(value ?? "").trim()) {
            callback();
            return;
          }
          callback(new Error("路由路径为必填项"));
        }
      }
    ]
  });
