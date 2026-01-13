<script setup lang="ts">
import { ref, watch, type PropType } from "vue";
import { ElMessage } from "element-plus";
import { batchBindTags } from "@/api/customer";
import { getAllTags } from "@/api/im";

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  selectedCustomers: {
    type: Array as PropType<any[]>,
    default: () => []
  }
});

const emit = defineEmits(["update:visible", "success"]);

const loading = ref(false);
const tags = ref<Array<{ id: number; tagName: string; tagColor: string }>>([]);
const selectedTags = ref<number[]>([]);

async function loadTags() {
  try {
    const res = await getAllTags({ category: "VISITOR" });
    const rawList: any[] =
      (res.data as any)?.tags || (res.data as any)?.sourceTags || [];
    tags.value = rawList;
  } catch (error) {
    ElMessage.error("获取标签列表失败");
  }
}

function handleClose() {
  emit("update:visible", false);
  selectedTags.value = [];
}

async function handleConfirm() {
  if (selectedTags.value.length === 0) {
    ElMessage.warning("请选择至少一个标签");
    return;
  }

  loading.value = true;
  try {
    await batchBindTags({
      customerIds: props.selectedCustomers.map((c: any) => c.id),
      tagIds: selectedTags.value,
      mode: "add"
    });
    ElMessage.success("批量打标签成功");
    emit("success");
    handleClose();
  } catch (error) {
    ElMessage.error("批量打标签失败");
  } finally {
    loading.value = false;
  }
}

watch(
  () => props.visible,
  newVal => {
    if (newVal) {
      loadTags();
    }
  },
  { immediate: true }
);
</script>

<template>
  <el-dialog
    :model-value="visible"
    title="批量打标签"
    width="500px"
    @close="handleClose"
  >
    <el-form label-width="100px">
      <el-form-item label="选择标签:" required>
        <el-checkbox-group v-model="selectedTags" class="w-full">
          <div class="flex flex-col gap-2 tag-list">
            <el-checkbox v-for="tag in tags" :key="tag.id" :label="tag.id">
              {{ tag.tagName }}
            </el-checkbox>
          </div>
        </el-checkbox-group>
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="handleClose">取消</el-button>
      <el-button type="primary" :loading="loading" @click="handleConfirm">
        确定
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
:deep(.el-checkbox) {
  display: flex;
  width: 100%;
  padding: 6px 0;
  margin-right: 0;
}

.tag-list {
  width: 100%;
  max-height: 300px;
  overflow-y: auto;
}
</style>
