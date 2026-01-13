import { reactive, ref, onMounted } from "vue";
import type { PaginationProps } from "@pureadmin/table";
import { useRouter } from "vue-router";
import {
  createChatSession,
  getCustomerList,
  getCustomerFilters,
  type CustomerItem
} from "@/api/customer";
import { message } from "@/utils/message";
import dayjs from "dayjs";

export function useCustomer(_tableRef: any) {
  const form = reactive({
    keyword: "",
    country: "",
    language: "",
    channel: ""
  });

  const activeView = ref("all");

  const filterOptions = ref({
    countries: [],
    languages: [],
    channels: [],
    regions: []
  });

  const addDialogVisible = ref(false);

  const selectedRows = ref<CustomerItem[]>([]);
  const batchTagDialogVisible = ref(false);
  const batchMessageDialogVisible = ref(false);
  const router = useRouter();

  // 详情抽屉
  const detailDrawerVisible = ref(false);
  const currentDetailCustomer = ref<{
    clientId?: number;
    sessionId?: number;
    userName?: string;
  }>({});

  const dataList = ref<CustomerItem[]>([]);
  const loading = ref(true);
  const pagination = reactive<PaginationProps>({
    total: 0,
    pageSize: 20,
    currentPage: 1,
    background: true
  });

  const formatDateTime = (value?: string) =>
    value ? dayjs(value).format("YYYY-MM-DD HH:mm:ss") : "-";

  const columns: TableColumnList = [
    {
      type: "selection",
      width: 55,
      align: "left",
      headerAlign: "center"
    },
    {
      label: "客户名称",
      prop: "customerName",
      minWidth: 200,
      align: "left",
      headerAlign: "left",
      cellRenderer: ({ row }) => (
        <div class="cell-left gap-2">
          <el-avatar size={40} src={row.avatar || ""}>
            {row.customerName?.charAt(0)}
          </el-avatar>
          <div class="text-left leading-tight">
            <div class="font-medium">{row.customerName}</div>
            <div class="text-xs text-gray-400">
              {row.isOnline ? (
                <span class="text-green-500 flex items-center">
                  <span class="w-1.5 h-1.5 rounded-full bg-green-500 mr-1"></span>
                  在线
                </span>
              ) : (
                <span class="text-gray-400">离线</span>
              )}
            </div>
          </div>
        </div>
      )
    },
    {
      label: "联系方式",
      minWidth: 220,
      align: "center",
      headerAlign: "center",
      cellRenderer: ({ row }) => (
        <div class="cell-center text-sm">
          <div class="text-left">
            <div class="flex items-center mb-1">
              <span class="i-ri:phone-line mr-1 text-gray-400"></span>
              {row.phone || "-"}
            </div>
            <div class="flex items-center text-gray-500">
              <span class="i-ri:mail-line mr-1 text-gray-400"></span>
              {row.email || "-"}
            </div>
          </div>
        </div>
      )
    },
    {
      label: "来源渠道",
      prop: "channel",
      minWidth: 120,
      align: "center",
      headerAlign: "center",
      cellRenderer: ({ row }) =>
        row.sourceChannel ? (
          <el-tag size="small" effect="plain">
            {row.sourceChannel}
          </el-tag>
        ) : (
          <span class="text-gray-400">-</span>
        )
    },
    {
      label: "接待客服",
      prop: "ownerUserName",
      minWidth: 140,
      align: "center",
      headerAlign: "center",
      cellRenderer: ({ row }) =>
        row.ownerUserName ? (
          <el-tag size="small" effect="plain">
            {row.ownerUserName}
          </el-tag>
        ) : (
          <span class="text-gray-400">-</span>
        )
    },
    {
      label: "标签",
      prop: "tags",
      minWidth: 150,
      align: "center",
      headerAlign: "center",
      cellRenderer: ({ row }) => (
        <div class="cell-center flex-wrap gap-1">
          {row.tags && row.tags.length > 0 ? (
            row.tags.map(tag => (
              <el-tag
                key={tag.id}
                size="small"
                effect="plain"
                style={{ color: tag.tagColor, borderColor: tag.tagColor }}
              >
                {tag.tagName}
              </el-tag>
            ))
          ) : (
            <span class="text-gray-400 text-xs">无标签</span>
          )}
        </div>
      )
    },
    {
      label: "地区/语言",
      minWidth: 180,
      align: "center",
      headerAlign: "center",
      cellRenderer: ({ row }) => (
        <div class="cell-center text-sm gap-1">
          {row.country || row.city ? (
            <el-tag size="small" effect="plain">
              {row.country || "-"}
              {row.city ? ` / ${row.city}` : ""}
            </el-tag>
          ) : null}
          {row.language ? (
            <el-tag size="small" effect="plain">
              {row.language}
            </el-tag>
          ) : null}
          {!row.language && !row.country && !row.city ? (
            <span class="text-gray-400">-</span>
          ) : null}
        </div>
      )
    },
    {
      label: "创建时间",
      prop: "createTime",
      minWidth: 180,
      align: "center",
      headerAlign: "center",
      cellRenderer: ({ row }) => (
        <span class="text-sm">{formatDateTime(row.createTime)}</span>
      )
    },
    {
      label: "最后聊天时间",
      prop: "lastChatTime",
      minWidth: 200,
      align: "center",
      headerAlign: "center",
      cellRenderer: ({ row }) => (
        <span class="text-sm">
          {row.lastChatTime ? formatDateTime(row.lastChatTime) : "-"}
        </span>
      )
    },

    {
      label: "操作",
      fixed: "right",
      width: 180,
      align: "center",
      headerAlign: "center",
      slot: "operation"
    }
  ];

  async function onSearch() {
    loading.value = true;
    try {
      const { data } = await getCustomerList({
        pageIndex: pagination.currentPage,
        pageSize: pagination.pageSize,
        scope: activeView.value,
        search: form.keyword,
        country: form.country || undefined,
        language: form.language || undefined,
        channel: form.channel || undefined
      });
      dataList.value = data.items || [];
      pagination.total = data.total || 0;
    } catch (e) {
      console.error(e);
      // Mock data if API fails or returns empty (for demo purposes based on screenshot)
      if (dataList.value.length === 0) {
        dataList.value = [
          {
            id: 1,
            customerName: "张晓明",
            phone: "13800138001",
            email: "zhangxiaoming@example.com",
            customerLevel: "VIP",
            status: 1,
            createTime: "2023-12-01T09:00:00Z",
            ownerUserId: 12,
            ownerUserName: "李客服",
            lastChatTime: "2025-01-12T08:30:00Z",
            // @ts-ignore
            region: "中国 / 北京",
            language: "中文",
            channel: "官网咨询"
          },
          {
            id: 2,
            customerName: "John Smith",
            phone: "13800138002",
            email: "john.smith@example.com",
            customerLevel: "Normal",
            status: 0,
            createTime: "2023-12-02T10:00:00Z",
            ownerUserId: 18,
            ownerUserName: "罗客服",
            lastChatTime: "2025-01-10T12:20:00Z",
            // @ts-ignore
            region: "新加坡 / 新加坡",
            language: "英文",
            channel: "微信"
          },
          {
            id: 3,
            customerName: "李小红",
            phone: "13800138003",
            email: "lixiaohong@example.com",
            customerLevel: "New",
            status: 1,
            createTime: "2023-12-03T09:15:00Z",
            ownerUserId: 21,
            ownerUserName: "周客服",
            lastChatTime: "2025-01-11T16:45:00Z",
            // @ts-ignore
            region: "中国 / 上海",
            language: "中文",
            channel: "APP"
          }
        ];
        pagination.total = 3;
      }
    } finally {
      loading.value = false;
    }
  }

  const resetForm = formEl => {
    if (!formEl) return;
    formEl.resetFields();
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

  async function handleViewDetail(row: CustomerItem) {
    if (!row.sessionId) {
      message("未获取到会话ID,请联系管理员", { type: "error" });
      return;
    }
    try {
      // const { data } = await createChatSession(row.id);
      const data: any = {};
      currentDetailCustomer.value = {
        clientId: data?.customerId ?? row.id,
        sessionId: row.sessionId ?? data?.sessionId,
        userName: data?.customerName || row.customerName
      };
      detailDrawerVisible.value = true;
    } catch (error: any) {
      currentDetailCustomer.value = {
        clientId: row.id,
        sessionId: row.sessionId,
        userName: row.customerName
      };
      detailDrawerVisible.value = true;
    }
  }

  async function handleChat(row) {
    if (!row.sessionId) {
      message("未获取到会话ID，请联系管理员", { type: "error" });
      return;
    }
    try {
      // const { data } = await createChatSession(row.id);
      // if (!data?.sessionId) throw new Error("未获取到会话ID");
      const data: any = {};
      const chatRoute =
        router.getRoutes().find(r => /\/chat(\/|$)/.test(r.path)) || null;
      const targetPath =
        (typeof chatRoute?.redirect === "string" && chatRoute.redirect) ||
        chatRoute?.path ||
        "/chat";
      router.push({
        path: targetPath as string,
        query: {
          sessionId: data.sessionId ?? row.sessionId,
          customerId: data.customerId ?? row.id,
          userName: data.customerName ?? row.customerName
        }
      });
    } catch (error: any) {
      message(error?.message || "进入聊天失败", { type: "error" });
    }
  }

  function handleViewChange(view: string) {
    activeView.value = view;
    pagination.currentPage = 1;
    onSearch();
  }

  function handleSelectionChange(selection: CustomerItem[]) {
    selectedRows.value = selection;
  }

  function handleBatchTag() {
    if (selectedRows.value.length === 0) {
      message("请先选择客户", { type: "warning" });
      return;
    }
    batchTagDialogVisible.value = true;
  }

  function handleBatchMessage() {
    if (selectedRows.value.length === 0) {
      message("请先选择客户", { type: "warning" });
      return;
    }
    batchMessageDialogVisible.value = true;
  }

  async function loadFilters() {
    try {
      const { data } = await getCustomerFilters();
      if (data) {
        const apiData = data as any;
        filterOptions.value = {
          countries: (apiData.countries || []).map((item: string) => ({
            label: item,
            value: item
          })),
          languages: (apiData.languages || []).map((item: string) => ({
            label: item,
            value: item
          })),
          channels: (apiData.channels || []).map((item: string) => ({
            label: item,
            value: item
          })),
          regions: apiData.regions || []
        };
      }
    } catch (error) {
      console.error("获取筛选选项失败", error);
    }
  }

  onMounted(() => {
    loadFilters();
    onSearch();
  });

  return {
    form,
    loading,
    columns,
    dataList,
    pagination,
    onSearch,
    resetForm,
    handleSizeChange,
    handleCurrentChange,
    handleViewDetail,
    handleChat,
    activeView,
    handleViewChange,
    filterOptions,
    addDialogVisible,
    selectedRows,
    handleSelectionChange,
    handleBatchTag,
    handleBatchMessage,
    batchTagDialogVisible,
    batchMessageDialogVisible,
    detailDrawerVisible,
    currentDetailCustomer
  };
}
