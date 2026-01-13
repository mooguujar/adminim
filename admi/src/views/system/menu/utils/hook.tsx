import editForm from "../form.vue";
import { message } from "@/utils/message";
import {
  getPermissions,
  createPermission,
  updatePermission,
  deletePermission
} from "@/api/permissions";
import { transformI18n } from "@/plugins/i18n";
import { addDialog } from "@/components/ReDialog";
import { reactive, ref, onMounted, h } from "vue";
import { cloneDeep, isAllEmpty, deviceDetection } from "@pureadmin/utils";

export function useMenu() {
  const form = reactive({
    title: ""
  });

  const formRef = ref();
  const dataList = ref([]);
  const loading = ref(true);

  const getMenuType = (type, text = false) => {
    switch (type) {
      case 1:
        return text ? "菜单" : "warning";
      case 2:
        return text ? "按钮" : "danger";
      case 3:
        return text ? "接口" : "info";
    }
  };

  const getStatusType = (type, text = false) => {
    switch (type) {
      case 1:
        return text ? "启用" : "primary";
      case 2:
        return text ? "禁用" : "danger";
    }
  };

  const columns: TableColumnList = [
    {
      label: "权限名称",
      prop: "permissionName",
      align: "left",
      cellRenderer: ({ row }) => (
        <>
          {/* <span class="inline-block mr-1">
            {h(useRenderIcon(row.icon), {
              style: { paddingTop: "1px" }
            })}
          </span> */}

          <span>{transformI18n(row.permissionName)}</span>
        </>
      )
    },
    {
      label: "权限标识",
      prop: "permissionCode"
    },
    {
      label: "权限类型",
      prop: "permissionType",
      width: 100,
      cellRenderer: ({ row, props }) => (
        <el-tag
          size={props.size}
          type={getMenuType(row.permissionType)}
          effect="plain"
        >
          {getMenuType(row.permissionType, true)}
        </el-tag>
      )
    },
    {
      label: "图标",
      prop: "icon"
    },
    {
      label: "路由路径",
      prop: "path"
    },
    {
      label: "组件路径",
      prop: "component"
    },
    {
      label: "排序",
      prop: "sort",
      width: 100
    },
    {
      label: "状态",
      prop: "status",
      width: 100,
      cellRenderer: ({ row, props }) => (
        <el-tag
          size={props.size}
          type={getStatusType(row.status)}
          effect="plain"
        >
          {getStatusType(row.status, true)}
        </el-tag>
      )
    },
    {
      label: "操作",
      fixed: "right",
      width: 210,
      slot: "operation"
    }
  ];

  function handleSelectionChange(val) {
    console.log("handleSelectionChange", val);
  }

  function resetForm(formEl) {
    if (!formEl) return;
    formEl.resetFields();
    onSearch();
  }

  async function onSearch() {
    loading.value = true;
    const { data } = await getPermissions();
    let newData = data ?? [];
    if (!isAllEmpty(form.title)) {
      // 前端搜索菜单名称
      newData = newData.filter(item =>
        transformI18n(item.permissionName).includes(form.title)
      );
    }
    function normalizeTree(list) {
      if (!Array.isArray(list)) return [];
      return list.map(node => ({
        ...node,
        children: normalizeTree(node?.children ?? [])
      }));
    }
    dataList.value = normalizeTree(newData);
    setTimeout(() => {
      loading.value = false;
    }, 500);
  }

  function formatHigherMenuOptions(treeList) {
    if (!Array.isArray(treeList) || !treeList.length) return [];
    const newTreeList = [];
    for (let i = 0; i < treeList.length; i++) {
      const node = treeList[i] || {};
      const filteredChildren = formatHigherMenuOptions(node?.children ?? []);
      const nextNode = {
        ...node,
        permissionName: transformI18n(node.permissionName),
        children: filteredChildren
      };
      if (Number(nextNode.permissionType) === 1) {
        newTreeList.push(nextNode);
      }
    }
    return newTreeList;
  }

  function openDialog(title = "新增", row?: any) {
    console.log('row',  row, );
    addDialog({
      title: `${title}权限`,
      props: {
        formInline: {
          permissionType: row?.permissionType ?? 1,
          higherMenuOptions: formatHigherMenuOptions(cloneDeep(dataList.value)),
          parentId: row?.parentId ?? 0,
          permissionName: row?.permissionName ?? "",
          permissionCode: row?.permissionCode ?? "",
          path: row?.path ?? "",
          component: row?.component ?? "",
          icon: row?.icon ?? "",
          sort: row?.sort ?? 99,
          status: row?.status ?? 1
        }
      },
      width: "45%",
      draggable: true,
      fullscreen: deviceDetection(),
      fullscreenIcon: true,
      closeOnClickModal: false,
      contentRenderer: ({ options }) =>
        h(editForm, {
          ref: formRef,
          formInline: options.props.formInline
        }),
      beforeSure: (done, { options }) => {
        const FormRef = formRef.value.getRef();
        const curData = options.props.formInline as any;
        function chores() {
          message(`操作成功`, { type: "success" });
          done(); // 关闭弹框
          onSearch(); // 刷新表格数据
        }
        FormRef.validate(async valid => {
          if (valid) {
            if (title === "新增") {
              await createPermission({
                parentId: Number(curData.parentId),
                permissionName: curData.permissionName,
                permissionCode: curData.permissionCode,
                permissionType: Number(curData.permissionType),
                icon: curData.icon,
                path: curData.path,
                component: curData.component,
                sort: Number(curData.sort),
                status: Number(curData.status)
              });
              chores();
            } else {
              await updatePermission(Number(row?.id), {
                id: Number(row?.id),
                parentId: Number(curData.parentId),
                permissionName: curData.permissionName,
                permissionCode: curData.permissionCode,
                permissionType: Number(curData.permissionType),
                icon: curData.icon,
                path: curData.path,
                component: curData.component,
                sort: Number(curData.sort),
                status: Number(curData.status)
              });
              chores();
            }
          }
        });
      }
    });
  }

  async function handleDelete(row) {
    try {
      const res = await deletePermission(Number(row.id), {
        id: Number(row.id)
      });
      if (res && res.success) {
        message(`删除成功`, { type: "success" });
        onSearch();
      } else {
        message(res?.message || "删除失败", { type: "error" });
      }
    } catch (error) {
      console.error(error);
      message("删除失败", { type: "error" });
    }
  }

  onMounted(() => {
    onSearch();
  });

  return {
    form,
    loading,
    columns,
    dataList,
    /** 搜索 */
    onSearch,
    /** 重置 */
    resetForm,
    /** 新增、修改菜单 */
    openDialog,
    /** 删除菜单 */
    handleDelete,
    handleSelectionChange
  };
}
