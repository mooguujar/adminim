import "./reset.css";
import dayjs from "dayjs";
import roleForm from "../form/role.vue";
import editForm from "../form/index.vue";
import deptForm from "@/views/system/dept/form.vue";
import { zxcvbn } from "@zxcvbn-ts/core";
import { handleTree } from "@/utils/tree";
import { message } from "@/utils/message";
import { usePublicHooks } from "../../hooks";
import { addDialog } from "@/components/ReDialog";
import type { PaginationProps } from "@pureadmin/table";
import ReCropperPreview from "@/components/ReCropperPreview";
import type { FormItemProps, RoleFormItemProps } from "../utils/types";
import { useUserStoreHook } from "@/store/modules/user";
import {
  getKeyList,
  isAllEmpty,
  deviceDetection
} from "@pureadmin/utils";
import { hasPerms } from "@/utils/auth";
import {
  getRoleIds,
  getDeptList,
  getUserList,
  getUser,
  getRoleList,
  createUser,
  updateUser,
  deleteUser,
  createDept,
  updateDept,
  deleteDept,
  resetPassword
} from "@/api/system";
import type {
  CreateUserRequest,
  UpdateUserRequest,
  DeleteUserRequest,
  UserDto,
  CreateDeptRequest,
  UpdateDeptRequest,
  GetUserListParams
} from "@/api/system";
import {
  ElForm,
  ElInput,
  ElFormItem,
  ElProgress,
  ElMessageBox
} from "element-plus";
import { type Ref, h, ref, watch, reactive, onMounted } from "vue";

export function useUser(tableRef: Ref, treeRef: Ref) {
  const form = reactive({
    deptId: "",
    keyword: "",
    status: ""
  });
  const formRef = ref();
  const ruleFormRef = ref();
  const dataList = ref([]);
  const loading = ref(true);
  // 上传头像信息
  const avatarInfo = ref();
  const switchLoadMap = ref({});
  const { switchStyle } = usePublicHooks();
  const higherDeptOptions = ref();
  const treeData = ref([]);
  const treeLoading = ref(true);
  const selectedNum = ref(0);
  const sortConfig = ref<{
    orderBy: NonNullable<GetUserListParams["orderBy"]>;
    orderDir: NonNullable<GetUserListParams["orderDir"]>;
  }>({
    orderBy: "realName",
    orderDir: "asc"
  });
  const pagination = reactive<PaginationProps>({
    total: 0,
    pageSize: 10,
    currentPage: 1,
    background: true
  });
  const columns: TableColumnList = [
    {
      label: "勾选列", // 如果需要表格多选，此处label必须设置
      type: "selection",
      fixed: "left",
      reserveSelection: true // 数据刷新后保留选项
    },
    {
      label: "用户编号",
      prop: "id",
      width: 90
    },
    {
      label: "头像",
      prop: "avatarUrl",
      width: 90,
      cellRenderer: ({ row }) => (
        <el-avatar
          size={40}
          src={row.avatarUrl}
        >
          {(row.realName || row.nickname || row.username || 'A').charAt(0)}
        </el-avatar>
      )
    },
    {
      label: "登录账号",
      prop: "username",
      minWidth: 130
    },
    {
      label: "真实姓名",
      prop: "realName",
      minWidth: 130,
      sortable: "custom",
      formatter: ({ realName, nickname }) => realName || nickname || ""
    },
    {
      label: "性别",
      prop: "gender",
      minWidth: 90,
      cellRenderer: ({ row, props }) => {
        const genderMap = {
          0: { label: "未知", type: "info" },
          1: { label: "男", type: "success" },
          2: { label: "女", type: "danger" }
        };
        const gender = genderMap[row.gender] || genderMap[0];
        return (
          <el-tag
            size={props.size}
            type={gender.type}
            effect="plain"
          >
            {gender.label}
          </el-tag>
        );
      }
    },
    {
      label: "部门",
      prop: "deptName",
      minWidth: 90,
      formatter: ({ deptName, dept }) => deptName || dept?.name || ""
    },
    {
      label: "邮箱",
      prop: "email",
      minWidth: 120
    },
    {
      label: "是否在线",
      prop: "onlineStatus",
      minWidth: 100,
      align: "center",
      headerAlign: "center",
      cellRenderer: ({ row }) => {
        // 0: 离线, 1: 在线, 2: 隐身
        const statusMap = {
          0: { type: "info", label: "离线" },
          1: { type: "success", label: "在线" },
          2: { type: "warning", label: "隐身" }
        };
        const status = statusMap[row.onlineStatus] || statusMap[0];
        return (
          <el-tag size="small" effect="plain" type={status.type}>
            {status.label}
          </el-tag>
        );
      }
    },
    {
      label: "接待中",
      prop: "inServiceCount",
      minWidth: 90,
      align: "center",
      headerAlign: "center",
      formatter: ({ inServiceCount }) => inServiceCount ?? 0
    },
    {
      label: "今日接待",
      prop: "todayServiceCount",
      minWidth: 100,
      align: "center",
      headerAlign: "center",
      formatter: ({ todayServiceCount }) => todayServiceCount ?? 0
    },
    {
      label: "状态",
      prop: "status",
      minWidth: 90,
      cellRenderer: scope => {
        const canEdit = hasPerms("SYSTEM_USERS_EDIT");
        if (!canEdit) {
          return (
            <el-tag
              size="small"
              type={scope.row.status === 1 ? "success" : "danger"}
              effect="plain"
            >
              {scope.row.status === 1 ? "已启用" : "已停用"}
            </el-tag>
          );
        }
        return (
          <el-switch
            size={scope.props.size === "small" ? "small" : "default"}
            loading={switchLoadMap.value[scope.index]?.loading}
            v-model={scope.row.status}
            active-value={1}
            inactive-value={0}
            active-text="已启用"
            inactive-text="已停用"
            inline-prompt
            style={switchStyle.value}
            onChange={() => onChange(scope as any)}
          />
        );
      }
    },
    {
      label: "用户角色",
      prop: "roleIds",
      minWidth: 130,
      cellRenderer: ({ row }) => {
        return row.roleIds?.map(roleId => {
          const role = roleOptions.value.find(role => role.id === roleId);
          return role ? (
            <el-tag class="mx-1" key={role.id}>
              {role.roleName}
            </el-tag>
          ) : null;
        });
      }
    },
    {
      label: "创建时间",
      minWidth: 160,
      prop: "createTime",
      sortable: "custom",
      formatter: ({ createTime }) =>
        createTime ? dayjs(createTime).format("YYYY-MM-DD HH:mm:ss") : "-"
    },
    {
      label: "最后登录时间",
      minWidth: 160,
      prop: "lastLoginTime",
      sortable: "custom",
      formatter: ({ lastLoginTime }) =>
        lastLoginTime ? dayjs(lastLoginTime).format("YYYY-MM-DD HH:mm:ss") : "-"
    },
    {
      label: "操作",
      fixed: "right",
      width: 180,
      slot: "operation"
    }
  ];
  // 重置的新密码
  const pwdForm = reactive({
    newPwd: ""
  });
  const pwdProgress = [
    { color: "#e74242", text: "非常弱" },
    { color: "#EFBD47", text: "弱" },
    { color: "#ffa500", text: "一般" },
    { color: "#1bbf1b", text: "强" },
    { color: "#008000", text: "非常强" }
  ];
  // 当前密码强度（0-4）
  const curScore = ref();
  const roleOptions = ref([]);

  function onChange({ row, index }) {
    ElMessageBox.confirm(
      `确认要<strong>${row.status === 0 ? "停用" : "启用"
      }</strong><strong style='color:var(--el-color-primary)'>${row.username
      }</strong>用户吗?`,
      "系统提示",
      {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
        dangerouslyUseHTMLString: true,
        draggable: true
      }
    )
      .then(async () => {
        switchLoadMap.value[index] = Object.assign(
          {},
          switchLoadMap.value[index],
          {
            loading: true
          }
        );
        try {
          await updateUser(row.id, {
            status: row.status
          } as any);
          message(`已成功修改用户状态`, {
            type: "success"
          });
        } catch {
          row.status === 0 ? (row.status = 1) : (row.status = 0);
        } finally {
          setTimeout(() => {
            switchLoadMap.value[index] = Object.assign(
              {},
              switchLoadMap.value[index],
              {
                loading: false
              }
            );
          }, 300);
        }
      })
      .catch(() => {
        row.status === 0 ? (row.status = 1) : (row.status = 0);
      });
  }

  async function handleDelete(row) {
    try {
      const response = await deleteUser(row.id);
      if (response.success) {
        message(`您删除了用户编号为${row.id}的这条数据`, { type: "success" });
        onSearch();
      } else {
        message(response.message || "删除失败", { type: "error" });
      }
    } catch (error) {
      console.error("删除用户失败:", error);
      message("删除用户失败", { type: "error" });
    }
  }

  function handleSizeChange(val: number) {
    pagination.pageSize = val;
    pagination.currentPage = 1; // 切换每页大小时重置到第一页
    updatePageData();
  }

  function handleCurrentChange(val: number) {
    pagination.currentPage = val;
    updatePageData();
  }

  /** 当CheckBox选择项发生变化时会触发该事件 */
  function handleSelectionChange(val) {
    selectedNum.value = val.length;
    // 重置表格高度
    tableRef.value.setAdaptive();
  }

  /** 取消选择 */
  function onSelectionCancel() {
    selectedNum.value = 0;
    // 用于多选表格，清空用户的选择
    tableRef.value.getTableRef().clearSelection();
  }

  /** 批量删除 */
  function onbatchDel() {
    // 返回当前选中的行
    const curSelected = tableRef.value.getTableRef().getSelectionRows();
    // 接下来根据实际业务，通过选中行的某项数据，比如下面的id，调用接口进行批量删除
    message(`已删除用户编号为 ${getKeyList(curSelected, "id")} 的数据`, {
      type: "success"
    });
    tableRef.value.getTableRef().clearSelection();
    onSearch();
  }

  const allDataList = ref([]); // 存储所有用户数据

  async function onSearch() {
    loading.value = true;
    try {
      const params = {
        deptId: form.deptId ? Number(form.deptId) : undefined,
        keyword: form.keyword || undefined,
        status: form.status === "" ? undefined : Number(form.status),
        orderBy: sortConfig.value.orderBy || undefined,
        orderDir: sortConfig.value.orderDir || undefined
      };
      const response = await getUserList(params);
      if (response.success && response.data) {
        // 保存所有数据
        allDataList.value = response.data.map((user: UserDto) => ({
          ...user,
          dept: user.deptName
            ? { id: user.deptId, name: user.deptName }
            : undefined,
          sex: undefined
        }));

        // 更新分页信息
        pagination.total = allDataList.value.length;

        // 执行前端分页
        updatePageData();
      }
    } catch (error) {
      console.error("获取用户列表失败:", error);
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
    form.deptId = "";
    sortConfig.value.orderBy = "realName";
    sortConfig.value.orderDir = "asc";
    pagination.currentPage = 1;
    treeRef.value.onTreeReset();
    onSearch();
  };

  function onTreeSelect({ id, selected }) {
    form.deptId = selected ? id : "";
    onSearch();
  }

  function handleSortChange({ prop, order }) {
    if (prop === "realName" || prop === "createTime" || prop === "lastLoginTime") {
      if (order === "ascending") {
        sortConfig.value.orderBy = prop;
        sortConfig.value.orderDir = "asc";
      } else if (order === "descending") {
        sortConfig.value.orderBy = prop;
        sortConfig.value.orderDir = "desc";
      } else {
        sortConfig.value.orderBy = "realName";
        sortConfig.value.orderDir = "asc";
      }
      pagination.currentPage = 1;
      onSearch();
    }
  }

  async function openDeptDialog(title = "新增", row?: any) {
    let managerOptions: Array<any> = [];
    let defaultManagerId: number | null = null;
    if (title !== "新增" && row?.id) {
      try {
        const { data: users } = await getUserList({
          deptId: Number(row.id),
          status: 1
        });
        managerOptions = Array.isArray(users) ? users : [];
        const matched = managerOptions.find(
          u =>
            Number(u.id) === Number(row.managerId) ||
            u.username === row.principal ||
            u.realName === row.principal
        );
        defaultManagerId = matched ? Number(matched.id) : null;
      } catch (error) {
        console.error("获取部门负责人列表失败:", error);
        managerOptions = [];
      }
    }

    addDialog({
      title: `${title}部门`,
      props: {
        formInline: {
          higherDeptOptions: formatHigherDeptOptions(higherDeptOptions.value),
          parentId: title === "新增" ? (row?.id ?? 0) : (row?.parentId ?? 0),
          name: title === "新增" ? "" : (row?.name ?? ""),
          principal: row?.principal ?? "", // UserDto or DeptDto might not have this populated, need to check
          managerId: defaultManagerId,
          managerOptions,
          // phone: row?.phone ?? "",
          // email: row?.email ?? "",
          sort: row?.sort ?? 0,
          status: row?.status ?? 1,
          remark: row?.remark ?? ""
        }
      },
      width: "40%",
      draggable: true,
      fullscreen: deviceDetection(),
      fullscreenIcon: true,
      closeOnClickModal: false,
      contentRenderer: ({ options }) =>
        h(deptForm, {
          ref: formRef,
          formInline: options.props.formInline
        }),
      beforeSure: (done, { options }) => {
        const FormRef = formRef.value.getRef();
        const curData = options.props.formInline;
        function chores() {
          message(`您${title}了部门名称为${curData.name}的这条数据`, {
            type: "success"
          });
          done(); // 关闭弹框
          // 刷新部门树
          getDeptList()
            .then(({ data }) => {
              const deptList = (data || []).map(item => ({
                ...item,
                name: item.deptName || (item as any).name
              }));
              const flatList = JSON.parse(JSON.stringify(deptList)); // 简单的深拷贝
              higherDeptOptions.value = handleTree(flatList);
              treeData.value = handleTree(flatList);
            })
            .catch(error => {
              console.error("刷新部门树失败:", error);
            });
        }
        FormRef.validate(async valid => {
          if (valid) {
            try {
              if (title === "新增") {
                const createRequest: CreateDeptRequest = {
                  parentId: curData.parentId,
                  deptName: curData.name,
                  principal: curData.principal,
                  managerId: curData.managerId ?? null,
                  // phone: curData.phone,
                  // email: curData.email,
                  sort: curData.sort,
                  status: curData.status,
                  remark: curData.remark
                  // managerId, deptCode, deptType etc if needed
                };
                const response = await createDept(createRequest);
                if (response.success) {
                  chores();
                } else {
                  message(response.message || "创建部门失败", {
                    type: "error"
                  });
                }
              } else {
                const updateRequest: UpdateDeptRequest = {
                  parentId: curData.parentId,
                  deptName: curData.name,
                  principal: curData.principal,
                  managerId: curData.managerId ?? null,
                  // phone: curData.phone,
                  // email: curData.email,
                  sort: curData.sort,
                  status: curData.status,
                  remark: curData.remark
                  // other fields
                };
                // assuming row.id exists for edit
                const response = await updateDept(row.id, updateRequest);
                if (response.success) {
                  chores();
                } else {
                  message(response.message || "更新部门失败", {
                    type: "error"
                  });
                }
              }
            } catch (error) {
              console.error("保存部门失败:", error);
              message("保存部门失败", { type: "error" });
            }
          }
        });
      }
    });
  }

  function onTreeAdd(row: any) {
    // 新增时只传id作为parentId，其他属性不需要
    openDeptDialog("新增", { id: row?.id });
  }

  function onTreeEdit(row: any) {
    openDeptDialog("修改", row);
  }

  function onTreeDelete(row: any) {
    ElMessageBox.confirm(
      `确认要删除部门 <strong>${row.name}</strong> 吗?`,
      "系统提示",
      {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
        dangerouslyUseHTMLString: true,
        draggable: true
      }
    )
      .then(async () => {
        try {
          const response = await deleteDept(row.id);
          if (response.success) {
            message(`您删除了部门名称为${row.name}的这条数据`, {
              type: "success"
            });
            // 刷新部门树
            const { data } = await getDeptList();
            const deptList = (data || []).map(item => ({
              ...item,
              name: item.deptName || (item as any).name
            }));
            const flatList = JSON.parse(JSON.stringify(deptList)); // 简单的深拷贝
            higherDeptOptions.value = handleTree(flatList);
            treeData.value = handleTree(flatList);
            // 如果当前选中的是删除的部门，重置选中
            if (form.deptId === row.id) {
              form.deptId = "";
              onSearch();
            }
          } else {
            message(response.message || "删除失败", { type: "error" });
          }
        } catch (error) {
          console.error("删除部门失败:", error);
          message("删除部门失败", { type: "error" });
        }
      })
      .catch(() => { });
  }

  function formatHigherDeptOptions(treeList) {
    // 根据返回数据的status字段值判断追加是否禁用disabled字段，返回处理后的树结构，用于上级部门级联选择器的展示（实际开发中也是如此，不可能前端需要的每个字段后端都会返回，这时需要前端自行根据后端返回的某些字段做逻辑处理）
    if (!treeList || !treeList.length) return [];
    const newTreeList = [];
    const processedIds = new Set(); // 防止循环引用

    function processNode(node) {
      if (!node || processedIds.has(node.id)) {
        return null; // 已经处理过或无效节点，防止循环引用
      }
      processedIds.add(node.id);

      const newNode = { ...node };
      newNode.disabled = newNode.status === 0 ? true : false;

      if (
        newNode.children &&
        Array.isArray(newNode.children) &&
        newNode.children.length > 0
      ) {
        newNode.children = newNode.children
          .map(child => processNode(child))
          .filter(child => child !== null);
      }

      return newNode;
    }

    for (let i = 0; i < treeList.length; i++) {
      const processedNode = processNode(treeList[i]);
      if (processedNode) {
        newTreeList.push(processedNode);
      }
    }

    return newTreeList;
  }

  async function openDialog(title = "新增", row?: FormItemProps | UserDto) {
    const roles = await getRoleList();
    const roleOptions = roles.data || [];
    // 处理 UserDto 类型的数据（从 API 返回）
    let userData = row as any;
    if (title !== "新增" && row?.id) {
      try {
        const detail = await getUser(row.id);
        if (detail?.success && detail.data) {
          userData = detail.data;
        }
      } catch (error) {
        console.error("获取用户详情失败:", error);
      }
    }
    addDialog({
      title: `${title}用户`,
      props: {
        formInline: {
          title,
          id: userData?.id,
          higherDeptOptions: formatHigherDeptOptions(higherDeptOptions.value),
          parentId: userData?.dept?.id ?? userData?.deptId ?? 0,
          realName: userData?.realName ?? "",
          username: userData?.username ?? "",
          password: userData?.password ?? "",
          email: userData?.email ?? "",
          gender: userData?.gender ?? 1,
          status: userData?.status ?? 1,
          remark: userData?.remark ?? "",
          dailySessionLimit: userData?.dailySessionLimit ?? null,
          welcomeEnabled: userData?.welcomeEnabled ?? false,
          welcomeMessage: userData?.welcomeMessage ?? "",
          roleOptions: roleOptions,
          roleIds: userData?.roleIds ?? [],
          avatarUrl: userData?.avatarUrl ?? ""
        }
      },
      width: "46%",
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
        const curData =
          (formRef.value.getFormModel?.() as FormItemProps) ||
          (options.props.formInline as FormItemProps);
        function chores() {
          message(`您${title}了用户名称为${curData.username}的这条数据`, {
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
                const createRequest: CreateUserRequest = {
                  username: curData.username,
                  password: curData.password,
                  realName: curData.realName,
                  email: curData.email,
                  gender: curData.gender,
                  deptId: curData.parentId || null,
                  roleIds: curData.roleIds,
                  dailySessionLimit: curData.dailySessionLimit
                    ? Number(curData.dailySessionLimit)
                    : null,
                  welcomeEnabled: curData.welcomeEnabled ?? false,
                  welcomeMessage: curData.welcomeMessage ?? "",
                  avatarUrl: curData.avatarUrl ?? ""
                };
                const response = await createUser(createRequest);
                if (response.success) {
                  chores();
                } else {
                  message(response.message || "创建用户失败", {
                    type: "error"
                  });
                }
              } else {
                const updateRequest: UpdateUserRequest = {
                  id: curData.id || 0,
                  realName: curData.realName,
                  email: curData.email,
                  gender: curData.gender,
                  deptId: curData.parentId || null,
                  status: curData.status,
                  roleIds: curData.roleIds,
                  dailySessionLimit: curData.dailySessionLimit
                    ? Number(curData.dailySessionLimit)
                    : null,
                  welcomeEnabled: curData.welcomeEnabled ?? false,
                  welcomeMessage: curData.welcomeMessage ?? "",
                  avatarUrl: curData.avatarUrl ?? ""
                };
                const response = await updateUser(
                  updateRequest.id,
                  updateRequest
                );
                if (response.success) {
                  chores();
                } else {
                  message(response.message || "更新用户失败", {
                    type: "error"
                  });
                }
              }
            } catch (error) {
              console.error("保存用户失败:", error);
              message("保存用户失败", { type: "error" });
            }
          }
        });
      }
    });
  }

  const cropRef = ref();
  /** 上传头像 */
  function handleUpload(row) {
    addDialog({
      title: "裁剪、上传头像",
      width: "40%",
      closeOnClickModal: false,
      fullscreen: deviceDetection(),
      contentRenderer: () =>
        h(ReCropperPreview, {
          ref: cropRef,
          imgSrc: row.avatar,
          onCropper: info => (avatarInfo.value = info)
        }),
      beforeSure: done => {
        console.log("裁剪后的图片信息：", avatarInfo.value);
        // 根据实际业务使用avatarInfo.value和row里的某些字段去调用上传头像接口即可
        done(); // 关闭弹框
        onSearch(); // 刷新表格数据
      },
      closeCallBack: () => cropRef.value.hidePopover()
    });
  }

  watch(
    pwdForm,
    ({ newPwd }) =>
      (curScore.value = isAllEmpty(newPwd) ? -1 : zxcvbn(newPwd).score)
  );

  const passwordComplexity = /^(?=.*[A-Za-z])(?=.*\d).{6,}$/;

  /** 重置密码 */
  function handleReset(row) {
    const validateResetPassword = (_rule, value, callback) => {
      if (!value) {
        callback();
        return;
      }
      if (row?.password && value === row.password) {
        callback(new Error("新密码不能与旧密码相同"));
        return;
      }
      if (value.length < 6) {
        callback(new Error("密码长度至少6位"));
        return;
      }
      if (!passwordComplexity.test(value)) {
        callback(new Error("密码必须包含字母和数字"));
        return;
      }
      callback();
    };

    addDialog({
      title: `重置 ${row.username} 用户的密码`,
      width: "30%",
      draggable: true,
      closeOnClickModal: false,
      fullscreen: deviceDetection(),
      contentRenderer: () => (
        <>
          <ElForm ref={ruleFormRef} model={pwdForm}>
            <ElFormItem
              prop="newPwd"
              rules={[
                {
                  required: true,
                  message: "请输入新密码",
                  trigger: "blur"
                },
                {
                  validator: validateResetPassword,
                  trigger: ["blur", "change"]
                }
              ]}
            >
              <ElInput
                clearable
                show-password
                type="password"
                v-model={pwdForm.newPwd}
                placeholder="请输入新密码"
              />
            </ElFormItem>
          </ElForm>
          <div class="my-4 flex">
            {pwdProgress.map(({ color, text }, idx) => (
              <div
                class="w-[19vw]"
                style={{ marginLeft: idx !== 0 ? "4px" : 0 }}
              >
                <ElProgress
                  striped
                  striped-flow
                  duration={curScore.value === idx ? 6 : 0}
                  percentage={curScore.value >= idx ? 100 : 0}
                  color={color}
                  stroke-width={10}
                  show-text={false}
                />
                <p
                  class="text-center"
                  style={{ color: curScore.value === idx ? color : "" }}
                >
                  {text}
                </p>
              </div>
            ))}
          </div>
        </>
      ),
      closeCallBack: () => (pwdForm.newPwd = ""),
      beforeSure: done => {
        ruleFormRef.value.validate(async valid => {
          if (valid) {
            try {
              await resetPassword(row.id, { newPassword: pwdForm.newPwd });
              message(`已成功重置 ${row.username} 用户的密码`, {
                type: "success"
              });
              // 如果重置的是当前登录用户的密码，则退出登录
              if (row.username === useUserStoreHook()?.username) {
                useUserStoreHook().logOut();
              }
              done(); // 关闭弹框
              onSearch(); // 刷新表格数据
            } catch (error) {
              message("密码重置失败", { type: "error" });
            }
          }
        });
      }
    });
  }

  /** 分配角色 */
  async function handleRole(row) {
    // 选中的角色列表 - 使用 UserDto 中的 roleIds，如果没有则尝试从旧接口获取
    let ids: number[] = [];
    if (row.roleIds && Array.isArray(row.roleIds)) {
      ids = row.roleIds;
    } else {
      try {
        const response = await getRoleIds({ userId: row.id });
        ids = response.data ?? [];
      } catch (error) {
        console.error("获取用户角色失败:", error);
      }
    }
    addDialog({
      title: `分配 ${row.username} 用户的角色`,
      props: {
        formInline: {
          username: row?.username ?? "",
          nickname: (row?.realName || row?.nickname) ?? "",
          roleOptions: roleOptions.value ?? [],
          ids
        }
      },
      width: "400px",
      draggable: true,
      fullscreen: deviceDetection(),
      fullscreenIcon: true,
      closeOnClickModal: false,
      contentRenderer: () => h(roleForm),
      beforeSure: (done, { options }) => {
        const curData = options.props.formInline as RoleFormItemProps;
        console.log("curIds", curData.ids);
        // 根据实际业务使用curData.ids和row里的某些字段去调用修改角色接口即可
        done(); // 关闭弹框
      }
    });
  }

  onMounted(async () => {
    treeLoading.value = true;

    try {
      const { data } = await getRoleList();
      roleOptions.value = data || [];
    } catch (_error) {
      console.error(_error);
      roleOptions.value = [];
    }

    await onSearch();

    try {
      const response = await getDeptList();
      if (!response || !response.success) {
        console.warn("部门接口返回失败:", response);
        higherDeptOptions.value = [];
        treeData.value = [];
        treeLoading.value = false;
        return;
      }

      const data = response.data || [];

      // 确保数据存在且处理字段映射（兼容 Tree 组件需要的 name 字段）
      const deptList = data.map(item => ({
        ...item,
        name: item.deptName || (item as any).name || ""
      }));

      // 使用浅拷贝避免深度克隆可能的问题，handleTree 会创建新的树结构
      const flatList = JSON.parse(JSON.stringify(deptList)); // 简单的深拷贝，避免循环引用
      const treeResult = handleTree(flatList);

      higherDeptOptions.value = treeResult;
      treeData.value = treeResult;
    } catch (error) {
      console.error("获取部门列表失败:", error);
      higherDeptOptions.value = [];
      treeData.value = [];
    } finally {
      treeLoading.value = false;
    }
  });

  return {
    form,
    loading,
    columns,
    dataList,
    treeData,
    treeLoading,
    selectedNum,
    pagination,
    deviceDetection,
    onSearch,
    resetForm,
    onbatchDel,
    openDialog,
    onTreeSelect,
    onTreeAdd,
    onTreeEdit,
    onTreeDelete,
    handleDelete,
    handleUpload,
    handleReset,
    handleRole,
    handleSizeChange,
    onSelectionCancel,
    handleCurrentChange,
    handleSelectionChange,
    handleSortChange
  };
}
