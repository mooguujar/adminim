import dayjs from "dayjs";
import { message } from "@/utils/message";
import { getKeyList } from "@pureadmin/utils";
import { getOperationLogs, type GetOperationLogsRequest } from "@/api/logs";
import { usePublicHooks } from "@/views/system/hooks";
import type { PaginationProps } from "@pureadmin/table";
import { type Ref, reactive, ref } from "vue";

export function useOperationLog(tableRef: Ref) {
  const form = reactive<{
    keyword?: string | null;
    userId?: number | null;
    module?: string | null;
    operationType?: string | null;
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
    module: null,
    operationType: null,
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
      label: "操作类型",
      prop: "operationType",
      minWidth: 120
    },
    {
      label: "操作模块",
      prop: "operationModule",
      minWidth: 140
    },
    {
      label: "操作描述",
      prop: "operationDesc",
      minWidth: 200,
      showOverflowTooltip: true
    },
    {
      label: "请求方法",
      prop: "requestMethod",
      minWidth: 100
    },
    {
      label: "请求URL",
      prop: "requestUrl",
      minWidth: 200,
      showOverflowTooltip: true
    },
    {
      label: "请求参数",
      prop: "requestParams",
      minWidth: 200,
      showOverflowTooltip: true
    },
    {
      label: "响应状态",
      prop: "responseStatus",
      minWidth: 100,
      cellRenderer: ({ row, props }) => (
        <el-tag
          size={props.size}
          type={
            row.responseStatus >= 200 && row.responseStatus < 300
              ? "success"
              : "danger"
          }
        >
          {row.responseStatus}
        </el-tag>
      )
    },
    {
      label: "响应时间(ms)",
      prop: "responseTime",
      minWidth: 120
    },
    {
      label: "IP地址",
      prop: "ip",
      minWidth: 140
    },
    {
      label: "位置",
      prop: "location",
      minWidth: 140
    },
    {
      label: "操作时间",
      prop: "createTime",
      minWidth: 180,
      formatter: ({ createTime }) =>
        createTime ? dayjs(createTime).format("YYYY-MM-DD HH:mm:ss") : "-"
    },
    {
      label: "状态",
      prop: "status",
      minWidth: 100,
      cellRenderer: ({ row, props }) => (
        <el-tag
          size={props.size}
          style={tagStyle.value(row.status === "Success" ? 1 : 0)}
        >
          {row.status === "Success" ? "成功" : "失败"}
        </el-tag>
      )
    },
    {
      label: "错误信息",
      prop: "errorMsg",
      minWidth: 200,
      showOverflowTooltip: true
    },
    {
      label: "设备类型",
      prop: "deviceType",
      minWidth: 120
    },
    {
      label: "时区",
      prop: "timezone",
      minWidth: 120
    }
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
      const params: GetOperationLogsRequest = {
        keyword: form.keyword || null,
        userId: form.userId || null,
        module: form.module || null,
        operationType: form.operationType || null,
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

      const response = await getOperationLogs(params);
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
      console.error("获取操作日志失败:", error);
      message("获取操作日志失败", { type: "error" });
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
