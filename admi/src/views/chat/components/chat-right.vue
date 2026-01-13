<script setup lang="ts">
import { ref, watch } from "vue";
import { ElMessageBox } from "element-plus";
import { message } from "@/utils/message";
import {
  Edit,
  User,
  Message,
  Location,
  Iphone,
  Link,
  Tickets,
  CollectionTag,
  CircleCheckFilled,
  CircleClose,
  Check,
  Close,
  Switch,
  Plus
} from "@element-plus/icons-vue";
import {
  updateCustomerTags as updateCustomerTagsApi,
  updateSessionTags as updateSessionTagsApi,
  getAllTags
} from "@/api/im";
import {
  updateCustomerRemark,
  archiveSession,
  getSessionCustomerDetail,
  updateCustomerBasic,
  transferSession,
  getOnlineAgents,
  getCustomerTags
} from "@/api/customer";
import { isEmail } from "@pureadmin/utils";
defineOptions({ name: "ChatRight" });
const chatRight = ref(null);
const props = defineProps<{ sessionId?: number; userOnline?: boolean }>();

const customer = ref({
  name: "",
  status: "",
  customerId: undefined as number | undefined,
  email: "",
  city: "",
  device: "",
  website: "",
  stats: { orders: 0, refunds: 0 },
  tags: [] as any[], // 客户标签
  sessionTags: [] as any[], // 会话标签
  remark: ""
});

const currentAgent = ref({
  id: null as number | null,
  name: "",
  status: 0
});

const tagDialogVisible = ref(false);
const remarkDialogVisible = ref(false);
const transferDialogVisible = ref(false);
const onlineAgents = ref<Array<{ id: number; name: string }>>([]);
const selectedAgentId = ref<number | null>(null);
const transferring = ref(false);
const emit = defineEmits<{
  (e: "endChat", data: { clientId: number; sessionId: number; userName: string }): void;
  (e: "updateUserName", userName: string): void;
  (e: "updateUserStatus", isOnline: boolean): void;
}>();
const tagOptions = ref<any[]>([]);
const selectedTags = ref<any[]>([]);
const currentTagCategory = ref<"VISITOR" | "SESSION">("VISITOR");

function openTagDialog(category: "VISITOR" | "SESSION") {
  currentTagCategory.value = category;
  tagDialogVisible.value = true;
  getAllTags({ category }).then(res => {
    if (res.success) {
      const rawList: any[] = (res.data as any)?.tags || (res.data as any)?.sourceTags || [];
      
      if (category === "VISITOR") {
        tagOptions.value = rawList;
        const currentIds = (customer.value.tags || []).map((t: any) => t.id);
        selectedTags.value = rawList
          .filter((t: any) => currentIds.includes(t.id))
          .map((t: any) => t.id);
      } else {
        if (rawList.length > 0 && typeof rawList[0] === 'string') {
          tagOptions.value = rawList.map((t: string) => ({
            id: t, 
            tagName: t,
            tagColor: '' 
          }));
        } else {
          tagOptions.value = rawList;
        }
        const currentNames = (customer.value.sessionTags || []);
        selectedTags.value = tagOptions.value
          .filter((t: any) => currentNames.includes(t.tagName))
          .map((t: any) => t.id); 
      }
    }
  });
}

function toggleTag(tagId: any) {
  const index = selectedTags.value.indexOf(tagId);
  if (index > -1) {
    selectedTags.value.splice(index, 1);
  } else {
    selectedTags.value.push(tagId);
  }
}

function confirmTags() {
  const cid = customer.value.customerId as number;
  const sid = props.sessionId as number;
  const selectedIds = [...selectedTags.value];
  const toKey = (v: any) => String(v);
  const selectedSet = new Set(selectedIds.map(toKey));

  if (currentTagCategory.value === "SESSION") {
    const newSessionTags = tagOptions.value
      .filter(opt => selectedSet.has(toKey(opt.id)))
      .map(opt => opt.tagName || opt)
      .filter(Boolean);
    updateSessionTagsApi({ sessionId: sid, tagIds: selectedIds as number[] }).then(() => {
      customer.value.sessionTags = newSessionTags;
      message("会话标签已更新", { type: "success" });
      tagDialogVisible.value = false;
    });
  } else {
    const tagIds = selectedIds as number[];
    const newTags = tagOptions.value.filter(opt =>
      selectedSet.has(toKey(opt.id))
    );
    updateCustomerTagsApi({ customerId: cid, tagIds }).then(() => {
      customer.value.tags = newTags;
      message("客户标签已更新", { type: "success" });
      tagDialogVisible.value = false;
    });
  }
}

function loadCustomerBySession() {
  const sid = props.sessionId as number;
  if (!sid) return;

  editing.value = { name: false, email: false };
  draft.value = { name: "", email: "" };

  // 先清空或重置
  customer.value = {
    ...customer.value,
    tags: [],
    sessionTags: []
  };

  getSessionCustomerDetail(sid).then((res: any) => {
    if (!res?.success || !res.data) return;
    const d = res.data as any;
    customer.value = {
      ...customer.value,
      customerId: d.customerId ?? d.id,
      name: d.customerName,
      email: d.email,
      city: d.city || "",
      device: d.device || "",
      stats: { orders: Array.isArray(d.orders) ? d.orders.length : 0, refunds: 0 },
      tags: d.customerTags || [],
      sessionTags: Array.isArray(d.sessionTags)
        ? d.sessionTags.map((t: any) => t?.tagName || t).filter(Boolean)
        : [],
      remark: d.remark || "",
      status: d.isOnline ? "在线" : "离线"
    };
    currentAgent.value = {
      id: d.ownerUserId || null,
      name: d.ownerName || "未分配",
      status: (d.ownerOnlineStatus as any) || 0
    };
    if (typeof d.isOnline === "boolean") {
      emit("updateUserStatus", d.isOnline);
    }
  });
}

const remarkText = ref("");
function openRemarkDialog() {
  remarkText.value = customer.value.remark || "";
  remarkDialogVisible.value = true;
}
function confirmRemark() {
  const cid = customer.value.customerId as number;
  updateCustomerRemark(cid, { remark: remarkText.value })
    .then(() => {
      customer.value.remark = remarkText.value;
      message("备注已更新", { type: "success" });
    })
    .finally(() => (remarkDialogVisible.value = false));
}

function confirmEndSession() {
  ElMessageBox.confirm("确定要结束当前会话吗？", "确认结束会话", {
    type: "warning",
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    center: false,
    customClass: "end-session-confirm"
  })
    .then(() => {
      const sid = props.sessionId as number;
      if (!sid) {
        message("缺少会话ID", { type: "warning" });
        return;
      }
      archiveSession(sid, { sessionId: sid, action: "archive" })
        .then(res => {
          if (res?.code === 200 || res?.success) {
            message("会话已结束", { type: "success" });
            emit("endChat", {
              clientId: 0,
              sessionId: 0,
              userName: ""
            });
          } else {
            message(res?.message || "结束会话失败", {
              type: "warning"
            });
          }
        })
        .catch(() => {
          message("结束会话失败", { type: "error" });
        });
    })
    .catch(() => {});
}

const editing = ref({ name: false, email: false });
const draft = ref({ name: "", email: "" });
function startInline(field: "name" | "email") {
  draft.value[field] = String((customer.value as any)[field] ?? "");
  editing.value = { name: false, email: false };
  (editing.value as any)[field] = true;
}
function saveInline(field: "name" | "email") {
  const cid = customer.value.customerId as number;
  const payload: any = { id: cid };
  if (field === "name") payload.customerName = draft.value[field];
  if (field === "email") {
    const email = draft.value[field].trim();
    if (email && !isEmail(email)) {
      message("请输入正确的邮箱格式", { type: "warning" });
      return;
    }
    payload.email = email;
  }
  updateCustomerBasic(cid, payload)
    .then(() => {
      (customer.value as any)[field] = draft.value[field];
      message("已更新", { type: "success" });
      // 如果更新的是名字，通知父组件更新
      if (field === "name") {
        emit("updateUserName", draft.value[field]);
      }
    })
    .finally(() => {
      (editing.value as any)[field] = false;
    });
}

const tagPalette = [
  { bg: "#e6f4ff", color: "#1677ff", border: "#91caff" },
  { bg: "#f6ffed", color: "#389e0d", border: "#b7eb8f" },
  { bg: "#fff7e6", color: "#d48806", border: "#ffd591" },
  { bg: "#f5e8ff", color: "#722ed1", border: "#d3adf7" },
  { bg: "#fff0f6", color: "#eb2f96", border: "#ffadd2" },
  { bg: "#e6fffb", color: "#13c2c2", border: "#87e8de" },
  { bg: "#fff1f0", color: "#f5222d", border: "#ffa39e" }
];

function getTagStyle(tag: string) {
  let h = 0;
  for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) >>> 0;
  const c = tagPalette[h % tagPalette.length];
  return {
    backgroundColor: c.bg,
    color: c.color,
    borderColor: c.border
  } as Record<string, string>;
}

watch(
  () => props.userOnline,
  newVal => {
    if (typeof newVal === "boolean") {
      customer.value.status = newVal ? "在线" : "离线";
    }
  }
);

async function openTransferDialog() {
  transferDialogVisible.value = true;
  selectedAgentId.value = null;
  try {
    const res = await getOnlineAgents();
    if (res.success && Array.isArray(res.data)) {
      onlineAgents.value = res.data.filter(
        (agent: any) => agent.id !== currentAgent.value.id
      );
    } else {
      onlineAgents.value = [];
    }
  } catch (error: any) {
    message(error?.message || "获取在线客服列表失败", { type: "error" });
    onlineAgents.value = [];
  }
}

async function confirmTransfer() {
  if (!selectedAgentId.value) {
    message("请选择目标客服", { type: "warning" });
    return;
  }
  const sid = props.sessionId as number;
  if (!sid) {
    message("缺少会话ID", { type: "warning" });
    return;
  }

  transferring.value = true;
  try {
    const res = await transferSession(sid, {
      targetUserId: selectedAgentId.value
    });
    if (res.success) {
      message("转交成功", { type: "success" });
      transferDialogVisible.value = false;
      const targetAgent = onlineAgents.value.find(
        (a: any) => a.id === selectedAgentId.value
      );
      if (targetAgent) {
        currentAgent.value = {
          id: targetAgent.id,
          name: targetAgent.name,
          status: "在线" as unknown as number
        };
      }
    } else {
      message(res.message || "转交失败", { type: "error" });
    }
  } catch (error: any) {
    message(error?.message || "转交失败", { type: "error" });
  } finally {
    transferring.value = false;
  }
}

loadCustomerBySession();
watch(
  () => props.sessionId,
  () => {
    loadCustomerBySession();
  }
);
</script>

<template>
  <div ref="chatRight" class="chat-right">
    <template v-if="props.sessionId">
      <div class="panel">
        <div class="profile">
          <div class="name-row">
            <span v-if="!editing.name" class="name">{{ customer.name }}</span>
            <template v-else>
              <el-input
                v-model="draft.name"
                class="inline-input"
                size="small"
              />
              <div class="edit-actions">
                <el-icon class="check" @click="saveInline('name')"
                  ><Check
                /></el-icon>
                <el-icon class="close" @click="editing.name = false"
                  ><Close
                /></el-icon>
              </div>
            </template>
            <el-icon
              v-if="!editing.name"
              class="edit"
              @click="startInline('name')"
              ><Edit
            /></el-icon>
          </div>
          <div
            class="status"
            :class="customer.status === '在线' ? 'online' : 'offline'"
          >
            <el-icon v-if="customer.status === '在线'" class="icon"
              ><CircleCheckFilled
            /></el-icon>
            <el-icon v-else class="icon"><CircleClose /></el-icon>
            <span class="text">{{ customer.status }}</span>
          </div>
        </div>

        <div class="section">
          <div class="section-title">客户信息</div>
          <div class="info-list">
            <div class="info-item">
              <el-icon><User /></el-icon>
              <span class="label">ID</span>
              <span class="value">{{ customer.customerId }}</span>
            </div>
            <div class="info-item">
              <el-icon><Message /></el-icon>
              <span class="label">邮箱</span>
              <span v-if="!editing.email" class="value">{{
                customer.email
              }}</span>
              <template v-else>
                <el-input
                  v-model="draft.email"
                  class="inline-input"
                  size="small"
                />
                <div class="edit-actions">
                  <el-icon class="check" @click="saveInline('email')"
                    ><Check
                  /></el-icon>
                  <el-icon class="close" @click="editing.email = false"
                    ><Close
                  /></el-icon>
                </div>
              </template>
              <el-icon
                v-if="!editing.email"
                class="action"
                @click="startInline('email')"
                ><Edit
              /></el-icon>
            </div>
            <!-- <div class="info-item">
              <el-icon><Phone /></el-icon>
              <span class="label">电话</span>
              <span v-if="!editing.phone" class="value">{{
                customer.phone
              }}</span>
              <template v-else>
                <el-input
                  v-model="draft.phone"
                  class="inline-input"
                  size="small"
                />
                <div class="edit-actions">
                  <el-icon class="check" @click="saveInline('phone')"
                    ><Check
                  /></el-icon>
                  <el-icon class="close" @click="editing.phone = false"
                    ><Close
                  /></el-icon>
                </div>
              </template>
              <el-icon
                v-if="!editing.phone"
                class="action"
                @click="startInline('phone')"
                ><Edit
              /></el-icon>
            </div> -->
            <div class="info-item">
              <el-icon><Location /></el-icon>
              <span class="label">所在城市</span>
              <span class="value">{{ customer.city }}</span>
            </div>
            <div class="info-item">
              <el-icon><Iphone /></el-icon>
              <span class="label">设备</span>
              <span class="value">{{ customer.device }}</span>
            </div>
            <div class="info-item">
              <el-icon><Link /></el-icon>
              <span class="label">网站</span>
              <a class="value link" :href="customer.website" target="_blank">{{
                customer.website
              }}</a>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">接待客服信息</div>
          <div class="info-list">
            <div class="info-item agent-name-row">
              <el-icon><User /></el-icon>
              <span class="label1"></span>
              <span class="value ml-[-10px]">{{ currentAgent.name || "未分配" }}</span>
              <span class="reassign-link" @click="openTransferDialog">
                <el-icon><Switch /></el-icon>
                重新分配
              </span>
            </div>
            <div class="info-item agent-status">
              <el-icon><CircleCheckFilled /></el-icon>
              <span class="label">状态</span>
              <span class="value " :class="currentAgent.status ==1 ? 'status-online' : 'offline'">{{ currentAgent.status ==1 ? "在线" :currentAgent.status ==2 ? "隐身" : "离线" }}</span>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">客户统计</div>
          <div class="info-list">
            <div class="info-item">
              <el-icon><Tickets /></el-icon>
              <span class="label">订单数</span>
              <span class="value">{{ customer.stats.orders }}</span>
            </div>
            <div class="info-item">
              <el-icon><Tickets /></el-icon>
              <span class="label">退款数</span>
              <span class="value">{{ customer.stats.refunds }}</span>
            </div>
            <div class="info-item tags-line">
              <el-icon><CollectionTag /></el-icon>
              <span class="label">客户标签</span>
              <div class="value value-tags">
                <template v-if="customer.tags && customer.tags.length">
                  <el-tag
                    v-for="t in customer.tags"
                    :key="t.id || t"
                    size="small"
                    effect="plain"
                    class="pill"
                    :style="getTagStyle(t.tagName || t)"
                    >{{ t.tagName || t }}</el-tag
                  >
                </template>
                <span v-else class="empty">暂无标签</span>
                <el-button
                  link
                  type="primary"
                  size="small"
                  class="ml-2"
                  @click="openTagDialog('VISITOR')"
                >
                  <el-icon><Plus /></el-icon> 添加
                </el-button>
              </div>
            </div>
            <div class="info-item tags-line">
              <el-icon><CollectionTag /></el-icon>
              <span class="label">会话标签</span>
              <div class="value value-tags">
                <template
                  v-if="customer.sessionTags && customer.sessionTags.length"
                >
                  <el-tag
                    v-for="t in customer.sessionTags"
                    :key="t"
                    size="small"
                    effect="plain"
                    class="pill"
                    :style="getTagStyle(t)"
                    >{{ t }}</el-tag
                  >
                </template>
                <span v-else class="empty">暂无标签</span>
                <el-button
                  link
                  type="primary"
                  size="small"
                  class="ml-2"
                  @click="openTagDialog('SESSION')"
                >
                  <el-icon><Plus /></el-icon> 添加
                </el-button>
              </div>
            </div>
          </div>
        </div>

        <div class="actions">
          <el-button class="btn" plain @click="openRemarkDialog">
            <el-icon><Edit /></el-icon>
            添加备注
          </el-button>
          <el-button class="btn danger" plain @click="confirmEndSession">
            <el-icon><CircleClose /></el-icon>
            结束会话
          </el-button>
        </div>
      </div>
      <el-dialog
        v-model="tagDialogVisible"
        :title="currentTagCategory === 'VISITOR' ? '管理客户标签' : '管理会话标签'"
        width="480px"
        align-center
      >
        <div class="tag-dialog">
          <div class="tip">选择要添加的标签（可多选）</div>
          <div class="tag-options">
            <el-check-tag
              v-for="opt in tagOptions"
              :key="opt.id"
              :checked="selectedTags.includes(opt.id)"
              class="tag-chip"
              :style="opt.tagColor ? { color: opt.tagColor, borderColor: opt.tagColor, backgroundColor: '#fff' } : getTagStyle(opt.tagName)"
              @click="toggleTag(opt.id)"
            >
              {{ opt.tagName }}
            </el-check-tag>
          </div>
        </div>
        <template #footer>
          <el-button @click="tagDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmTags">确定</el-button>
        </template>
      </el-dialog>
      <el-dialog
        v-model="remarkDialogVisible"
        title="添加备注"
        width="480px"
        align-center
      >
        <el-input
          v-model="remarkText"
          type="textarea"
          :rows="6"
          placeholder="请输入备注信息..."
        />
        <template #footer>
          <el-button @click="remarkDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmRemark">确定</el-button>
        </template>
      </el-dialog>
      <el-dialog
        v-model="transferDialogVisible"
        title="重新分配客服"
        width="500px"
        :close-on-click-modal="false"
      >
        <div class="transfer-dialog">
          <div class="current-agent">
            <div class="current-label">当前客服</div>
            <div class="current-name">{{ currentAgent.name || "未分配" }}</div>
          </div>
          <el-form label-width="80px" label-position="left">
            <el-form-item label="分配给:" required>
              <el-select
                v-model="selectedAgentId"
                placeholder="请选择客服"
                class="w-full"
                filterable
              >
                <el-option
                  v-for="agent in onlineAgents"
                  :key="agent.id"
                  :label="agent.name"
                  :value="agent.id"
                />
              </el-select>
            </el-form-item>
          </el-form>
          <div class="transfer-tip">
            提示:已排除当前分配的客服,可通过搜索快速查找
          </div>
        </div>
        <template #footer>
          <el-button @click="transferDialogVisible = false">取消</el-button>
          <el-button
            type="primary"
            :loading="transferring"
            @click="confirmTransfer"
          >
            确定
          </el-button>
        </template>
      </el-dialog>
    </template>
    <template v-else>
      <div class="empty-wrap">
        <el-empty description="选择会话查看客户信息" :image-size="80" />
      </div>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.chat-right {
  box-sizing: border-box;
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  width: 100%;
  height: 100%;
  padding: 16px;
  background: #fff;
}

.panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  height: 100%;
  max-width: 360px;
  margin: 0 auto;
  overflow-y: auto;
}

.profile {
  padding: 16px;
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 8px;
}

.name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.name {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.edit {
  color: #909399;
}

.status {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  padding: 4px 10px;
  margin-top: 10px;
  border-radius: 16px;
}

.status.online {
  background: #f6ffed;
  border: 1px solid #e6f4ff;
}

.status.online .icon,
.status.online .text {
  color: #52c41a;
}

.status.offline {
  background: #f5f5f5;
  border: 1px solid #ebeef5;
}

.status.offline .icon,
.status.offline .text {
  color: #909399;
}

.status .text {
  font-size: 13px;
}

.section {
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 8px;
}

.section-title {
  padding: 12px 16px;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  border-bottom: 1px solid #f0f2f5;
}

.info-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 16px 14px;
}

.info-item {
  display: grid;
  grid-template-columns: 20px auto 1fr auto;
  gap: 8px;
  align-items: center;
}

.info-item .label {
  color: #606266;
  white-space: nowrap;
}

.info-item .value {
  overflow: hidden;
  text-overflow: ellipsis;
  color: #303133;
  white-space: nowrap;
}

.value.value-tags {
  overflow: visible;
  white-space: normal;
}

.value-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.pill {
  height: 24px;
  padding: 0 10px;
  margin: 0;
  line-height: 22px;
  border: 1px solid;
  border-radius: 9999px;
}

.info-item .action {
  color: #909399;
}

.link {
  color: #409eff;
  text-decoration: none;
}

.actions {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
}

.btn {
  justify-content: flex-start;
  width: 100%;
  margin-left: 0;
}

.btn :deep(.el-icon) {
  margin-right: 6px;
}

.empty-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

.danger {
  color: #f56c6c;
  border-color: #f56c6c;
}

.inline-input :deep(.el-input__inner) {
  height: 28px;
}

.inline-input {
  width: 100%;
}

.tag-dialog .tip {
  margin-bottom: 12px;
  color: #606266;
}

.tag-options {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.el-check-tag.tag-chip {
  position: relative;
  padding: 6px 14px;
  padding-right: 28px;
  border: 1px solid;
  border-radius: 9999px;
  transition: box-shadow 0.12s ease, border-color 0.12s ease;
}

.el-check-tag.tag-chip.is-checked {
  font-weight: 600;
  border-width: 2px;
  box-shadow:
    0 0 0 2px rgb(64 158 255 / 28%),
    0 6px 14px rgb(0 0 0 / 10%);
}

.el-check-tag.tag-chip.is-checked::after {
  position: absolute;
  right: 6px;
  bottom: 6px;
  width: 16px;
  height: 16px;
  font-size: 12px;
  line-height: 16px;
  color: #fff;
  text-align: center;
  content: "✓";
  background: #52c41a;
  border-radius: 50%;
}

.empty {
  color: #909399;
}

:global(.end-session-confirm .el-message-box__btns) {
  display: flex;
  justify-content: flex-end;
  text-align: right;
}

.edit-actions {
  display: flex;
  gap: 8px;
  align-items: center;
  white-space: nowrap;
}

.edit-actions .el-icon {
  font-size: 20px;
  cursor: pointer;
}

.edit-actions .check {
  color: #67c23a;
}

.edit-actions .check:hover {
  color: #529b2e;
}

.edit-actions .close {
  color: #f56c6c;
}

.edit-actions .close:hover {
  color: #c45656;
}

.name-row .inline-input {
  flex: 1;
  width: auto;
  margin-right: 8px;
}

.agent-name-row {
  display: grid;
  grid-template-columns: 20px auto 1fr auto;
  gap: 8px;
  align-items: center;

  .reassign-link {
    display: flex;
    gap: 4px;
    align-items: center;
    font-size: 14px;
    color: #409eff;
    cursor: pointer;
    white-space: nowrap;

    &:hover {
      opacity: 0.8;
    }
  }
}

.agent-status {
  .status-online {
    color: #67c23a;
  }
}

.transfer-dialog {
  .current-agent {
    padding: 12px;
    margin-bottom: 20px;
    background: #f5f7fa;
    border-radius: 4px;

    .current-label {
      margin-bottom: 8px;
      font-size: 14px;
      color: #606266;
    }

    .current-name {
      font-size: 15px;
      font-weight: 500;
      color: #303133;
    }
  }

  .transfer-tip {
    margin-top: 12px;
    font-size: 12px;
    color: #909399;
  }

  .w-full {
    width: 100%;
  }
}
</style>
