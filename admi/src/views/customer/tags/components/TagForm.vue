<script setup lang="ts">
import { ref, computed } from "vue";
import ReCol from "@/components/ReCol";
import Setting from "~icons/ep/setting";
import { ElMessageBox } from "element-plus";
import { message } from "@/utils/message";
import {
  getTagTypes,
  createTagType,
  updateTagType,
  deleteTagType,
  type TagTypeDto
} from "@/api/tags";

export interface TagFormProps {
  formInline?: {
    title: string;
    id?: number;
    tagName: string;
    tagColor: string;
    tagTypeId?: number | null;
    tagCategory: string;
    description: string;
    sort: number;
    status?: number;
    categoryOptions?: Array<{ category: string; categoryName: string }>;
    tagTypeOptions?: Array<{ id: number; name: string }>;
  };
}

const props = withDefaults(defineProps<TagFormProps>(), {
  formInline: () => ({
    title: "新增",
    id: 0,
    tagName: "",
    tagColor: "#409EFF",
    tagTypeId: null,
    tagCategory: "",
    description: "",
    sort: 0,
    status: 1,
    categoryOptions: [],
    tagTypeOptions: []
  })
});

const ruleFormRef = ref();
const newFormInline = ref(props.formInline);

// 预设颜色选项
const colorOptions = [
  { label: "蓝色", value: "#409EFF" },
  { label: "绿色", value: "#67C23A" },
  { label: "橙色", value: "#E6A23C" },
  { label: "红色", value: "#F56C6C" },
  { label: "紫色", value: "#909399" },
  { label: "粉色", value: "#FF69B4" },
  { label: "青色", value: "#00CED1" },
  { label: "金色", value: "#FFD700" }
];

// 表单校验规则
const formRules = {
  tagName: [{ required: true, message: "请输入标签名称", trigger: "blur" }],
  tagCategory: [
    { required: true, message: "请选择标签分类", trigger: "change" }
  ],
  tagColor: [{ required: true, message: "请选择标签颜色", trigger: "change" }]
};

// 预览标签样式
const previewStyle = computed(() => ({
  backgroundColor: newFormInline.value.tagColor || "#409EFF",
  color: "#fff",
  padding: "4px 12px",
  borderRadius: "4px",
  display: "inline-block",
  fontSize: "12px"
}));

function getRef() {
  return ruleFormRef.value;
}

const tagTypeManageVisible = ref(false);
const tagTypeEditVisible = ref(false);
const tagTypeForm = ref({
  id: null as number | null,
  name: "",
  description: "",
  status: 1,
  sort: 0
});
const tagTypeFormRef = ref();
const tagTypeList = ref<TagTypeDto[]>([]);
const loadingTagTypes = ref(false);

const tagTypeRules = {
  name: [{ required: true, message: "请输入类型名称", trigger: "blur" }]
};

async function openTagTypeManage() {
  tagTypeManageVisible.value = true;
  await fetchTagTypes();
}

async function fetchTagTypes() {
  loadingTagTypes.value = true;
  try {
    const response = await getTagTypes();
    if (response.success && response.data) {
      tagTypeList.value = response.data;
      if (newFormInline.value.tagTypeOptions) {
        newFormInline.value.tagTypeOptions = response.data.map(item => ({
          id: item.id,
          name: item.name
        }));
      }
    }
  } catch (error) {
    console.error("获取标签类型失败:", error);
  } finally {
    loadingTagTypes.value = false;
  }
}

function openTagTypeEdit(item?: TagTypeDto) {
  if (item) {
    tagTypeForm.value = {
      id: item.id,
      name: item.name,
      description: item.description || "",
      status: item.status || 1,
      sort: item.sort || 0
    };
  } else {
    tagTypeForm.value = {
      id: null,
      name: "",
      description: "",
      status: 1,
      sort: 0
    };
  }
  tagTypeEditVisible.value = true;
}

async function saveTagType() {
  const valid = await tagTypeFormRef.value?.validate();
  if (!valid) return;

  try {
    if (tagTypeForm.value.id) {
      // 编辑
      await updateTagType(tagTypeForm.value.id, {
        name: tagTypeForm.value.name,
        description: tagTypeForm.value.description,
        status: tagTypeForm.value.status,
        sort: tagTypeForm.value.sort
      });
      message("更新成功", { type: "success" });
    } else {
      // 新增
      await createTagType({
        name: tagTypeForm.value.name,
        description: tagTypeForm.value.description,
        status: tagTypeForm.value.status,
        sort: tagTypeForm.value.sort
      });
      message("创建成功", { type: "success" });
    }
    tagTypeEditVisible.value = false;
    await fetchTagTypes();
  } catch (error: any) {
    message(error?.message || "操作失败", { type: "error" });
  }
}

function confirmDeleteTagType(item: TagTypeDto) {
  ElMessageBox.confirm(
    `确定要删除类型【${item.name}】吗？若存在启用的标签使用该类型，删除将失败。`,
    "删除确认",
    {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning"
    }
  )
    .then(async () => {
      try {
        await deleteTagType(item.id);
        message("删除成功", { type: "success" });
        await fetchTagTypes();
      } catch (error: any) {
        message(error?.message || "删除失败", { type: "error" });
      }
    })
    .catch(() => {});
}

defineExpose({ getRef });
</script>

<template>
  <div>
    <el-form
      ref="ruleFormRef"
      :model="newFormInline"
      :rules="formRules"
      label-width="82px"
    >
    <el-row :gutter="30">
      <re-col :value="12" :xs="24" :sm="24">
        <el-form-item label="标签名称" prop="tagName">
          <el-input
            v-model="newFormInline.tagName"
            clearable
            placeholder="请输入标签名称"
            maxlength="20"
            show-word-limit
          />
        </el-form-item>
      </re-col>
      <re-col :value="12" :xs="24" :sm="24">
        <el-form-item label="标签分类" prop="tagCategory">
          <el-select
            v-model="newFormInline.tagCategory"
            placeholder="请选择标签分类"
            class="w-full"
            clearable
            filterable
            allow-create
          >
            <el-option
              v-for="item in newFormInline.categoryOptions"
              :key="item.category"
              :label="item.categoryName"
              :value="item.category"
            />
          </el-select>
        </el-form-item>
      </re-col>

      <re-col :value="12" :xs="24" :sm="24">
        <el-form-item label="标签颜色" prop="tagColor">
          <div class="flex items-center gap-2 w-full">
            <!-- <el-color-picker v-model="newFormInline.tagColor" /> -->
            <el-select
              v-model="newFormInline.tagColor"
              placeholder="或选择预设颜色"
              class="flex-1"
              clearable
            >
              <el-option
                v-for="item in colorOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              >
                <div class="flex items-center gap-2">
                  <span
                    class="w-4 h-4 rounded"
                    :style="{ backgroundColor: item.value }"
                  />
                  <span>{{ item.label }}</span>
                </div>
              </el-option>
            </el-select>
          </div>
        </el-form-item>
      </re-col>
      <re-col :value="12" :xs="24" :sm="24">
        <el-form-item label="标签类型">
          <div class="flex items-center gap-2 w-full">
            <el-select
              v-model="newFormInline.tagTypeId"
              placeholder="请选择标签类型"
              class="flex-1"
              clearable
            >
              <el-option
                v-for="item in newFormInline.tagTypeOptions"
                :key="item.id"
                :label="item.name"
                :value="item.id"
              />
            </el-select>
            <el-icon
              class="setting-icon"
              :size="20"
              @click="openTagTypeManage"
            >
              <component :is="Setting" />
            </el-icon>
          </div>
        </el-form-item>
      </re-col>

      <!-- <re-col :value="12" :xs="24" :sm="24">
        <el-form-item label="排序">
          <el-input-number
            v-model="newFormInline.sort"
            :min="0"
            :max="9999"
            controls-position="right"
            class="w-full!"
          />
        </el-form-item>
      </re-col> -->
      <!-- <re-col :value="12" :xs="24" :sm="24">
        <el-form-item label="预览效果">
          <span :style="previewStyle">
            {{ newFormInline.tagName || "标签预览" }}
          </span>
        </el-form-item>
      </re-col> -->

      <re-col>
        <el-form-item label="描述">
          <el-input
            v-model="newFormInline.description"
            placeholder="请输入标签描述"
            type="textarea"
            :rows="3"
            maxlength="200"
            show-word-limit
          />
        </el-form-item>
      </re-col>
    </el-row>
  </el-form>

  <el-dialog
    v-model="tagTypeManageVisible"
    title="标签类别管理"
    width="600px"
    :close-on-click-modal="false"
  >
    <div class="tag-type-manage">
      <div class="manage-header">
        <el-button type="primary" @click="openTagTypeEdit()">
          新增标签类别
        </el-button>
      </div>
      <div v-loading="loadingTagTypes" class="type-list">
        <div
          v-for="item in tagTypeList"
          :key="item.id"
          class="type-item"
        >
          <div class="type-info">
            <span class="type-name">{{ item.name }}</span>
            <span v-if="item.description" class="type-desc">{{
              item.description
            }}</span>
          </div>
          <div class="type-actions">
            <el-button link type="primary" @click="openTagTypeEdit(item)">
              编辑
            </el-button>
            <el-button link type="danger" @click="confirmDeleteTagType(item)">
              删除
            </el-button>
          </div>
        </div>
        <el-empty
          v-if="tagTypeList.length === 0 && !loadingTagTypes"
          description="暂无标签类别"
          :image-size="80"
        />
      </div>
    </div>
  </el-dialog>

  <el-dialog
    v-model="tagTypeEditVisible"
    :title="tagTypeForm.id ? '编辑标签类别' : '新增标签类别'"
    width="400px"
    :close-on-click-modal="false"
  >
    <el-form
      ref="tagTypeFormRef"
      :model="tagTypeForm"
      :rules="tagTypeRules"
      label-width="80px"
    >
      <el-form-item label="类型名称" prop="name">
        <el-input
          v-model="tagTypeForm.name"
          placeholder="请输入类型名称"
          clearable
          maxlength="20"
          show-word-limit
        />
      </el-form-item>
      <el-form-item label="描述">
        <el-input
          v-model="tagTypeForm.description"
          placeholder="请输入描述（可选）"
          type="textarea"
          :rows="3"
          maxlength="100"
          show-word-limit
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="tagTypeEditVisible = false">取消</el-button>
      <el-button type="primary" @click="saveTagType">确定</el-button>
    </template>
  </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
.setting-icon {
  color: var(--el-text-color-regular);
  cursor: pointer;
  transition: all 0.3s;

  &:hover {
    color: var(--el-color-primary);
  }
}

.tag-type-manage {
  .manage-header {
    margin-bottom: 16px;
  }

  .type-list {
    max-height: 400px;
    overflow-y: auto;

    .type-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 16px;
      margin-bottom: 8px;
      background: var(--el-fill-color-light);
      border-radius: 4px;
      transition: all 0.3s;

      &:hover {
        background: var(--el-fill-color);
      }

      .type-info {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 4px;

        .type-name {
          font-size: 14px;
          font-weight: 500;
          color: var(--el-text-color-primary);
        }

        .type-desc {
          font-size: 12px;
          color: var(--el-text-color-secondary);
        }
      }

      .type-actions {
        display: flex;
        gap: 8px;
        align-items: center;
      }
    }
  }
}
</style>
