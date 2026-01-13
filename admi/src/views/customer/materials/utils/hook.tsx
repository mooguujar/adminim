import { ref, reactive, onMounted, computed } from "vue";
import { message } from "@/utils/message";
import {
  getMaterialList,
  deleteMaterial,
  uploadMaterial,
  formatFileSize,
  MaterialType,
  MaterialTypeNames,
  type MaterialDto
} from "@/api/materials";

export const materialTypeTabs = [
  { type: MaterialType.All, name: "全部" },
  { type: MaterialType.Image, name: "图片" },
  { type: MaterialType.File, name: "文件" },
  { type: MaterialType.Video, name: "视频" },
  { type: MaterialType.Other, name: "其他" }
];

export function useMaterials() {
  const keyword = ref("");
  const selectedType = ref<number>(MaterialType.All);
  const materialList = ref<MaterialDto[]>([]);
  const loading = ref(false);
  const loadingMore = ref(false);
  const uploadDialogVisible = ref(false);
  const uploading = ref(false);
  const uploadForm = reactive({
    files: [] as File[],
    materialName: "",
    categoryId: null as number | null,
    productId: ""
  });
  // 上传文件列表
  const uploadFileList = ref<any[]>([]);
  // 上传进度
  const uploadProgress = ref(0);
  const currentUploadIndex = ref(0);
  const totalFiles = ref(0);

  // 分页
  const pagination = reactive({
    pageIndex: 1,
    pageSize: 30,
    total: 0
  });

  // 简单缓存：按类型+关键词缓存已加载的数据，切换回来先用缓存再刷新
  const materialCache = new Map<
    string,
    { list: MaterialDto[]; total: number; pageIndex: number }
  >();
  const cacheKey = computed(() => `${selectedType.value}|${keyword.value.trim()}`);

  const hasMore = computed(() => {
    return materialList.value.length < pagination.total;
  });

  function applyCache() {
    const cached = materialCache.get(cacheKey.value);
    if (cached) {
      materialList.value = [...cached.list];
      pagination.total = cached.total;
      pagination.pageIndex = cached.pageIndex;
    }
  }

  async function fetchMaterials(reset = false) {
    if (reset) {
      pagination.pageIndex = 1;
      materialList.value = [];
      applyCache(); // 先用缓存填充，后续请求刷新
    }

    const isLoadMore = !reset && pagination.pageIndex > 1;
    if (isLoadMore) {
      loadingMore.value = true;
    } else {
      loading.value = true;
    }
    try {
      const params: any = {
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize
      };

      if (selectedType.value !== MaterialType.All) {
        params.materialType = selectedType.value;
      }

      if (keyword.value.trim()) {
        params.keyword = keyword.value.trim();
      }

      const { data } = await getMaterialList(params);

      if (reset) {
        materialList.value = data?.materials || [];
      } else {
        materialList.value = [
          ...materialList.value,
          ...(data?.materials || [])
        ];
      }
      pagination.total = data?.total || 0;
      materialCache.set(cacheKey.value, {
        list: [...materialList.value],
        total: pagination.total,
        pageIndex: pagination.pageIndex
      });
    } catch (error) {
      console.error("获取素材列表失败:", error);
      message("获取素材列表失败", { type: "error" });
    } finally {
      loading.value = false;
      loadingMore.value = false;
    }
  }

  function handleSearch() {
    fetchMaterials(true);
  }

  function handleTypeChange(type: number) {
    selectedType.value = type;
    fetchMaterials(true);
  }

  function loadMore() {
    if (hasMore.value && !loading.value) {
      pagination.pageIndex++;
      fetchMaterials(false);
    }
  }

  async function handleDelete(material: MaterialDto) {
    try {
      await deleteMaterial(material.id);
      message(`已删除素材"${material.materialName}"`, { type: "success" });
      fetchMaterials(true);
    } catch (error) {
      console.error("删除素材失败:", error);
      message("删除素材失败", { type: "error" });
    }
  }

  function openUploadDialog() {
    uploadForm.files = [];
    uploadForm.materialName = "";
    uploadForm.categoryId = null;
    uploadForm.productId = "";
    uploadFileList.value = [];
    uploadProgress.value = 0;
    currentUploadIndex.value = 0;
    totalFiles.value = 0;
    uploadDialogVisible.value = true;
  }

  function closeUploadDialog() {
    uploadDialogVisible.value = false;
  }

  function handleFileChange(file: any, fileList: any[]) {
    uploadForm.files = fileList.map(f => f.raw).filter(Boolean);
    if (uploadForm.files.length === 1 && !uploadForm.materialName) {
      uploadForm.materialName = file.name;
    }
  }

  function handleFileRemove(file: any, fileList: any[]) {
    uploadForm.files = fileList.map(f => f.raw).filter(Boolean);
  }

  async function handleUpload() {
    if (uploadForm.files.length === 0) {
      message("请选择要上传的文件", { type: "warning" });
      return;
    }

    if (!uploadForm.categoryId) {
      message("请选择分类", { type: "warning" });
      return;
    }

    uploading.value = true;
    uploadProgress.value = 0;
    currentUploadIndex.value = 0;
    totalFiles.value = uploadForm.files.length;

    let successCount = 0;
    let failCount = 0;

    try {
      for (let i = 0; i < uploadForm.files.length; i++) {
        currentUploadIndex.value = i + 1;
        const file = uploadForm.files[i];

        try {
          const formData = new FormData();
          formData.append("file", file);

          let fileName = file.name;
          if (uploadForm.materialName && uploadForm.files.length > 1) {
            const ext = file.name.substring(file.name.lastIndexOf("."));
            fileName = `${uploadForm.materialName}_${i + 1}${ext}`;
          } else if (uploadForm.materialName) {
            fileName = uploadForm.materialName;
          }

          formData.append("materialName", fileName);

          if (uploadForm.categoryId) {
            formData.append("categoryId", String(uploadForm.categoryId));
          }
          if (uploadForm.productId) {
            formData.append("productId", uploadForm.productId);
          }

          const onUploadProgress = (progressEvent: any) => {
            if (progressEvent.total) {
              const fileProgress = Math.round(
                (progressEvent.loaded * 100) / progressEvent.total
              );
              uploadProgress.value = Math.round(
                (i * 100 + fileProgress) / uploadForm.files.length
              );
            }
          };

          await uploadMaterial(formData, onUploadProgress);
          successCount++;
        } catch (error) {
          console.error(`上传文件 ${file.name} 失败:`, error);
          failCount++;
        }
      }

      if (failCount === 0) {
        message(`成功上传 ${successCount} 个文件`, { type: "success" });
      } else if (successCount === 0) {
        message("上传失败", { type: "error" });
      } else {
        message(
          `上传完成：成功 ${successCount} 个，失败 ${failCount} 个`,
          { type: "warning" }
        );
      }

      closeUploadDialog();
      fetchMaterials(true);
    } catch (error) {
      console.error("批量上传素材失败:", error);
      message("上传素材失败", { type: "error" });
    } finally {
      uploading.value = false;
      uploadProgress.value = 0;
      currentUploadIndex.value = 0;
      totalFiles.value = 0;
    }
  }

  function getMaterialIcon(material: MaterialDto): string {
    switch (material.materialType) {
      case MaterialType.Image:
        return "image";
      case MaterialType.Video:
        return "video";
      case MaterialType.File:
        return "file";
      default:
        return "other";
    }
  }

  function canPreviewThumbnail(material: MaterialDto): boolean {
    return material.materialType === MaterialType.Image;
  }

  function getMaterialTypeName(type: number): string {
    return MaterialTypeNames[type] || "其他";
  }

  onMounted(() => {
    fetchMaterials(true);
  });

  return {
    keyword,
    selectedType,
    materialList,
    loading,
    loadingMore,
    pagination,
    hasMore,
    uploadDialogVisible,
    uploading,
    uploadProgress,
    uploadForm,
    uploadFileList,
    currentUploadIndex,
    totalFiles,
    fetchMaterials,
    handleSearch,
    handleTypeChange,
    loadMore,
    handleDelete,
    openUploadDialog,
    closeUploadDialog,
    handleFileChange,
    handleFileRemove,
    handleUpload,
    getMaterialIcon,
    canPreviewThumbnail,
    getMaterialTypeName,
    // 工具函数
    formatFileSize,
    materialTypeTabs
  };
}
