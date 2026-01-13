import dayjs from "dayjs";
import { message } from "@/utils/message";
import { addDialog } from "@/components/ReDialog";
import QuickReplyForm from "../components/QuickReplyForm.vue";
import type { PaginationProps } from "@pureadmin/table";
import { deviceDetection } from "@pureadmin/utils";
import {
  getQuickReplyList,
  createQuickReply,
  updateQuickReply,
  deleteQuickReply,
  batchDeleteQuickReply,
  batchMoveQuickReply,
  getCategoryTree,
  type QuickReplyDto,
  type QuickReplyCategoryDto
} from "@/api/quickReplies";
import { type Ref, h, ref, reactive, onMounted, toRaw, computed } from "vue";

export function useQuickReplies(tableRef: Ref) {
  const form = reactive({
    keyword: "",
    categoryId: null as number | null,
    status: null as number | null
  });
  const formRef = ref();
  const dataList = ref<QuickReplyDto[]>([]);
  const loading = ref(true);

  const categoryTree = ref<QuickReplyCategoryDto[]>([]);
  const selectedLevel1 = ref<number | null>(null);
  const selectedLevel2 = ref<number | null>(null);
  const selectedLevel3 = ref<number | null>(null);

  const level1Options = computed(() => {
    return categoryTree.value.map(item => ({
      id: item.id,
      name: item.categoryName,
      children: item.children || []
    }));
  });

  const level2Options = computed(() => {
    if (!selectedLevel1.value) return [];
    const level1 = categoryTree.value.find(
      item => item.id === selectedLevel1.value
    );
    return (level1?.children || []).map(item => ({
      id: item.id,
      name: item.categoryName,
      children: item.children || []
    }));
  });

  const level3Options = computed(() => {
    if (!selectedLevel2.value) return [];
    const level1 = categoryTree.value.find(
      item => item.id === selectedLevel1.value
    );
    const level2 = level1?.children?.find(
      item => item.id === selectedLevel2.value
    );
    return (level2?.children || []).map(item => ({
      id: item.id,
      name: item.categoryName
    }));
  });

  const categoryOptions = computed(() => {
    const options: Array<{
      id: number;
      name: string;
      level1Id?: number;
      level2Id?: number;
    }> = [];
    categoryTree.value.forEach(level1 => {
      level1.children?.forEach(level2 => {
        level2.children?.forEach(level3 => {
          options.push({
            id: level3.id,
            name: level3.categoryName,
            level1Id: level1.id,
            level2Id: level2.id
          });
        });
      });
    });
    return options;
  });

  const selectedCategory = computed(() => selectedLevel3.value);

  const pagination = reactive<PaginationProps>({
    total: 0,
    pageSize: 20,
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
      width: 80
    },
    {
      label: "排序",
      prop: "sort",
      width: 80,
      sortable: true,
      cellRenderer: ({ row }) => (
        <el-link type="primary" underline={false}>
          {row.sort}
        </el-link>
      )
    },
    {
      label: "话术标题",
      prop: "replyName",
      minWidth: 150,
      showOverflowTooltip: true
    },
    {
      label: "话术内容",
      prop: "replyContent",
      width: 200,
      showOverflowTooltip: false,
      cellRenderer: ({ row }) => (
        <div
          style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            maxHeight: "40px",
            lineHeight: "40px",
            maxWidth: "200px"
          }}
        >
          {row.replyContent || "-"}
        </div>
      )
    },
    {
      label: "分类",
      prop: "categoryId",
      minWidth: 100,
      cellRenderer: ({ row }) => {
        const category = categoryOptions.value.find(
          c => c.id === row.categoryId
        );
        return (
          <el-tag type="primary" effect="plain">
            {category?.name || "-"}
          </el-tag>
        );
      }
    },
    {
      label: "创建人",
      prop: "creatorName",
      minWidth: 100
    },
    {
      label: "创建时间",
      prop: "createTime",
      minWidth: 160,
      formatter: ({ createTime }) =>
        createTime ? dayjs(createTime).format("YYYY-MM-DD HH:mm:ss") : "-"
    },
    {
      label: "最近编辑人",
      prop: "lastEditorName",
      minWidth: 100
    },
    {
      label: "编辑时间",
      prop: "lastEditTime",
      minWidth: 160,
      formatter: ({ lastEditTime }) =>
        lastEditTime ? dayjs(lastEditTime).format("YYYY-MM-DD HH:mm:ss") : "-"
    },
    {
      label: "操作",
      fixed: "right",
      width: 140,
      slot: "operation"
    }
  ];

  async function onSearch() {
    loading.value = true;
    try {
      const params = {
        ...toRaw(form),
        categoryId: selectedCategory.value || form.categoryId || undefined,
        // categoryKeyword: '公共话术库',// selectedLevel1.value,//字符串，可选；需与 categoryLevel 同时提供，用于指定层级分类名模糊匹配。
        // categoryLevel: 1,//1/2/3，可选；
        LibraryId: selectedLevel1.value,//int，可选；指定话术库ID，用于指定话术库查询。
        // channelId: selectedLevel2.value || undefined,
        page: pagination.currentPage,
        pageSize: pagination.pageSize
      };
      Object.keys(params).forEach(key => {
        if (
          params[key] === null ||
          params[key] === undefined ||
          params[key] === ""
        ) {
          delete params[key];
        }
      });
      const { data } = await getQuickReplyList(params);
      dataList.value = data?.items || [];
      pagination.total = data?.total || 0;
    } catch (error) {
      console.error("获取快捷回复列表失败:", error);
      dataList.value = [];
      pagination.total = 0;
    } finally {
      loading.value = false;
    }
  }

  /** 重置搜索表单 */
  const resetForm = (formEl: any) => {
    if (!formEl) return;
    formEl.resetFields();
    selectedLevel3.value = null;
    pagination.currentPage = 1;
    onSearch();
  };

  /** 删除快捷回复 */
  async function handleDelete(row: QuickReplyDto) {
    try {
      await deleteQuickReply(row.id);
      message(`已删除话术"${row.replyName}"`, { type: "success" });
      onSearch();
    } catch (_error) {
      console.error(_error);
      message(`删除失败`, { type: "error" });
    }
  }

  /**  选中的行 */
  function getSelectedRows(): QuickReplyDto[] {
    return tableRef.value?.getTableRef()?.getSelectionRows() || [];
  }

  /** 清空 中 */
  function clearSelection() {
    tableRef.value?.getTableRef()?.clearSelection();
  }

  /** 批量删除333 */
  async function handleBatchDelete() {
    const selectedRows = getSelectedRows();
    if (selectedRows.length === 0) {
      message("请先选择要删除的话术", { type: "warning" });
      return;
    }
    try {
      const ids = selectedRows.map(row => row.id);
      await batchDeleteQuickReply(ids);
      message(`已成功删除 ${selectedRows.length} 条话术`, { type: "success" });
      clearSelection();
      onSearch();
    } catch (_error) {
      console.error(_error);
      message("批量删除失败", { type: "error" });
    }
  }

  /** 批量移动  */
  async function handleBatchMove(targetCategoryId: number) {
    const selectedRows = getSelectedRows();
    if (selectedRows.length === 0) {
      message("请先选择要移动的话术", { type: "warning" });
      return;
    }
    try {
      const ids = selectedRows.map(row => row.id);
      await batchMoveQuickReply(ids, targetCategoryId);
      message(`已成功移动 ${selectedRows.length} 条话术`, { type: "success" });
      clearSelection();
      onSearch();
    } catch (_error) {
      console.error(_error);
      message("批量移动失败", { type: "error" });
    }
  }

  /** 分页大小改变 */
  function handleSizeChange(val: number) {
    pagination.pageSize = val;
    onSearch();
  }

  /** 当前页改变 */
  function handleCurrentChange(val: number) {
    pagination.currentPage = val;
    onSearch();
  }

  /** 获取分类 */
  async function fetchCategoryTree() {
    try {
      const { data } = await getCategoryTree({ status: 1 });
      categoryTree.value = data || [];
      if (categoryTree.value.length > 0 && !selectedLevel1.value) {
        selectedLevel1.value = categoryTree.value[0].id;
        const level1 = categoryTree.value[0];
        if (level1.children && level1.children.length > 0) {
          selectedLevel2.value = level1.children[0].id;
        }
      }
    } catch (error) {
      console.error("获取分类树失败:", error);
      categoryTree.value = [];
    }
  }

  function handleLevel1Select(id: number | null) {
    selectedLevel1.value = id;
    selectedLevel2.value = null;
    selectedLevel3.value = null;
    if (id) {
      const level1 = categoryTree.value.find(item => item.id === id);
      if (level1?.children && level1.children.length > 0) {
        selectedLevel2.value = level1.children[0].id;
      }
    }
    pagination.currentPage = 1;
    onSearch();
  }

  /** 二级分类选择（  */
  function handleLevel2Select(id: number | null) {
    selectedLevel2.value = id;
    selectedLevel3.value = null;
    pagination.currentPage = 1;
    onSearch();
  }

  /** 三级分类选择 */
  function handleLevel3Select(categoryId: number | null) {
    selectedLevel3.value = categoryId;
    pagination.currentPage = 1;
    onSearch();
  }

  /** 分类选择（兼 ） */
  function handleCategorySelect(categoryId: number | null) {
    selectedLevel3.value = categoryId;
    pagination.currentPage = 1;
    onSearch();
  }

  function findCategoryPath(categoryId: number): {
    level1Id: number | null;
    level2Id: number | null;
    level3Id: number | null;
  } {
    for (const level1 of categoryTree.value) {
      for (const level2 of level1.children || []) {
        for (const level3 of level2.children || []) {
          if (level3.id === categoryId) {
            return {
              level1Id: level1.id,
              level2Id: level2.id,
              level3Id: level3.id
            };
          }
        }
      }
    }
    return {
      level1Id: selectedLevel1.value,
      level2Id: selectedLevel2.value,
      level3Id: null
    };
  }

  /** 打开新增/编辑弹窗 */
  function openDialog(title = "新建", row?: QuickReplyDto) {
    const categoryPath = row?.categoryId
      ? findCategoryPath(row.categoryId)
      : {
        level1Id: selectedLevel1.value,
        level2Id: selectedLevel2.value,
        level3Id: selectedLevel3.value
      };

    addDialog({
      title: `${title}话术`,
      props: {
        formInline: {
          title,
          id: row?.id ?? 0,
          replyName: row?.replyName ?? "",
          replyContent: row?.replyContent ?? "",
          level1Id: categoryPath.level1Id,
          level2Id: categoryPath.level2Id,
          level3Id: categoryPath.level3Id,
          categoryId: row?.categoryId ?? (selectedLevel3.value || 0),
          channelIds: row?.channelIds ?? "",
          sort: row?.sort ?? 0,
          status: row?.status ?? 1,
          categoryTree: categoryTree.value
        }
      },
      width: "600px",
      draggable: true,
      fullscreen: deviceDetection(),
      fullscreenIcon: true,
      closeOnClickModal: false,
      contentRenderer: () =>
        h(QuickReplyForm, { ref: formRef, formInline: null }),
      beforeSure: (done, { options }) => {
        const FormRef = formRef.value.getRef();
        const curData = options.props.formInline;

        async function submitForm() {
          try {
            const submitData = {
              replyName: curData.replyName,
              replyContent: curData.replyContent,
              categoryId: curData.level3Id || curData.categoryId,
              channelIds: curData.channelIds || "",
              sort: curData.sort,
              status: curData.status
            };
            if (title === "新建") {
              await createQuickReply(submitData);
              message(`添加话术"${curData.replyName}"成功`, {
                type: "success"
              });
            } else {
              await updateQuickReply(curData.id, submitData);
              message(`编辑话术"${curData.replyName}"成功`, {
                type: "success"
              });
            }
            done();
            onSearch();
          } catch (_error) {
            console.error(_error);
            message(`${title}失败`, { type: "error" });
          }
        }

        FormRef.validate((valid: boolean) => {
          if (valid) {
            submitForm();
          }
        });
      }
    });
  }

  onMounted(async () => {
    await fetchCategoryTree();
    onSearch();
  });

  return {
    form,
    loading,
    columns,
    dataList,
    pagination,
    categoryTree,
    categoryOptions,
    level1Options,
    level2Options,
    level3Options,
    selectedLevel1,
    selectedLevel2,
    selectedLevel3,
    selectedCategory,
    deviceDetection,
    onSearch,
    resetForm,
    openDialog,
    handleDelete,
    handleSizeChange,
    handleCurrentChange,
    handleLevel1Select,
    handleLevel2Select,
    handleLevel3Select,
    handleCategorySelect,
    fetchCategoryTree,
    getSelectedRows,
    clearSelection,
    handleBatchDelete,
    handleBatchMove
  };
}
