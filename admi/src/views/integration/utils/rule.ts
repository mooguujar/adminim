import { reactive } from "vue";
import type { FormRules } from "element-plus";

/** 自定义表单规则校验 */
export const formRules = reactive(<FormRules>{
  pluginName: [
    { required: true, message: "插件名称为必填项", trigger: "blur" }
  ],
  bindType: [{ required: true, message: "绑定类型为必填项", trigger: "blur" }],
  deptIds: [
    {
      type: "array",
      required: true,
      message: "请选择部门",
      trigger: "change"
    }
  ],
  receptionistUserIds: [
    {
      type: "array",
      required: true,
      message: "请选择客服人员",
      trigger: "change"
    }
  ]
});
