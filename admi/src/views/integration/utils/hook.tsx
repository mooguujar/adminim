import dayjs from "dayjs";
import editForm from "../form.vue";
import configForm from "../configForm.vue";
import { message } from "@/utils/message";
import { usePublicHooks } from "@/views/system/hooks";
import { addDialog } from "@/components/ReDialog";
import type { FormItemProps } from "./types";
import type { PaginationProps } from "@pureadmin/table";
import { useCopyToClipboard } from "@pureadmin/utils";
import {
  getSimplePluginConfigs,
  createSimplePluginConfig,
  updateSimplePluginConfig,
  deleteSimplePluginConfig,
  getPluginPreview,
  getSimplePluginConfigDetail,
  type SimplePluginConfigUpsertRequest
} from "@/api/integration";
import { type Ref, reactive, ref, onMounted, h } from "vue";

export function useIntegration(_tableRef: Ref) {
  const form = reactive({
    pluginName: "",
    bindType: "",
    status: null as number | null
  });
  const formRef = ref();
  const dataList = ref([]);
  const loading = ref(true);
  usePublicHooks();
  const { copied, update } = useCopyToClipboard();
  const pagination = reactive<PaginationProps>({
    total: 0,
    pageSize: 10,
    currentPage: 1,
    background: true
  });

  const columns: TableColumnList = [
    {
      label: "插件名称",
      prop: "pluginName",
      minWidth: 120
    },
    {
      label: "插件代码",
      prop: "pluginCode",
      minWidth: 120
    },
    {
      label: "站点地址",
      prop: "siteUrl",
      minWidth: 150
    },
    {
      label: "绑定类型",
      prop: "bindType",
      minWidth: 100,
      cellRenderer: scope => (
        <span>
          {scope.row.bindType === "dept" ? "绑定客服部门" : "绑定客服人员"}
        </span>
      )
    },
    {
      label: "状态",
      prop: "status",
      minWidth: 100,
      cellRenderer: scope => (
        <el-tag
          size={scope.props.size === "small" ? "small" : "default"}
          type={scope.row.status === 1 ? "success" : "danger"}
          effect="plain"
        >
          {scope.row.status === 1 ? "已启用" : "已停用"}
        </el-tag>
      )
    },
    {
      label: "创建时间",
      prop: "createTime",
      minWidth: 160,
      formatter: ({ createTime }) =>
        dayjs(createTime).format("YYYY-MM-DD HH:mm:ss")
    },
    {
      label: "操作",
      fixed: "right",
      width: 350,
      slot: "operation"
    }
  ];

  function handlePreview(row) {
    getPluginPreview(row.id)
      .then(res => {
        const html = typeof res === "string" ? res : (res as any)?.data || "";
        const previewWindow = window.open("", "_blank");
        // const width = 1200;
        // const height = 800;
        // const left = (screen.width - width) / 2;
        // const top = (screen.height - height) / 2;
        // const features = `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`;
        // const previewWindow = window.open("", "_blank", features);
        if (previewWindow && html) {
          previewWindow.document.write(html);
          previewWindow.document.close();
        }
      })
      .catch(() => {
        message("预览加载失败", { type: "error" });
      });
  }

  function copyText(text: string) {
    update(text);
    copied.value
      ? message("复制成功", { type: "success" })
      : message("复制失败", { type: "error" });
  }

  function handleCopy(row) {
    const { VITE_PLUGIN_BASE_URL, VITE_API_BASE_URL } = import.meta.env;
    const normalize = (url?: string) => (url || "").trim().replace(/\/+$/, "");
    const gatewayBase = normalize(VITE_API_BASE_URL);
    const scriptText = `<script src="${gatewayBase}/static/plugins/install.js?pluginCode=${row.pluginCode}"></script>`;
    const pluginBaseUrl = normalize(VITE_PLUGIN_BASE_URL);
    const urlText = `${pluginBaseUrl}/${row.pluginCode}`;
    addDialog({
      title: "复制",
      width: "520px",
      closeOnClickModal: true,
      contentRenderer: () => (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            padding: "16px",
            background: "#f8fafc",
            borderRadius: "8px"
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ fontSize: "12px", color: "#909399" }}>安装脚本</div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <el-input modelValue={scriptText} readonly style={{ flex: 1 }} />
              <el-button type="primary" onClick={() => copyText(scriptText)}>
                复制
              </el-button>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ fontSize: "12px", color: "#909399" }}>插件地址</div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <el-input modelValue={urlText} readonly style={{ flex: 1 }} />
              <el-button type="primary" onClick={() => copyText(urlText)}>
                复制
              </el-button>
            </div>
          </div>
        </div>
      )
    });
  }

  function handleConfig(row) {
    getSimplePluginConfigDetail(row.id).then(res => {
	      if (res.success) {
	        const data = res.data;
	        addDialog({
	          title: "配置插件",
	          props: {
	            formInline: {
              id: data.id,
              pluginName: data.pluginName,
              pluginCode: data.pluginCode,
              siteUrl: data.siteUrl,
              bindType: data.bindType,
              deptIds: data.deptIds ?? (data.deptId ? [data.deptId] : []),
              receptionistUserIds: data.receptionistUserIds,
              status: data.status,
              displayName: data.displayName ?? "",
              triggerType: data.triggerType ?? "float",
              position: data.position ?? "right",
	              iconType: data.iconType ?? "default",
	              customIconUrl: data.customIconUrl ?? "",
	              welcomeText: data.welcomeText ?? "",
	              sessionIdleMinutes:
	                (data as any)?.sessionIdleMinutes ??
	                (data as any)?.SessionIdleMinutes ??
	                null,
	              historyDisplay: ((data as any)?.historyDisplay ?? 1) as 0 | 1
	            }
	          },
          width: "40%",
          draggable: true,
          fullscreenIcon: true,
          closeOnClickModal: false,
          contentRenderer: () => h(configForm, { ref: formRef }),
          beforeSure: (done, { options }) => {
            const FormRef = formRef.value.getRef();
            const curData = options.props.formInline as FormItemProps;
            FormRef.validate(valid => {
              if (valid) {
	                const requestData: SimplePluginConfigUpsertRequest = {
                  pluginName: curData.pluginName,
                  siteUrl: curData.siteUrl,
                  bindType: curData.bindType,
                  deptId:
                    curData.deptIds && curData.deptIds.length === 1
                      ? curData.deptIds[0]
                      : null,
                  deptIds:
                    curData.deptIds && curData.deptIds.length
                      ? curData.deptIds
                      : undefined,
                  receptionistUserIds: curData.receptionistUserIds,
                  status: curData.status,
                  displayName: curData.displayName,
                  triggerType: curData.triggerType,
                  position: curData.position,
	                  iconType: curData.iconType,
	                  customIconUrl: curData.customIconUrl,
	                  welcomeText: curData.welcomeText,
	                  sessionIdleMinutes: curData.sessionIdleMinutes,
	                  historyDisplay: curData.historyDisplay as 0 | 1
	                };

                updateSimplePluginConfig(curData.id!, requestData).then(res => {
                  if (res.success) {
                    message("配置成功", { type: "success" });
                    done();
                    onSearch();
                  } else {
                    message(res.message || "配置失败", { type: "error" });
                  }
                });
              }
            });
          }
        });
      }
    });
  }

  function handleDelete(row) {
    deleteSimplePluginConfig(row.id).then(res => {
      if (res.success) {
        message("删除成功", { type: "success" });
        onSearch();
      } else {
        message(res.message || "删除失败", { type: "error" });
      }
    });
  }

  function handleSizeChange(val: number) {
    console.log(`${val} items per page`);
    pagination.pageSize = val;
    onSearch();
  }

  function handleCurrentChange(val: number) {
    console.log(`current page: ${val}`);
    pagination.currentPage = val;
    onSearch();
  }

  function handleSelectionChange(val) {
    console.log("handleSelectionChange", val);
  }

  async function onSearch() {
    loading.value = true;
    try {
      const { data } = await getSimplePluginConfigs({
        pageIndex: pagination.currentPage,
        pageSize: pagination.pageSize,
        ...(form.pluginName && { keyword: form.pluginName }),
        ...(form.bindType && { bindType: form.bindType }),
        ...(form.status !== null && { status: form.status })
      });
      dataList.value = data.items;
      pagination.total = data.total;
    } catch (e) {
      console.error(e);
    } finally {
      loading.value = false;
    }
  }

  const resetForm = formEl => {
    if (!formEl) return;
    formEl.resetFields();
    onSearch();
  };

  function openDialog(title = "新增", row?: FormItemProps) {
    addDialog({
      title: `${title}插件配置`,
      props: {
        formInline: {
          id: row?.id,
          pluginName: row?.pluginName ?? "",
          pluginCode: row?.pluginCode ?? "", // readonly
          siteUrl: row?.siteUrl ?? "",
          bindType: row?.bindType ?? "dept",
          deptIds: row?.deptIds ?? (row?.deptId ? [row.deptId] : []),
          receptionistUserIds: row?.receptionistUserIds ?? [],
          status: row?.status ?? 1
        }
      },
      width: "46%",
      draggable: true,
      fullscreenIcon: true,
      closeOnClickModal: false,
      contentRenderer: () => h(editForm, { ref: formRef }),
      beforeSure: (done, { options }) => {
        const FormRef = formRef.value.getRef();
        const curData = options.props.formInline as FormItemProps;
        FormRef.validate(valid => {
          if (valid) {
            console.log("curData", curData);

            const requestData: SimplePluginConfigUpsertRequest = {
              pluginName: curData.pluginName,
              siteUrl: curData.siteUrl,
              bindType: curData.bindType,
              deptId:
                curData.deptIds && curData.deptIds.length === 1
                  ? curData.deptIds[0]
                  : null,
              deptIds:
                curData.deptIds && curData.deptIds.length
                  ? curData.deptIds
                  : undefined,
              receptionistUserIds:
                curData.receptionistUserIds?.map(id => Number(id)) || [],
              status: curData.status
            };

            // 表单提交
            if (title === "新增") {
              createSimplePluginConfig(requestData).then(res => {
                if (res.success) {
                  message("新增成功", { type: "success" });
                  done(); // 关闭弹框
                  onSearch(); // 刷新表格
                } else {
                  message(res.message || "新增失败", { type: "error" });
                }
              });
            } else {
              updateSimplePluginConfig(curData.id!, requestData).then(res => {
                if (res.success) {
                  message("修改成功", { type: "success" });
                  done(); // 关闭弹框
                  onSearch(); // 刷新表格
                } else {
                  message(res.message || "修改失败", { type: "error" });
                }
              });
            }
          }
        });
      }
    });
  }

  onMounted(() => {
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
    openDialog,
    handlePreview,
    handleCopy,
    handleConfig,
    handleDelete,
    handleSizeChange,
    handleCurrentChange,
    handleSelectionChange
  };
}
