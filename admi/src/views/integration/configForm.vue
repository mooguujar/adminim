<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { FormProps } from "./utils/types";
import { type FormRules } from "element-plus";

const props = withDefaults(defineProps<FormProps>(), {
  formInline: () => ({
    pluginName: "",
    bindType: "dept",
    status: 1,
    displayName: "",
    triggerType: "float",
    position: "right",
    iconType: "default",
    customIconUrl: "",
    welcomeText: "",
    sessionIdleMinutes: null,
    historyDisplay: 1
  })
});

const ruleFormRef = ref();
const newFormInline = ref(props.formInline);

watch(
  () => newFormInline.value.iconType,
  newVal => {
    if (newVal === "default") {
      newFormInline.value.customIconUrl = "";
    }
  }
);

const rules = computed<FormRules>(() => {
  return {
    displayName: [
      { required: true, message: "请输入展示名称", trigger: "blur" }
    ],
    triggerType: [
      { required: true, message: "请选择触发方式", trigger: "change" }
    ],
    position: [{ required: true, message: "请选择位置", trigger: "change" }],
    iconType: [
      { required: true, message: "请选择图标类型", trigger: "change" }
    ],
    customIconUrl: [
      {
        required: newFormInline.value.iconType === "custom",
        message: "请输入自定义图标地址",
        trigger: "blur"
      }
    ]
  };
});

function getRef() {
  return ruleFormRef.value;
}

defineExpose({ getRef });
</script>

<template>
  <el-form
    ref="ruleFormRef"
    :model="newFormInline"
    :rules="rules"
    label-width="120px"
  >
    <el-form-item label="展示名称" prop="displayName">
      <el-input
        v-model="newFormInline.displayName"
        placeholder="请输入展示名称"
        maxlength="20"
        show-word-limit
        clearable
      />
    </el-form-item>

    <el-form-item label="触发方式" prop="triggerType">
      <el-radio-group v-model="newFormInline.triggerType">
        <el-radio label="float">悬浮按钮</el-radio>
        <el-radio label="fixed">固定入口</el-radio>
      </el-radio-group>
    </el-form-item>

    <el-form-item label="展示位置" prop="position">
      <el-radio-group v-model="newFormInline.position">
        <el-radio label="right">右侧</el-radio>
        <el-radio label="left">左侧</el-radio>
      </el-radio-group>
    </el-form-item>

    <el-form-item label="图标样式" prop="iconType">
      <el-radio-group v-model="newFormInline.iconType">
        <el-radio label="default">系统默认</el-radio>
        <el-radio label="custom">自定义上传</el-radio>
      </el-radio-group>
    </el-form-item>
    <el-form-item
      v-if="newFormInline.iconType === 'custom'"
      label="图标地址"
      prop="customIconUrl"
    >
      <el-input
        v-model="newFormInline.customIconUrl"
        placeholder="请输入自定义图标 URL"
        clearable
      />
    </el-form-item>
    <el-form-item label="欢迎语" prop="welcomeText">
      <el-input
        v-model="newFormInline.welcomeText"
        type="textarea"
        :rows="3"
        placeholder="请输入欢迎语（选填）"
        clearable
      />
    </el-form-item>
    <el-form-item label="历史会话显示" prop="historyDisplay">
      <el-switch
        v-model="newFormInline.historyDisplay"
        :active-value="1"
        :inactive-value="0"
        active-text="开启"
        inactive-text="关闭"
        inline-prompt
      />
    </el-form-item>
    <el-form-item label="会话超时时间：" prop="sessionIdleMinutes">
        <el-input
	          v-model.number="newFormInline.sessionIdleMinutes"
	          type="number"
	          placeholder="请输入分钟数"
	          clearable
	          @change="(v: string) => { if (v === '') newFormInline.sessionIdleMinutes = null }"
	        >
          <template #append>分钟</template>
        </el-input>
      </el-form-item>
  </el-form>
</template>
