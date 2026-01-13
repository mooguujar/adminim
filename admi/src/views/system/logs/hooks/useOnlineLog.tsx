import dayjs from "dayjs";
import { message } from "@/utils/message";
import { getKeyList } from "@pureadmin/utils";
import { getOnlineLogs, type GetOnlineLogsRequest } from "@/api/logs";
import { usePublicHooks } from "@/views/system/hooks";
import type { PaginationProps } from "@pureadmin/table";
import { type Ref, reactive, ref } from "vue";

export function useOnlineLog(tableRef: Ref) {
  const form = reactive<{
    keyword?: string | null;
    userId?: number | null;
    status?: string | null;
    startTime?: any;
    endTime?: string | null;
    timezone?: string | null;
    ipAddress?: string | null;
    pageIndex: number;
    pageSize: number;
  }>({
    keyword: null,
    userId: null,
    status: null,
    startTime: null,
    endTime: null,
    timezone: null,
    ipAddress: null,
    pageIndex: 1,
    pageSize: 10
  });
  const dataList = ref([]);
  const loading = ref(false);
  const selectedNum = ref(0);
  const { tagStyle } = usePublicHooks();

  const pagination = reactive<PaginationProps>({
    total: 0,
    pageSize: 10,
    currentPage: 1,
    background: true
  });

  const columns: TableColumnList = [
    {
      label: "勾选列",
      type: "selection",
      fixed: "left",
      reserveSelection: true
    },
    {
      label: "序号",
      prop: "id",
      minWidth: 90
    },
    {
      label: "用户ID",
      prop: "userId",
      minWidth: 100
    },
    {
      label: "用户名",
      prop: "username",
      minWidth: 120
    },
    {
      label: "真实姓名",
      prop: "realName",
      minWidth: 120
    },
    {
      label: "登录IP",
      prop: "loginIp",
      minWidth: 140
    },
    {
      label: "登录地点",
      prop: "loginLocation",
      minWidth: 140
    },
    {
      label: "登录时间",
      prop: "loginTime",
      minWidth: 180,
      formatter: ({ loginTime }) =>
        loginTime ? dayjs(loginTime).format("YYYY-MM-DD HH:mm:ss") : "-"
    },
    {
      label: "最后活跃时间",
      prop: "lastActiveTime",
      minWidth: 180,
      formatter: ({ lastActiveTime }) =>
        lastActiveTime
          ? dayjs(lastActiveTime).format("YYYY-MM-DD HH:mm:ss")
          : "-"
    },
    // {
    //   label: "登出时间",
    //   prop: "logoutTime",
    //   minWidth: 180,
    //   formatter: ({ logoutTime }) =>
    //     logoutTime ? dayjs(logoutTime).format("YYYY-MM-DD HH:mm:ss") : "-"
    // },
    {
      label: "在线时长(秒)",
      prop: "duration",
      minWidth: 120,
      formatter: ({ duration }) => {
        if (!duration) return "-";
        const hours = Math.floor(duration / 3600);
        const minutes = Math.floor((duration % 3600) / 60);
        const seconds = duration % 60;
        return `${hours}小时${minutes}分钟${seconds}秒`;
      }
    },
    {
      label: "状态",
      prop: "status",
      minWidth: 100,
      cellRenderer: ({ row, props }) => (
        <el-tag
          size={props.size}
          style={tagStyle.value(row.status === "online" ? 1 : 0)}
        >
          {row.status === "online" ? "在线" : "离线"}
        </el-tag>
      )
    },
    {
      label: "设备类型",
      prop: "deviceType",
      minWidth: 120
    }
    // {
    //   label: "浏览器",
    //   prop: "browser",
    //   minWidth: 120
    // },
    // {
    //   label: "操作系统",
    //   prop: "os",
    //   minWidth: 120
    // },
    // {
    //   label: "时区",
    //   prop: "timezone",
    //   minWidth: 120
    // }
  ];

  function handleSizeChange(val: number) {
    form.pageSize = val;
    pagination.pageSize = val;
    onSearch();
  }

  function handleCurrentChange(val: number) {
    form.pageIndex = val;
    pagination.currentPage = val;
    onSearch();
  }

  /** 当CheckBox选择项发生变化时会触发该事件 */
  function handleSelectionChange(val) {
    selectedNum.value = val.length;
    tableRef.value.setAdaptive();
  }

  /** 取消选择 */
  function onSelectionCancel() {
    selectedNum.value = 0;
    tableRef.value.getTableRef().clearSelection();
  }

  /** 批量删除 */
  function onbatchDel() {
    const curSelected = tableRef.value.getTableRef().getSelectionRows();
    message(`已删除序号为 ${getKeyList(curSelected, "id")} 的数据`, {
      type: "success"
    });
    tableRef.value.getTableRef().clearSelection();
    onSearch();
  }

  /** 清空日志 */
  function clearAll() {
    message("已删除所有日志数据", {
      type: "success"
    });
    onSearch();
  }

  async function onSearch() {
    loading.value = true;
    try {
      const params: GetOnlineLogsRequest = {
        keyword: form.keyword || null,
        userId: form.userId || null,
        status: form.status || null,
        startTime: null,
        endTime: null,
        timezone: form.timezone || null,
        ipAddress: form.ipAddress || null,
        pageIndex: pagination.currentPage,
        pageSize: pagination.pageSize
      };

      // 处理时间范围
      if (
        form.startTime &&
        Array.isArray(form.startTime) &&
        form.startTime.length === 2
      ) {
        params.startTime = dayjs(form.startTime[0]).format(
          "YYYY-MM-DDTHH:mm:ss"
        );
        params.endTime = dayjs(form.startTime[1]).format("YYYY-MM-DDTHH:mm:ss");
      }

      const response = await getOnlineLogs(params);
      if (response?.success && response?.data) {
        dataList.value = response.data.logs || [];
        pagination.total = response.data.total || 0;
        pagination.pageSize = response.data.pageSize || 10;
        pagination.currentPage = response.data.pageIndex || 1;
      } else {
        dataList.value = [];
        pagination.total = 0;
      }
    } catch (error) {
      console.error("获取在线日志失败:", error);
      message("获取在线日志失败", { type: "error" });
      dataList.value = [];
      pagination.total = 0;
    } finally {
      setTimeout(() => {
        loading.value = false;
      }, 500);
    }
  }

  const resetForm = formEl => {
    if (!formEl) return;
    formEl.resetFields();
    form.pageIndex = 1;
    form.pageSize = 10;
    pagination.currentPage = 1;
    pagination.pageSize = 10;
    onSearch();
  };

  // 移除自动加载，由页面组件控制何时加载

  return {
    form,
    loading,
    columns,
    dataList,
    pagination,
    selectedNum,
    onSearch,
    clearAll,
    resetForm,
    onbatchDel,
    handleSizeChange,
    onSelectionCancel,
    handleCurrentChange,
    handleSelectionChange
  };
}
