<script setup lang="ts">
import { useMaterials } from "./utils/hook";
import { ElMessageBox } from "element-plus";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { computed, ref } from "vue";
import { hasPerms } from "@/utils/auth";

import DeleteIcon from "~icons/ep/delete";
import SearchIcon from "~icons/ep/search";
import PlusIcon from "~icons/ep/plus";
import VideoCameraIcon from "~icons/ep/video-camera";
import DocumentIcon from "~icons/ep/document";
import FolderIcon from "~icons/ep/folder";
import CircleClose from "~icons/ep/circle-close";

defineOptions({ name: "CustomerMaterials" });

const props = withDefaults(
  defineProps<{
    showUploadBtn?: boolean;
    selectable?: boolean;
  }>(),
  { showUploadBtn: true, selectable: false }
);

const emit = defineEmits<{
  (e: "select", material: { fileUrl: string; materialType: number; materialName: string }): void;
}>();

const canUpload = computed(() => hasPerms("CUSTOMER_MATERIALS_UPLOAD"));
const canDelete = computed(() => hasPerms("CUSTOMER_MATERIALS_DELETE"));

const videoDialogVisible = ref(false);
const currentVideo = ref<{ fileUrl: string; materialName: string } | null>(null);
const videoError = ref(false);
const listRef = ref<HTMLElement | null>(null);

const handleSelectMaterial = (material: any) => {
  if (props.selectable) {
    emit("select", {
      fileUrl: material.fileUrl,
      materialType: material.materialType,
      materialName: material.materialName
    });
    return;
  }
  // materialType: 1 图片，2 文件，3 视频
  if (material.materialType === 3) {
    currentVideo.value = {
      fileUrl: material.fileUrl,
      materialName: material.materialName
    };
    videoError.value = false;
    videoDialogVisible.value = true;
    return;
  }
  if (material.materialType === 2 && material.fileUrl) {
    window.open(material.fileUrl, "_blank");
  }
};

const closeVideoDialog = () => {
  videoDialogVisible.value = false;
  currentVideo.value = null;
  videoError.value = false;
};

const handleVideoError = () => {
  videoError.value = true;
};

const handleDeleteClick = (event: Event, material: any) => {
  event.stopPropagation();
  confirmDelete(material);
};

const {
  keyword,
  selectedType,
  materialList,
  loading,
  loadingMore,
  hasMore,
  uploadDialogVisible,
  uploading,
  uploadProgress,
  uploadForm,
  uploadFileList,
  currentUploadIndex,
  totalFiles,
  handleSearch,
  handleTypeChange,
  handleDelete,
  loadMore,
  openUploadDialog,
  closeUploadDialog,
  handleFileChange,
  handleFileRemove,
  handleUpload,
  canPreviewThumbnail,
  formatFileSize,
  materialTypeTabs
} = useMaterials();

const handleScroll = (e: Event) => {
  const el = e.target as HTMLElement;
  if (!el || loading.value || loadingMore.value || !hasMore.value) return;
  const nearBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 120;
  if (nearBottom) loadMore();
};

function confirmDelete(material: any) {
  ElMessageBox.confirm(
    `确定要删除素材"${material.materialName}"吗？`,
    "删除确认",
    {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning"
    }
  )
    .then(() => handleDelete(material))
    .catch(() => {});
}
</script>

<template>
  <div class="materials-container">
    <div class="search-header">
      <div class="search-box">
        <el-input
          v-model="keyword"
          placeholder="搜索素材名称"
          clearable
          class="search-input"
          :prefix-icon="useRenderIcon(SearchIcon)"
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        />
      </div>
      <el-button
        v-if="props.showUploadBtn && canUpload"
        type="primary"
        :icon="useRenderIcon(PlusIcon)"
        @click="openUploadDialog"
      >
        上传素材
      </el-button>
    </div>

    <div ref="listRef" class="list-scroll" @scroll.passive="handleScroll">
      <div class="type-tabs">
        <span
          v-for="tab in materialTypeTabs"
          :key="tab.type"
          :class="['type-tab', { active: selectedType === tab.type }]"
          @click="handleTypeChange(tab.type)"
        >
          {{ tab.name }}
        </span>
      </div>

      <div class="materials-list" v-loading="loading">
        <div v-if="materialList.length === 0 && !loading" class="empty-state">
          <el-empty description="暂无素材" />
        </div>

        <div v-else class="materials-grid">
          <div
            v-for="material in materialList"
            :key="material.id"
            class="material-card"
            :class="{ selectable: props.selectable }"
            @click="handleSelectMaterial(material)"
          >
            <div class="preview-area">
              <template v-if="canPreviewThumbnail(material)">
                <el-image
                  :src="material.fileUrl"
                  fit="cover"
                  class="preview-image"
                  :preview-src-list="props.selectable ? [] : [material.fileUrl]"
                  preview-teleported
                  :hide-on-click-modal="true"
                  :lazy="true"
                />
              </template>
              <template v-else-if="material.materialType === 3">
                <div class="preview-icon video-icon" :class="{ clickable: !props.selectable }">
                  <el-icon :size="48"><component :is="VideoCameraIcon" /></el-icon>
                  <div v-if="!props.selectable" class="play-overlay">
                    <el-icon :size="32" class="play-icon"><VideoCameraIcon /></el-icon>
                  </div>
                </div>
              </template>
              <template v-else-if="material.materialType === 2">
                <div class="preview-icon file-icon">
                  <el-icon :size="48"><component :is="DocumentIcon" /></el-icon>
                </div>
              </template>
              <template v-else>
                <div class="preview-icon other-icon">
                  <el-icon :size="48"><component :is="FolderIcon" /></el-icon>
                </div>
              </template>
            </div>

            <div class="material-info">
              <div class="material-name" :title="material.materialName">
                {{ material.materialName }}
              </div>
              <div class="material-size">
                {{ formatFileSize(material.fileSize) }}
              </div>
            </div>

            <div class="material-actions" @click.stop>
              <el-button
                v-if="canDelete"
                link
                type="danger"
                :icon="useRenderIcon(DeleteIcon)"
                @click="handleDeleteClick($event, material)"
              />
            </div>
          </div>

          <div v-if="hasMore" class="load-more">
            <el-button :loading="loadingMore" plain @click="loadMore">
              {{ loadingMore ? "加载中..." : "加载更多" }}
            </el-button>
          </div>
        </div>
      </div>
    </div>

    <el-dialog
      v-model="uploadDialogVisible"
      title="上传素材"
      width="500px"
      :close-on-click-modal="false"
      @close="closeUploadDialog"
    >
      <el-form label-width="80px" label-position="left">
        <el-form-item label="选择文件">
          <el-upload
            v-model:file-list="uploadFileList"
            class="upload-area"
            drag
            :auto-upload="false"
            :limit="10"
            :multiple="true"
            accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.rar"
            @change="handleFileChange"
            @remove="handleFileRemove"
          >
            <el-icon class="el-icon--upload"><component :is="PlusIcon" /></el-icon>
            <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
            <template #tip>
              <div class="el-upload__tip">支持图片、视频、文档等格式</div>
            </template>
          </el-upload>
        </el-form-item>
        <el-form-item label="素材名称">
          <el-input
            v-model="uploadForm.materialName"
            placeholder="请输入素材名称前缀（可选，多文件时自动编号）"
            clearable
          />
        </el-form-item>
        <el-form-item label="分类" required>
          <el-select v-model="uploadForm.categoryId" placeholder="请选择分类" class="w-full">
            <el-option
              v-for="tab in materialTypeTabs.filter(t => t.type !== 0)"
              :key="tab.type"
              :label="tab.name"
              :value="tab.type"
            />
          </el-select>
        </el-form-item>
        <el-form-item v-if="uploading" label="上传进度">
          <div class="upload-progress-info">
            <span>正在上传第 {{ currentUploadIndex }} / {{ totalFiles }} 个文件</span>
          </div>
          <el-progress
            :percentage="uploadProgress"
            :status="uploadProgress === 100 ? 'success' : undefined"
            :stroke-width="12"
            striped
            striped-flow
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :disabled="uploading" @click="closeUploadDialog">取消</el-button>
        <el-button type="primary" :loading="uploading" @click="handleUpload">
          {{ uploading ? `上传中 ${uploadProgress}%` : "确定上传" }}
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="videoDialogVisible"
      :title="currentVideo?.materialName || '视频播放'"
      width="800px"
      top="10vh"
      @close="closeVideoDialog"
    >
      <div v-if="currentVideo" class="video-player-container">
        <template v-if="videoError">
          <div class="video-error">
            <el-icon class="error-icon" :size="48"><CircleClose /></el-icon>
            <div class="error-text">视频无法播放</div>
            <div class="error-desc">视频地址无效或格式不支持</div>
          </div>
        </template>
        <video
          v-else
          :src="currentVideo.fileUrl"
          controls
          preload="metadata"
          class="video-player"
          @error="handleVideoError"
        >
          您的浏览器不支持视频播放
        </video>
      </div>
    </el-dialog>
  </div>
</template>

<style scoped lang="scss">
.materials-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 20px;
  background: #fff;
}

.search-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;

  .search-box {
    flex: 1;
    max-width: 360px;

    .search-input {
      width: 100%;

      :deep(.el-input__wrapper) {
        background: #fff;
        border-radius: 20px;
        box-shadow: 0 1px 4px rgb(0 0 0 / 5%);
      }
    }
  }
}

.list-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 12px;
  padding: 0 16px 12px;
  background: #fff;
  display: flex;
  flex-direction: column;
  scroll-behavior: smooth;
}

.type-tabs {
  position: sticky;
  top: 0;
  z-index: 5;
  display: flex;
  gap: 24px;
  padding: 12px 0 10px;
  margin-bottom: 8px;
  background: #fff;
  border-bottom: 1px solid var(--el-border-color-light);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.03);

  .type-tab {
    position: relative;
    padding: 6px 0 10px;
    font-size: 14px;
    color: var(--el-text-color-regular);
    cursor: pointer;
    transition: all 0.2s ease;

    &:hover {
      color: var(--el-color-primary);
    }

    &.active {
      font-weight: 600;
      color: var(--el-color-primary);

      &::after {
        position: absolute;
        right: 0;
        bottom: 0;
        left: 0;
        height: 2px;
        content: "";
        background: var(--el-color-primary);
        border-radius: 1px;
      }
    }
  }
}

.materials-list {
  flex: 1;
  min-height: 200px;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 300px;
}

.materials-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
}

.load-more {
  grid-column: 1 / -1;
  display: flex;
  justify-content: center;
  padding: 12px 0 4px;
}

.material-card {
  overflow: hidden;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 1px 4px rgb(0 0 0 / 6%);
  transition: all 0.2s ease;

  &:hover {
    box-shadow: 0 4px 12px rgb(0 0 0 / 10%);
    transform: translateY(-1px);
  }

  &.selectable {
    border: 1px dashed var(--el-border-color);
    cursor: pointer;

    &:hover {
      border-color: var(--el-color-primary);
    }
  }

  .preview-area {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 200px;
    overflow: hidden;
    background: linear-gradient(135deg, #f8fafc, #eef2f7);

    .preview-image {
      width: 100%;
      height: 100%;
    }

    .preview-icon {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 80px;
      height: 80px;
      border-radius: 12px;

      &.video-icon {
        color: #fff;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);

        &.clickable {
          cursor: pointer;
          transition: transform 0.2s;

          &:hover {
            transform: scale(1.02);
          }
        }

        .play-overlay {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0, 0, 0, 0.35);
          border-radius: 12px;
          opacity: 0;
          transition: opacity 0.2s;
        }

        &:hover .play-overlay {
          opacity: 1;
        }
      }

      &.file-icon {
        color: #fff;
        background: linear-gradient(135deg, #36cfc9 0%, #13c2c2 100%);
      }

      &.other-icon {
        color: #fff;
        background: linear-gradient(135deg, #ff9a9e 0%, #fad0c4 99%, #fad0c4 100%);
      }
    }
  }

  .material-info {
    padding: 10px 12px 6px;

    .material-name {
      font-size: 14px;
      font-weight: 600;
      color: var(--el-text-color-primary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .material-size {
      margin-top: 4px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  .material-actions {
    display: flex;
    justify-content: flex-end;
    padding: 0 8px 8px;
  }
}

.upload-area {
  width: 100%;
}

.video-player-container {
  position: relative;
  width: 100%;
  max-height: 700px;
  overflow: hidden;
}

.video-player {
  width: 100%;
  max-height: 680px;
  border-radius: 8px;
  background: #000;
  object-fit: contain;
}

.video-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 240px;
  background: #f8f9fb;
  border-radius: 8px;
  color: var(--el-text-color-regular);

  .error-icon {
    color: #f56c6c;
    margin-bottom: 12px;
  }

  .error-text {
    font-size: 16px;
    font-weight: 600;
  }

  .error-desc {
    margin-top: 6px;
    color: var(--el-text-color-secondary);
  }
}
</style>
