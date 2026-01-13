import { reactive } from "vue";
import type { FormRules } from "element-plus";
import { isEmail } from "@pureadmin/utils";

/** 自定义表单规则校验 */
export const formRules = reactive(<FormRules>{
  realName: [{ required: true, message: "真实姓名为必填项", trigger: "blur" }],
  username: [{ required: true, message: "用户名称为必填项", trigger: "blur" }],
  password: [{ required: true, message: "用户密码为必填项", trigger: "blur" }],
  dailySessionLimit: [
    {
      validator: (_rule, value, callback) => {
        if (value === null || value === undefined || value === "")
          return callback();
        if (Number.isNaN(Number(value)) || Number(value) < 0) {
          callback(new Error("请输入不小于0的数字"));
        } else {
          callback();
        }
      },
      trigger: "blur"
    }
  ],
  email: [
    {
      validator: (rule, value, callback) => {
        if (value === "") {
          callback();
        } else if (!isEmail(value)) {
          callback(new Error("请输入正确的邮箱格式"));
        } else {
          callback();
        }
      },
      trigger: "blur"
    }
  ],
  roleIds: [
    {
      required: true,
      validator: (_rule, value, callback) => {
        if (!value || !Array.isArray(value) || value.length === 0) {
          callback(new Error("请至少选择一个角色"));
        } else {
          callback();
        }
      },
      trigger: "change"
    }
  ],
  parentId: [
    {
      required: true,
      validator: (_rule, value, callback) => {
        if (value === undefined || value === null || value === "") {
          callback(new Error("归属部门为必选项"));
        } else {
          callback();
        }
      },
      trigger: "change"
    }
  ]
});
