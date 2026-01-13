import dayjs from "dayjs";
import editForm from "../form.vue";
import { handleTree } from "@/utils/tree";
import { message } from "@/utils/message";
import { usePublicHooks } from "../../hooks";
import { transformI18n } from "@/plugins/i18n";
import { addDialog } from "@/components/ReDialog";
import type { FormItemProps } from "../utils/types";
import type { PaginationProps } from "@pureadmin/table";
import { deviceDetection } from "@pureadmin/utils";
import {
  getRoleList,
  createRole,
  updateRole,
  deleteRole,
  getRolePermissions,
  assignRolePermissions
} from "@/api/system";
import { getPermissions } from "@/api/permissions";
import type {
  CreateRoleRequest,
  UpdateRoleRequest,
  DeleteRoleRequest,
  AssignRolePermissionsRequest
} from "@/api/system";
import { type Ref, reactive, ref, onMounted, h, watch, nextTick } from "vue";

export function useRole(treeRef: Ref) {
  const form = reactive({
    roleName: "",
    roleCode: ""
    // status: "" // RoleDto 中没有 status 字段
  });
  const curRow = ref();
  const formRef = ref();
  const dataList = ref([]);
  const treeIds = ref([]);
  const treeData = ref([]);
  const isShow = ref(false);
  const loading = ref(true);
  const isLinkage = ref(false);
  const treeSearchValue = ref();
  const isExpandAll = ref(false);
  const isSelectAll = ref(false);
  usePublicHooks();
  const treeProps = {
    value: "id",
    label: "title",
    children: "children"
  };
  const pagination = reactive<PaginationProps>({
    total: 0,
    pageSize: 10,
    currentPage: 1,
    background: true
  });
  // 数据权限选项值和中文名称映射
  const dataScopeMap: Record<string, string> = {
    ALL: "全部数据权限",
    CUSTOM: "自定义数据权限",
    DEPT: "本部门数据权限",
    DEPT_AND_CHILD: "本部门及以下数据权限",
    SELF: "仅本人数据权限"
  };

  // 获取数据权限中文名称
  const getDataScopeLabel = (value: string | null | undefined): string => {
    if (!value) return "-";
    return dataScopeMap[value] || value;
  };

  const columns: TableColumnList = [
    {
      label: "角色编号",
      prop: "id"
    },
    {
      label: "角色名称",
      prop: "roleName"
    },
    {
      label: "角色标识",
      prop: "roleCode"
    },
    {
      label: "数据权限",
      prop: "dataScope",
      minWidth: 140,
      formatter: ({ dataScope }) => getDataScopeLabel(dataScope)
    },
    // RoleDto 中没有 status 字段，暂时注释掉
    // {
    //   label: "状态",
    //   cellRenderer: scope => (
    //     <el-switch
    //       size={scope.props.size === "small" ? "small" : "default"}
    //       loading={switchLoadMap.value[scope.index]?.loading}
    //       v-model={scope.row.status}
    //       active-value={1}
    //       inactive-value={0}
    //       active-text="已启用"
    //       inactive-text="已停用"
    //       inline-prompt
    //       style={switchStyle.value}
    //       onChange={() => onChange(scope as any)}
    //     />
    //   ),
    //   minWidth: 90
    // },
    {
      label: "备注",
      prop: "roleDesc",
      minWidth: 160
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
      width: 210,
      slot: "operation"
    }
  ];
  // const buttonClass = computed(() => {
  //   return [
  //     "h-[20px]!",
  //     "reset-margin",
  //     "text-gray-500!",
  //     "dark:text-white!",
  //     "dark:hover:text-primary!"
  //   ];
  // });

  const allDataList = ref([]);

  async function handleDelete(row) {
    try {
      const deleteRequest: DeleteRoleRequest = { id: row.id };
      const response = await deleteRole(deleteRequest.id);
      if (response.success) {
        message(`您删除了角色名称为${row.roleName || row.name}的这条数据`, {
          type: "success"
        });
        onSearch();
      } else {
        message(response.message || "删除失败", { type: "error" });
      }
    } catch (error) {
      console.error("删除角色失败:", error);
      message("删除角色失败", { type: "error" });
    }
  }

  function handleSizeChange(val: number) {
    pagination.pageSize = val;
    pagination.currentPage = 1;
    updatePageData();
  }

  function handleCurrentChange(val: number) {
    pagination.currentPage = val;
    updatePageData();
  }

  function handleSelectionChange(val) {
    console.log("handleSelectionChange", val);
  }

  async function onSearch() {
    loading.value = true;
    try {
      const response = await getRoleList();
      if (response.success && response.data) {
        // 根据 swagger 定义，GET /api/system/roles 返回的是 RoleDto[] 数组
        // 如果需要分页，需要在前端处理或后端提供分页参数
        allDataList.value = response.data;
        pagination.total = response.data.length;
        pagination.currentPage = 1;
        updatePageData();
      }
    } catch (error) {
      console.error("获取角色列表失败:", error);
    } finally {
      setTimeout(() => {
        loading.value = false;
      }, 500);
    }
  }

  /** 更新当前页数据 */
  function updatePageData() {
    const start = (pagination.currentPage - 1) * pagination.pageSize;
    const end = start + pagination.pageSize;
    dataList.value = allDataList.value.slice(start, end);
  }

  const resetForm = formEl => {
    if (!formEl) return;
    formEl.resetFields();
    onSearch();
  };

  function openDialog(title = "新增", row?: FormItemProps | any) {
    addDialog({
      title: `${title}角色`,
      props: {
        formInline: {
          id: row?.id,
          name: row?.roleName ?? row?.name ?? "",
          code: row?.roleCode ?? row?.code ?? "",
          remark: row?.roleDesc ?? row?.remark ?? "",
          dataScope: row?.dataScope ?? ""
        }
      },
      width: "40%",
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
        const curData = options.props.formInline as FormItemProps;
        function chores() {
          message(`您${title}了角色名称为${curData.name}的这条数据`, {
            type: "success"
          });
          done(); // 关闭弹框
          onSearch(); // 刷新表格数据
        }
        FormRef.validate(async valid => {
          if (valid) {
            console.log("curData", curData);
            try {
              if (title === "新增") {
                const createRequest: CreateRoleRequest = {
                  roleName: curData.name,
                  roleCode: curData.code,
                  roleDesc: curData.remark,
                  dataScope: curData.dataScope || null,
                  sort: null
                };
                const response = await createRole(createRequest);
                if (response.success) {
                  chores();
                } else {
                  message(response.message || "创建角色失败", {
                    type: "error"
                  });
                }
              } else {
                if (!row || !row.id) {
                  message("缺少角色ID", { type: "error" });
                  return;
                }
                const updateRequest: UpdateRoleRequest = {
                  id: row.id,
                  roleName: curData.name,
                  roleCode: curData.code,
                  roleDesc: curData.remark,
                  dataScope: curData.dataScope || null,
                  sort: null
                };
                const response = await updateRole(row.id, updateRequest);
                if (response.success) {
                  chores();
                } else {
                  message(response.message || "更新角色失败", {
                    type: "error"
                  });
                }
              }
            } catch (error) {
              console.error("保存角色失败:", error);
              message("保存角色失败", { type: "error" });
            }
          }
        });
      }
    });
  }

  /** 菜单权限 */
  async function handleMenu(row?: any) {
    const { id } = row;
    if (id) {
      curRow.value = row;
      isShow.value = true;

      try {
        // 获取该角色已勾选的权限点ID（权限点树数据已在页面初始化时加载）
        const rolePermissionsResponse = await getRolePermissions(id);
        console.log("角色已勾选权限:", rolePermissionsResponse);

        if (rolePermissionsResponse.success && rolePermissionsResponse.data) {
          // 设置已勾选的权限点
          await nextTick(); // 等待树组件渲染完成
          if (treeRef.value) {
            treeRef.value.setCheckedKeys(rolePermissionsResponse.data);
          }
        }
      } catch (error) {
        console.error("获取角色权限失败:", error);
        message("获取角色权限失败", { type: "error" });
      }
    } else {
      curRow.value = null;
      isShow.value = false;
    }
  }

  /** 高亮当前权限选中行 */
  function rowStyle({ row: { id } }) {
    return {
      cursor: "pointer",
      background: id === curRow.value?.id ? "var(--el-fill-color-light)" : ""
    };
  }

  /** 菜单权限-保存 */
  async function handleSave() {
    const { id, roleName, name } = curRow.value;
    try {
      const checkedKeys = treeRef.value.getCheckedKeys();
      const assignRequest: AssignRolePermissionsRequest = {
        permissionIds: checkedKeys
      };
      const response = await assignRolePermissions(id, assignRequest);
      if (response.success) {
        message(`角色名称为${roleName || name}的菜单权限修改成功`, {
          type: "success"
        });
      } else {
        message(response.message || "保存权限失败", { type: "error" });
      }
    } catch (error) {
      console.error("保存角色权限失败:", error);
      message("保存角色权限失败", { type: "error" });
    }
  }

  /** 数据权限 可自行开发 */
  // function handleDatabase() {}

  const onQueryChanged = (query: string) => {
    treeRef.value!.filter(query);
  };

  const filterMethod = (query: string, node) => {
    return transformI18n(node.title)!.includes(query);
  };

  /** 加载权限点树数据 */
  async function loadPermissionTree() {
    try {
      // 获取所有权限点
      const permissionsResponse = await getPermissions();

      if (permissionsResponse.success && permissionsResponse.data) {
        // 递归处理权限点数据，映射字段并处理树形结构
        function processPermissionTree(permissions: any[]): any[] {
          return permissions.map(item => {
            const processedItem = {
              ...item,
              title: item.permissionName || "", // 映射 permissionName 到 title（treeProps.label 使用的是 title）
              id: item.id,
              parentId: item.parentId
            };

            // 如果有子节点，递归处理
            if (
              item.children &&
              Array.isArray(item.children) &&
              item.children.length > 0
            ) {
              processedItem.children = processPermissionTree(item.children);
            }

            return processedItem;
          });
        }

        // 检查数据是否已经是树形结构（有 children 字段）
        const hasTreeStructure = permissionsResponse.data.some(
          item => item.children && item.children.length > 0
        );

        let treeResult;
        if (hasTreeStructure) {
          // 如果已经是树形结构，直接使用
          treeResult = processPermissionTree(permissionsResponse.data);
        } else {
          // 如果是扁平结构，需要转换为树形结构
          const permissionList = permissionsResponse.data.map(item => ({
            ...item,
            title: item.permissionName || "",
            id: item.id,
            parentId: item.parentId
          }));
          treeResult = handleTree(permissionList);
        }

        // 设置权限点树数据
        treeData.value = treeResult;

        // 获取所有节点ID（包括子节点）
        function getAllIds(nodes: any[]): number[] {
          const ids: number[] = [];
          nodes.forEach(node => {
            ids.push(node.id);
            if (
              node.children &&
              Array.isArray(node.children) &&
              node.children.length > 0
            ) {
              ids.push(...getAllIds(node.children));
            }
          });
          return ids;
        }
        treeIds.value = getAllIds(treeResult);
      } else {
        console.warn("获取权限点列表失败:", permissionsResponse);
        treeData.value = [];
        treeIds.value = [];
      }
    } catch (error) {
      console.error("加载权限点树失败:", error);
      treeData.value = [];
      treeIds.value = [];
    }
  }

  onMounted(async () => {
    onSearch();
    // 页面初始化时加载权限点树数据
    await loadPermissionTree();
  });

  watch(isExpandAll, val => {
    val
      ? treeRef.value.setExpandedKeys(treeIds.value)
      : treeRef.value.setExpandedKeys([]);
  });

  watch(isSelectAll, val => {
    val
      ? treeRef.value.setCheckedKeys(treeIds.value)
      : treeRef.value.setCheckedKeys([]);
  });

  return {
    form,
    isShow,
    curRow,
    loading,
    columns,
    rowStyle,
    dataList,
    treeData,
    treeProps,
    isLinkage,
    pagination,
    isExpandAll,
    isSelectAll,
    treeSearchValue,
    // buttonClass,
    onSearch,
    resetForm,
    openDialog,
    handleMenu,
    handleSave,
    handleDelete,
    filterMethod,
    transformI18n,
    onQueryChanged,
    // handleDatabase,
    handleSizeChange,
    handleCurrentChange,
    handleSelectionChange
  };
}
