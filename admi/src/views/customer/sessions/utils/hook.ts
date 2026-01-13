import dayjs from "dayjs";
import { message } from "@/utils/message";
import {
  getSessionManageList,
  getSessionCounts,
  transferSession,
  getOnlineAgents
} from "@/api/customer";
import { getAgentList } from "@/api/system";
import type { PaginationProps } from "@pureadmin/table";
import type { SessionFormProps, SessionStatsProps } from "./types";
import { deviceDetection } from "@pureadmin/utils";
import { type Ref, h, ref, reactive, onMounted, resolveComponent } from "vue";

export function useSession(_tableRef: Ref) {
  // UI form fields (some will be mapped to API params)
  const uiForm = reactive({
    startTime: "",
    endTime: ""
  });

  const form = reactive<SessionFormProps>({
    status: "active",
    agentIds: undefined,
    channelId: undefined,
    orderBy: "lastMessageTime",
    orderDirection: "desc",
    keyword: ""
  });

  const dataList = ref([]);
  const loading = ref(true);
  const activeTab = ref("active");
  const drawerVisible = ref(false);
  const currentRow = ref(null);

  // 分配会话相关状态
  const assignDialogVisible = ref(false);
  const assigningSession = ref<any>(null);
  const onlineAgents = ref<Array<{ id: number; name: string }>>([]);
  const selectedAgentId = ref<number | null>(null);
  const assignLoading = ref(false);

  const stats = ref<SessionStatsProps>({
    totalSessions: 0,
    robotSessions: 0,
    endedSessions: 0,
    activeSessions: 0,
    unassignedSessions: 0
  });

  const pagination = reactive<PaginationProps>({
    total: 0,
    pageSize: 20,
    currentPage: 1,
    background: true
  });

  const ElAvatar = resolveComponent("ElAvatar") as any;
  const ElTag = resolveComponent("ElTag") as any;

  const columns: TableColumnList = [
    {
      label: "会话ID",
      prop: "sessionId",
      minWidth: 110,
      align: "center",
      headerAlign: "center"
    },
    {
      label: "客户",
      prop: "customerName",
      minWidth: 200,
      align: "left",
      headerAlign: "center",
      cellRenderer: ({ row }) =>
        h("div", { class: "flex items-center gap-2 pl-2" }, [
          h(ElAvatar, { size: 32, src: row.customerAvatar || "" }, () =>
            row.customerName?.charAt(0)
          ),
          h("div", { class: "text-left leading-tight" }, [
            h("div", { class: "font-medium" }, row.customerName || "-"),
            h(
              "div",
              { class: "text-xs text-gray-400" },
              row.customerId ? `ID: ${row.customerId}` : ""
            )
          ])
        ])
    },
    {
      label: "接待成员",
      prop: "agentName",
      minWidth: 140,
      align: "center",
      headerAlign: "center",
      cellRenderer: ({ row }) =>
        row.agentName
          ? h(ElTag, { size: "small", effect: "plain" }, () => row.agentName)
          : h("span", { class: "text-gray-400" }, "-")
    },
    {
      label: "来源",
      prop: "channelType",
      minWidth: 120,
      align: "center",
      headerAlign: "center",
      cellRenderer: ({ row }) =>
        row.pluginName || row.channelName
          ? h(
              ElTag,
              { size: "small", effect: "plain" },
              () => row.pluginName || row.channelType
            )
          : h("span", { class: "text-gray-400" }, "-")
    },
    {
      label: "会话标签",
      prop: "tags",
      minWidth: 200,
      align: "center",
      headerAlign: "center",
      cellRenderer: ({ row }) =>
        h(
          "div",
          { class: "flex flex-wrap gap-1 justify-center" },
          row.tags && row.tags.length
            ? row.tags.map(tag =>
                h(
                  ElTag,
                  {
                    key: tag.id || tag.tagName,
                    size: "small",
                    effect: "plain",
                    style: { color: tag.tagColor, borderColor: tag.tagColor }
                  },
                  () => tag.tagName
                )
              )
            : [h("span", { class: "text-gray-400 text-xs" }, "无标签")]
        )
    },
    {
      label: "会话备注",
      prop: "remark",
      minWidth: 160,
      align: "center",
      headerAlign: "center",
      cellRenderer: ({ row }) =>
        row.remark || h("span", { class: "text-gray-400" }, "-")
    },
    {
      label: "创建时间",
      prop: "createTime",
      minWidth: 180,
      align: "center",
      headerAlign: "center",
      cellRenderer: ({ row }) =>
        row.createTime
          ? dayjs(row.createTime).format("YYYY-MM-DD HH:mm:ss")
          : "-"
    },
    {
      label: "最近接待时间",
      prop: "lastAgentTime",
      minWidth: 180,
      align: "center",
      headerAlign: "center",
      cellRenderer: ({ row }) => {
        const time =
          row.lastAgentTime || row.lastMessageTime || row.lastChatTime;
        return time ? dayjs(time).format("YYYY-MM-DD HH:mm:ss") : "-";
      }
    },
    {
      label: "操作",
      fixed: "right",
      width: 160,
      slot: "operation",
      align: "center",
      headerAlign: "center"
    }
  ];

  async function onSearch() {
    loading.value = true;
    try {
      const params: any = {
        status: form.status,
        channelId: form.channelId,
        agentIds: form.agentIds,
        keyword: form.keyword,
        orderBy: form.orderBy,
        orderDirection: form.orderDirection,
        page: pagination.currentPage,
        pageSize: pagination.pageSize
      };

      // Map UI date fields to API parameters
      if (uiForm.startTime) {
        params.createdStartTime = uiForm.startTime;
      }
      if (uiForm.endTime) {
        params.createdEndTime = uiForm.endTime;
      }

      // Load both session list and stats with the same date range
      await Promise.all([
        getSessionManageList(params).then(({ data }) => {
          const resp: any = data || {};
          dataList.value = Array.isArray(resp.items) ? resp.items : [];
          pagination.total = Number(resp.total || 0);
        }),
        
      ]);
    } catch (_error) {
      console.error(_error);
      message("获取会话列表失败", { type: "error" });
    } finally {
      setTimeout(() => {
        loading.value = false;
      }, 500);
    }
  }

  async function loadStats() {
    try {
      const { data } = await getSessionCounts();
      if (data && typeof data === "object" && !Array.isArray(data)) {
        stats.value = {
          totalSessions: data.total || 0,
          activeSessions: data.active || 0,
          endedSessions: data.ended || 0,
          unassignedSessions: data.unassigned || 0,
          robotSessions: 0 // 新接口不返回机器人会话数，设为0
        };
      }
    } catch (error) {
      console.error("获取统计数据失败", error);
    }
  }

  const resetForm = formEl => {
    if (!formEl) return;
    formEl.resetFields();
    form.channelId = undefined;
    form.agentIds = undefined;
    form.orderBy = "lastMessageTime";
    form.orderDirection = "desc";
    form.keyword = "";
    uiForm.startTime = "";
    uiForm.endTime = "";
    onSearch();
  };

  function handleSizeChange(val: number) {
    pagination.pageSize = val;
    onSearch();
  }

  function handleCurrentChange(val: number) {
    pagination.currentPage = val;
    onSearch();
  }

  function handleTabChange(tabName: string) {
    activeTab.value = tabName;
    form.status = tabName;
    pagination.currentPage = 1;
    onSearch();
  }

  function handleViewDetail(row) {
    currentRow.value = row;
    drawerVisible.value = true;
  }

  function handleExportRecord(row) {
    message(`导出会话记录: ${row.id}`, { type: "info" });
  }

  /** 打开分配对话框 */
  async function openAssignDialog(row: any) {
    assigningSession.value = row;
    selectedAgentId.value = null;
    assignDialogVisible.value = true;
    try {
      const res = await getOnlineAgents();
      if (res.success && Array.isArray(res.data)) {
        onlineAgents.value = res.data;
      } else {
        onlineAgents.value = [];
      }
    } catch (error: any) {
      message(error?.message || "获取在线客服列表失败", { type: "error" });
      onlineAgents.value = [];
    }
  }

  /** 确认分配会话 */
  async function confirmAssign() {
    if (!selectedAgentId.value) {
      message("请选择目标客服", { type: "warning" });
      return;
    }
    const sessionId = assigningSession.value?.sessionId;
    if (!sessionId) {
      message("缺少会话ID", { type: "warning" });
      return;
    }

    assignLoading.value = true;
    try {
      const res = await transferSession(sessionId, {
        targetUserId: selectedAgentId.value
      });
      if (res.success) {
        message("分配成功", { type: "success" });
        assignDialogVisible.value = false;
        assigningSession.value = null;
        onSearch(); // 刷新列表
      } else {
        message(res.message || "分配失败", { type: "error" });
      }
    } catch (error: any) {
      message(error?.message || "分配失败", { type: "error" });
    } finally {
      assignLoading.value = false;
    }
  }

  /** 关闭分配对话框 */
  function closeAssignDialog() {
    assignDialogVisible.value = false;
    assigningSession.value = null;
    selectedAgentId.value = null;
  }

  const agentOptions = ref([]);

  async function getAgentOptions() {
    try {
      const { data } = await getAgentList();
      if (Array.isArray(data)) {
        agentOptions.value = data.map((item: any) => ({
          label: item.nickname || item.username || item.name,
          value: item.id
        }));
      }
    } catch (e) {
      console.error(e);
    }
  }

  onMounted(async () => {
    await getAgentOptions();
    await onSearch(); // onSearch now calls loadStats internally
    loadStats()
  });

  return {
    form,
    uiForm,
    loading,
    columns,
    dataList,
    stats,
    activeTab,
    pagination,
    agentOptions,
    deviceDetection,
    drawerVisible,
    currentRow,
    onSearch,
    resetForm,
    handleSizeChange,
    handleCurrentChange,
    handleTabChange,
    handleViewDetail,
    handleExportRecord,
    // 分配会话相关
    assignDialogVisible,
    assigningSession,
    onlineAgents,
    selectedAgentId,
    assignLoading,
    openAssignDialog,
    confirmAssign,
    closeAssignDialog
  };
}
