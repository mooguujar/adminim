import dayjs from "dayjs";
import { message } from "@/utils/message";
import { getKeyList } from "@pureadmin/utils";
import { getServiceLogs, type GetServiceLogsRequest } from "@/api/logs";
import { usePublicHooks } from "@/views/system/hooks";
import type { PaginationProps } from "@pureadmin/table";
import { type Ref, reactive, ref } from "vue";

export function useServiceLog(tableRef: Ref) {
  const form = reactive<{
    userName?: string | null;
    customerName?: string | null;
    startTime?: any;
    endTime?: string | null;
    pageIndex: number;
    pageSize: number;
  }>({
    userName: null,
    customerName: null,
    startTime: null,
    endTime: null,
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
      label: "ID",
      prop: "id",
      minWidth: 90
    },
    {
      label: "会话ID",
      prop: "sessionId",
      minWidth: 100
    },
    {
      label: "客户名称",
      prop: "customerName",
      minWidth: 120
    },
    {
      label: "动作类型",
      prop: "actionType",
      minWidth: 100,
      cellRenderer: ({ row, props }) => (
        <el-tag size={props.size} type={row.actionType === "assign" ? "primary" : "warning"}>
          {row.actionType === "assign" ? "分配" : row.actionType === "transfer" ? "转接" : row.actionType}
        </el-tag>
      )
    },
    {
      label: "分配方式",
      prop: "assignMode",
      minWidth: 100,
      cellRenderer: ({ row, props }) => (
        row.assignMode ? (
          <el-tag size={props.size} type={row.assignMode === "auto" ? "success" : "info"}>
            {row.assignMode === "auto" ? "自动" : row.assignMode === "manual" ? "手动" : row.assignMode}
          </el-tag>
        ) : "-"
      )
    },
    {
      label: "结果",
      prop: "result",
      minWidth: 100,
      cellRenderer: ({ row, props }) => (
        <el-tag
          size={props.size}
          style={tagStyle.value(row.result === "success" ? 1 : 0)}
        >
          {row.result === "success" ? "成功" : "失败"}
        </el-tag>
      )
    },

    {
      label: "目标客服",
      prop: "toUserName",
      minWidth: 120
    },
    {
      label: "所属部门",
      prop: "deptName",
      minWidth: 120
    },
    {
      label: "原因",
      prop: "reason",
      minWidth: 150,
      showOverflowTooltip: true
    },
    {
      label: "操作人",
      prop: "operatorName",
      minWidth: 120
    },
    {
      label: "源客服",
      prop: "fromUserName",
      minWidth: 120
    },
    {
      label: "创建时间",
      prop: "createTime",
      minWidth: 180,
      formatter: ({ createTime }) =>
        createTime ? dayjs(createTime).format("YYYY-MM-DD HH:mm:ss") : "-"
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
      const params: GetServiceLogsRequest = {
        userName: form.userName || null,
        customerName: form.customerName || null,
        startTime: null,
        endTime: null,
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

      const response = await getServiceLogs(params);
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
      console.error("获取客户分配记录日志失败:", error);
      message("获取客户分配记录日志失败", { type: "error" });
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
    form.startTime = null;
    form.pageIndex = 1;
    form.pageSize = 10;
    pagination.currentPage = 1;
    pagination.pageSize = 10;
    onSearch();
  };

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
