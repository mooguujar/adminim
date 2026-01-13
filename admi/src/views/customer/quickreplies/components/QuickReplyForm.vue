<script setup lang="ts">
import { ref, computed, watch } from "vue";
import type { QuickReplyCategoryDto } from "@/api/quickReplies";

export interface QuickReplyFormProps {
  formInline?: {
    title: string;
    id?: number;
    replyName: string;
    replyContent: string;
    level1Id: number | null;
    level2Id: number | null;
    level3Id: number | null;
    categoryId: number;
    channelIds: string;
    sort: number;
    status: number;
    categoryTree?: QuickReplyCategoryDto[];
  };
}

const props = withDefaults(defineProps<QuickReplyFormProps>(), {
  formInline: () => ({
    title: "新建",
    id: 0,
    replyName: "",
    replyContent: "",
    level1Id: null,
    level2Id: null,
    level3Id: null,
    categoryId: 0,
    channelIds: "",
    sort: 0,
    status: 1,
    categoryTree: []
  })
});

const ruleFormRef = ref();
const newFormInline = ref(props.formInline);

// 一级分类选项（库类型）
const level1Options = computed(() => {
  return (newFormInline.value.categoryTree || []).map(item => ({
    id: item.id,
    name: item.categoryName
  }));
});

// 二级分类选项（根据选中的一级分类）
const level2Options = computed(() => {
  if (!newFormInline.value.level1Id) return [];
  const level1 = (newFormInline.value.categoryTree || []).find(
    item => item.id === newFormInline.value.level1Id
  );
  return (level1?.children || []).map(item => ({
    id: item.id,
    name: item.categoryName
  }));
});

// 三级分类选项（根据选中的二级分类）
const level3Options = computed(() => {
  if (!newFormInline.value.level1Id || !newFormInline.value.level2Id) return [];
  const level1 = (newFormInline.value.categoryTree || []).find(
    item => item.id === newFormInline.value.level1Id
  );
  const level2 = (level1?.children || []).find(
    item => item.id === newFormInline.value.level2Id
  );
  return (level2?.children || []).map(item => ({
    id: item.id,
    name: item.categoryName
  }));
});

// 一级分类变化时，重置二、三级分类
watch(
  () => newFormInline.value.level1Id,
  (newVal, oldVal) => {
    if (newVal !== oldVal && oldVal !== undefined) {
      newFormInline.value.level2Id = null;
      newFormInline.value.level3Id = null;
    }
  }
);

// 二级分类变化时，重置三级分类
watch(
  () => newFormInline.value.level2Id,
  (newVal, oldVal) => {
    if (newVal !== oldVal && oldVal !== undefined) {
      newFormInline.value.level3Id = null;
    }
  }
);

// 自定义校验器
const validateSelect = (message: string) => {
  return (_rule: any, value: any, callback: any) => {
    if (value === null || value === undefined || value === 0) {
      callback(new Error(message));
    } else {
      callback();
    }
  };
};

// 表单校验规则
const formRules = {
  replyName: [{ required: true, message: "请输入话术标题", trigger: "blur" }],
  level1Id: [
    {
      required: true,
      validator: validateSelect("请选择一级分类"),
      trigger: "change"
    }
  ],
  level2Id: [
    {
      required: true,
      validator: validateSelect("请选择二级分类"),
      trigger: "change"
    }
  ],
  level3Id: [
    {
      required: true,
      validator: validateSelect("请选择三级分类"),
      trigger: "change"
    }
  ],
  replyContent: [{ required: true, message: "请输入话术内容", trigger: "blur" }]
};

function getRef() {
  return ruleFormRef.value;
}

defineExpose({ getRef });
</script>

<template>
  <el-form
    ref="ruleFormRef"
    :model="newFormInline"
    :rules="formRules"
    label-width="auto"
    label-position="left"
    class="quick-reply-form"
  >
    <!-- 话术标题 -->
    <el-form-item label="话术标题" prop="replyName">
      <el-input
        v-model="newFormInline.replyName"
        clearable
        placeholder="请输入话术标题"
        maxlength="50"
      />
    </el-form-item>

    <!-- 一级分类（库类型） -->
    <el-form-item label="一级分类（库类型）" prop="level1Id">
      <el-select
        v-model="newFormInline.level1Id"
        placeholder="请选择一级分类"
        class="w-full"
      >
        <el-option
          v-for="item in level1Options"
          :key="item.id"
          :label="item.name"
          :value="item.id"
        />
      </el-select>
    </el-form-item>

    <!-- 二级分类（标签栏） -->
    <el-form-item label="二级分类（标签栏）" prop="level2Id">
      <el-select
        v-model="newFormInline.level2Id"
        placeholder="请选择二级分类"
        class="w-full"
        :disabled="!newFormInline.level1Id"
      >
        <el-option
          v-for="item in level2Options"
          :key="item.id"
          :label="item.name"
          :value="item.id"
        />
      </el-select>
    </el-form-item>

    <!-- 三级分类 -->
    <el-form-item label="三级分类" prop="level3Id">
      <el-select
        v-model="newFormInline.level3Id"
        placeholder="请选择三级分类"
        class="w-full"
        :disabled="!newFormInline.level2Id"
      >
        <el-option
          v-for="item in level3Options"
          :key="item.id"
          :label="item.name"
          :value="item.id"
        />
      </el-select>
    </el-form-item>

    <!-- 话术内容 -->
    <el-form-item label="话术内容" prop="replyContent">
      <el-input
        v-model="newFormInline.replyContent"
        placeholder="请输入话术内容"
        type="textarea"
        :rows="6"
        maxlength="1000"
        show-word-limit
        resize="none"
      />
    </el-form-item>

    <!-- 排序 -->
    <el-form-item label="排序">
      <el-input-number
        v-model="newFormInline.sort"
        :min="0"
        :max="9999"
        controls-position="right"
        class="w-full!"
      />
    </el-form-item>
  </el-form>
</template>

<style lang="scss" scoped>
.quick-reply-form {
  padding: 0 20px;

  :deep(.el-form-item) {
    margin-bottom: 18px;
  }

  :deep(.el-form-item__label) {
    font-weight: normal;
    color: var(--el-text-color-primary);
  }

  :deep(.el-textarea__inner) {
    font-family: inherit;
  }

  :deep(.el-input-number) {
    width: 100%;

    .el-input__wrapper {
      padding-right: 50px;
      padding-left: 11px;
    }
  }
}
</style>
