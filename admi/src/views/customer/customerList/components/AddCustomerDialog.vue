<script setup lang="ts">
import { ref, reactive, computed, watch } from "vue";
import { ElMessage } from "element-plus";
import {
  createCustomer,
  importCustomers,
  downloadCustomerImportTemplate
} from "@/api/customer";
import Upload from "~icons/ep/upload";

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  filterOptions: {
    type: Object,
    default: () => ({ countries: [], languages: [], channels: [], regions: [] })
  },
  canAdd: {
    type: Boolean,
    default: true
  },
  canImport: {
    type: Boolean,
    default: true
  }
});

const emit = defineEmits(["update:visible", "success"]);

const activeTab = ref("add");
const loading = ref(false);
const uploadFile = ref<File | null>(null);
const downloadLoading = ref(false);

const formRef = ref();
const formData = reactive({
  customerName: "",
  phone: "",
  email: "",
  customerLevel: "",
  country: "",
  city: "",
  language: "",
  sourceChannel: "",
  remark: ""
});

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateEmail = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  if (!value) {
    callback();
    return;
  }
  const trimmed = value.trim();
  if (emailPattern.test(trimmed)) {
    callback();
    return;
  }
  callback(new Error("请输入正确的邮箱地址"));
};

const formRules = {
  customerName: [
    { required: true, message: "请输入客户名称", trigger: "blur" }
  ],
  email: [
    {
      validator: validateEmail,
      trigger: ["blur", "change"]
    }
  ]
};

function handleClose() {
  emit("update:visible", false);
  resetForm();
}

function resetForm() {
  formRef.value?.resetFields();
  Object.assign(formData, {
    customerName: "",
    phone: "",
    email: "",
    customerLevel: "",
    country: "",
    city: "",
    language: "",
    sourceChannel: "",
    remark: ""
  });
  uploadFile.value = null;
  activeTab.value = props.canAdd ? "add" : "import";
}

const countryOptions = computed(() => {
  const regions = props.filterOptions?.regions || [];
  if (regions.length > 0) {
    return regions.map((item: any) => ({
      label: item.countryName || item.countryCode,
      value: item.countryName || item.countryCode,
      code: item.countryCode,
      children: item.children || []
    }));
  }
  return (props.filterOptions?.countries || []).map((item: any) => ({
    label: item.label || item,
    value: item.value || item
  }));
});

const selectedCountry = computed(() => {
  const regions = props.filterOptions?.regions || [];
  const current = formData.country;
  if (!current) return null;
  return (
    regions.find(
      (item: any) =>
        item.countryName === current || item.countryCode === current
    ) || null
  );
});

const cityOptions = computed(() => selectedCountry.value?.children || []);

watch(
  () => formData.country,
  () => {
    formData.city = "";
  }
);

watch(
  () => [props.visible, props.canAdd, props.canImport],
  () => {
    if (!props.visible) return;
    if (props.canAdd) {
      activeTab.value = "add";
      return;
    }
    if (props.canImport) {
      activeTab.value = "import";
    }
  },
  { immediate: true }
);

async function handleSubmit() {
  if (!formRef.value) return;

  await formRef.value.validate(async (valid: boolean) => {
    if (!valid) return;

    loading.value = true;
    try {
      await createCustomer(formData);
      ElMessage.success("客户创建成功");
      emit("success");
      handleClose();
    } catch (error) {
      ElMessage.error("客户创建失败");
    } finally {
      loading.value = false;
    }
  });
}

function handleFileChange(event: Event) {
  const target = event.target as HTMLInputElement;
  if (target.files && target.files[0]) {
    uploadFile.value = target.files[0];
  }
}

async function handleImport() {
  if (!uploadFile.value) {
    ElMessage.warning("请选择要上传的文件");
    return;
  }

  const formData = new FormData();
  formData.append("file", uploadFile.value);

  loading.value = true;
  try {
    await importCustomers(formData);
    ElMessage.success("客户导入成功");
    emit("success");
    handleClose();
  } catch (error) {
    ElMessage.error("客户导入失败");
  } finally {
    loading.value = false;
  }
}

async function handleDownloadTemplate() {
  downloadLoading.value = true;
  try {
    const blob = await downloadCustomerImportTemplate();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "客户导入模板.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  } catch (error) {
    ElMessage.error("下载模板失败");
  } finally {
    downloadLoading.value = false;
  }
}
</script>

<template>
  <el-dialog
    :model-value="visible"
    title="新增客户"
    width="700px"
    @close="handleClose"
  >
    <el-tabs v-model="activeTab">
      <el-tab-pane v-if="props.canAdd" label="单个添加" name="add">
        <el-form
          ref="formRef"
          :model="formData"
          :rules="formRules"
          label-width="100px"
        >
          <!-- 基本信息 -->
          <div class="section-header">
            <i class="i-ep-user mr-2 text-primary" />
            基本信息
          </div>
          <el-form-item label="客户名称" prop="customerName">
            <el-input
              v-model="formData.customerName"
              placeholder="请输入客户名称"
              prefix-icon="User"
            />
          </el-form-item>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="手机号码" prop="phone">
                <el-input
                  v-model="formData.phone"
                  placeholder="请输入手机号码"
                  prefix-icon="Phone"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="邮箱" prop="email">
                <el-input
                  v-model="formData.email"
                  placeholder="请输入邮箱地址"
                  prefix-icon="Message"
                />
              </el-form-item>
            </el-col>
          </el-row>

          <!-- 地区信息 -->
          <div class="section-header mt-4">
            <i class="i-ep-location mr-2 text-primary" />
            地区信息
          </div>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="国家" prop="country">
                <el-select
                  v-model="formData.country"
                  placeholder="请选择国家"
                  class="w-full"
                  filterable
                >
                  <el-option
                    v-for="country in countryOptions"
                    :key="country.value"
                    :label="country.label"
                    :value="country.value"
                  />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="城市" prop="city">
                <el-select
                  v-model="formData.city"
                  placeholder="请选择城市"
                  class="w-full"
                  filterable
                  :disabled="!cityOptions.length"
                >
                  <el-option
                    v-for="city in cityOptions"
                    :key="city.code || city.name"
                    :label="city.name || city.enName || city.code"
                    :value="city.name || city.enName || city.code"
                  />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>
          <el-form-item label="语言" prop="language">
            <el-select
              v-model="formData.language"
              placeholder="请选择语言"
              class="w-full"
            >
              <el-option
                v-for="language in filterOptions.languages"
                :key="language.value"
                :label="language.label"
                :value="language.value"
              />
            </el-select>
          </el-form-item>

          <!-- 其他信息 -->
          <div class="section-header mt-4">
            <i class="i-ep-info-filled mr-2 text-primary" />
            其他信息
          </div>
          <!-- <el-form-item label="客户等级" prop="customerLevel">
            <el-select
              v-model="formData.customerLevel"
              placeholder="请选择客户等级"
              class="w-full"
            >
              <el-option label="普通" value="Normal" />
              <el-option label="VIP" value="VIP" />
              <el-option label="重要" value="Important" />
            </el-select>
          </el-form-item> -->
          <el-form-item label="来源渠道" prop="sourceChannel">
            <el-select
              v-model="formData.sourceChannel"
              placeholder="请选择来源渠道"
              class="w-full"
            >
              <el-option
                v-for="channel in filterOptions.channels"
                :key="channel.value"
                :label="channel.label"
                :value="channel.value"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="备注" prop="remark">
            <el-input
              v-model="formData.remark"
              type="textarea"
              :rows="3"
              placeholder="请输入备注信息"
            />
          </el-form-item>
        </el-form>
      </el-tab-pane>

      <el-tab-pane v-if="props.canImport" label="导入" name="import">
        <div class="import-container p-4">
          <div class="mb-4 flex items-center justify-between">
            <div class="text-sm text-gray-500">
              仅支持 CSV，格式：姓名,手机,邮箱
            </div>
            <el-button
              type="primary"
              link
              :loading="downloadLoading"
              @click="handleDownloadTemplate"
            >
              下载模板
            </el-button>
          </div>
          <div
            class="upload-area border-2 border-dashed border-gray-300 rounded-lg p-8 text-center"
          >
            <input
              id="file-upload"
              type="file"
              accept=".csv"
              class="hidden"
              @change="handleFileChange"
            />
            <label for="file-upload" class="cursor-pointer">
              <div class="flex flex-col items-center">
                <IconifyIconOffline
                  :icon="Upload"
                  class="text-4xl text-gray-400 mb-2"
                />
                <div class="text-sm text-gray-600">
                  <span class="text-primary">选择文件</span>
                </div>
                <div class="text-xs text-gray-400 mt-2">
                  仅支持 CSV 文件，每行一个客户，格式：姓名,手机,邮箱
                  (用逗号分隔)
                </div>
              </div>
            </label>
            <div v-if="uploadFile" class="mt-4 text-sm text-gray-700">
              已选择: {{ uploadFile.name }}
            </div>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>

    <template #footer>
      <el-button @click="handleClose">关闭</el-button>
      <el-button
        v-if="activeTab === 'add'"
        type="primary"
        :loading="loading"
        @click="handleSubmit"
      >
        确定
      </el-button>
      <el-button
        v-if="activeTab === 'import' && props.canImport"
        type="primary"
        :loading="loading"
        @click="handleImport"
      >
        导入
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.section-header {
  display: flex;
  align-items: center;
  padding-bottom: 8px;
  margin-bottom: 16px;
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.upload-area {
  transition: all 0.3s;
}

.upload-area:hover {
  background-color: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary);
}

.hidden {
  display: none;
}
</style>
