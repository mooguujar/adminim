import dayjs from "dayjs";
import { message } from "@/utils/message";
import { addDialog } from "@/components/ReDialog";
import TagForm from "../components/TagForm.vue";
import type { PaginationProps } from "@pureadmin/table";
import { deviceDetection } from "@pureadmin/utils";
import {
  getTagList,
  createTag,
  updateTag,
  deleteTag,
  getTagById,
  getTagCategories,
  getTagTypes,
  type TagCategoryDto,
  type TagTypeDto,
  type TagDto
} from "@/api/tags";
import { type Ref, reactive, ref, onMounted, toRaw, h } from "vue";

export function useTags(_tableRef: Ref) {
  const form = reactive({
    keyword: "",
    tagCategory: "ALL"
  });
  const formRef = ref();
  const dataList = ref<TagDto[]>([]);
  const loading = ref(true);
  const categoryOptions = ref<TagCategoryDto[]>([]);
  const tagTypeOptions = ref<TagTypeDto[]>([]);
  const sortConfig = ref({
    orderBy: "",
    order: ""
  });

  const pagination = reactive<PaginationProps>({
    total: 0,
    pageSize: 20,
    currentPage: 1,
    background: true
  });

  function hexToRgba(hex: string, opacity: number) {
    let c: any;
    if (/^#([A-Fa-f0-9]{3}){1,2}$/.test(hex)) {
      c = hex.substring(1).split("");
      if (c.length === 3) {
        c = [c[0], c[0], c[1], c[1], c[2], c[2]];
      }
      c = "0x" + c.join("");
      return (
        "rgba(" +
        [(c >> 16) & 255, (c >> 8) & 255, c & 255].join(",") +
        "," +
        opacity +
        ")"
      );
    }
    return hex;
  }

  function getTagStyle(row: TagDto) {
    return {
      backgroundColor: hexToRgba(row.tagColor, 0.1),
      color: row.tagColor,
      borderColor: row.tagColor,
      height: "24px",
      padding: "0 10px",
      margin: "0",
      lineHeight: "22px",
      borderWidth: "1px",
      borderStyle: "solid",
      borderRadius: "9999px"
    } as Record<string, string>;
  }

  const columns: TableColumnList = [
    {
      label: "序号",
      prop: "index",
      width: 90,
      align: "center",
      headerAlign: "center",
      cellRenderer: ({ $index }) => (
        <span>
          {(pagination.currentPage - 1) * pagination.pageSize + $index + 1}
        </span>
      )
    },
    {
      label: "标签",
      prop: "tagName",
      minWidth: 120,
      showOverflowTooltip: true,
      align: "center",
      headerAlign: "center",
      cellRenderer: ({ row }) => (
        <div class="w-full flex justify-center">
          <el-tag
            size="small"
            effect="plain"
            style={getTagStyle(row || "")}
          >
            {row.tagName || "-"}
          </el-tag>
        </div>
      )
    },
    // {
    //   label: "类型",
    //   prop: "tagType",
    //   width: 120,
    //   formatter: ({ tagTypeId, tagType }) => {
    //     const match = tagTypeOptions.value.find(
    //       item => item.id === tagTypeId
    //     );
    //     return match?.name || tagType || "-";
    //   },
    //   align: "center",
    //   headerAlign: "center"
    // },
    {
      label: "分类",
      prop: "tagCategory",
      minWidth: 140,
      formatter: ({ tagCategory }) => {
        const match = categoryOptions.value.find(
          item => item.category === tagCategory
        );
        return match?.categoryName || tagCategory || "-";
      },
      align: "center",
      headerAlign: "center"
    },
    {
      label: "描述",
      prop: "description",
      // minWidth: 160,
      width: 200,
      showOverflowTooltip: true,
      align: "center",
      headerAlign: "center"
    },
    {
      label: "使用次数",
      prop: "usageCount",
      width: 130,
      sortable: "custom",
      align: "center",
      headerAlign: "center"
    },
    {
      label: "创建时间",
      prop: "createTime",
      minWidth: 160,
      formatter: ({ createTime }) =>
        createTime ? dayjs(createTime).format("YYYY-MM-DD HH:mm:ss") : "-",
      align: "center",
      headerAlign: "center"
    },
    {
      label: "操作",
      fixed: "right",
      width: 140,
      slot: "operation",
      align: "center",
      headerAlign: "center"
    }
  ];

  async function fetchCategories() {
    try {
      const response = await getTagCategories();
      if (response.success && response.data) {
        categoryOptions.value = response.data.categories || [];
      } else {
        categoryOptions.value = [];
      }
    } catch (error) {
      console.error("获取标签分类失败:", error);
      categoryOptions.value = [];
    }
  }

  async function fetchTagTypes() {
    try {
      const response = await getTagTypes();
      if (response.success && response.data) {
        tagTypeOptions.value = response.data;
      } else {
        tagTypeOptions.value = [];
      }
    } catch (error) {
      console.error("获取标签类型失败:", error);
      tagTypeOptions.value = [];
    }
  }

  async function onSearch() {
    loading.value = true;
    try {
      const rawForm = toRaw(form);
      const params: any = {
        keyword: rawForm.keyword || undefined,
        Scope:
          rawForm.tagCategory && rawForm.tagCategory !== "ALL"
            ? rawForm.tagCategory
            : undefined,
        page: pagination.currentPage,
        pageSize: pagination.pageSize
      };

      // 添加排序参数
      if (sortConfig.value.orderBy && sortConfig.value.order) {
        params.orderBy = sortConfig.value.orderBy;
        params.order = sortConfig.value.order;
      }

      const response = await getTagList(params);
      if (response.success && response.data) {
        dataList.value = response.data.items || [];
        pagination.total = response.data.total || 0;
      } else {
        dataList.value = [];
        pagination.total = 0;
        message(response.message || "获取标签列表失败", { type: "error" });
      }
    } catch (error) {
      console.error("获取标签列表失败:", error);
      dataList.value = [];
      pagination.total = 0;
      message("获取标签列表失败", { type: "error" });
    } finally {
      setTimeout(() => {
        loading.value = false;
      }, 200);
    }
  }

  const resetForm = formEl => {
    if (!formEl) return;
    formEl.resetFields();
    form.keyword = "";
    form.tagCategory = "ALL";
    pagination.currentPage = 1;
    onSearch();
  };

  function normalizeTagTypeId(value?: number | string | null) {
    if (value === null || value === undefined) return null;
    if (typeof value === "number") return value;
    const parsed = Number(value);
    return Number.isNaN(parsed) ? null : parsed;
  }

  function resolveTagTypeIdByName(name?: string) {
    if (!name) return null;
    const match = tagTypeOptions.value.find(item => item.name === name);
    return match?.id ?? null;
  }

  async function resolveEditTagTypeId(row?: TagDto | any) {
    const normalized = normalizeTagTypeId(row?.tagTypeId);
    if (normalized) return normalized;
    const matchByName = resolveTagTypeIdByName(row?.tagType);
    if (matchByName) return matchByName;
    if (!row?.id) return null;
    try {
      const response = await getTagById(row.id);
      if (response.success && response.data) {
        return normalizeTagTypeId(response.data.tagTypeId);
      }
    } catch (error) {
      console.error("获取标签详情失败:", error);
    }
    return null;
  }

  function getDefaultTagTypeId() {
    return tagTypeOptions.value[0]?.id ?? null;
  }

  async function openDialog(title = "新增", row?: TagDto | any) {
    console.log("row", row);
    const resolvedTagTypeId =
      title === "新增"
        ? normalizeTagTypeId(row?.tagTypeId) ?? getDefaultTagTypeId()
        : await resolveEditTagTypeId(row);
    addDialog({
      title: `${title}标签`,
      props: {
        formInline: {
          title,
          id: row?.id ?? 0,
          tagName: row?.tagName ?? "",
          tagColor: row?.tagColor ?? "#409EFF",
          tagTypeId: resolvedTagTypeId,
          tagCategory: row?.tagCategory ?? "",
          description: row?.description ?? "",
          sort: row?.sort ?? 0,
          status: row?.status ?? 1,
          categoryOptions: categoryOptions.value || [],
          tagTypeOptions: tagTypeOptions.value || []
        }
      },
      width: "46%",
      draggable: true,
      fullscreen: deviceDetection(),
      fullscreenIcon: true,
      closeOnClickModal: false,
      contentRenderer: ({ options }) =>
        h(TagForm, {
          ref: formRef,
          formInline: options.props.formInline
        }),
      beforeSure: (done, { options }) => {
        const FormRef = formRef.value.getRef();
        const curData = options.props.formInline as TagDto & {
          tagCategory: string;
        };
        function chores() {
          message(`您${title}了标签【${curData.tagName}】`, {
            type: "success"
          });
          done();
          onSearch();
        }
        FormRef.validate(async valid => {
          if (valid) {
            try {
              if (title === "新增") {
                const response = await createTag({
                  tagName: curData.tagName,
                  tagColor: curData.tagColor,
                  tagTypeId: curData.tagTypeId ?? null,
                  tagCategory: curData.tagCategory,
                  description: curData.description,
                  sort: curData.sort || 0
                });
                if (response.success) {
                  chores();
                } else {
                  message(response.message || "创建标签失败", {
                    type: "error"
                  });
                }
              } else {
                if (!row?.id) {
                  message("缺少标签ID", { type: "error" });
                  return;
                }
                const response = await updateTag(row.id, {
                  id: row.id,
                  tagName: curData.tagName,
                  tagColor: curData.tagColor,
                  tagTypeId: curData.tagTypeId ?? null,
                  tagCategory: curData.tagCategory,
                  description: curData.description,
                  sort: curData.sort || 0,
                  status: row?.status ?? 1
                });
                if (response.success) {
                  chores();
                } else {
                  message(response.message || "更新标签失败", {
                    type: "error"
                  });
                }
              }
            } catch (error) {
              console.error("保存标签失败:", error);
              message("保存标签失败", { type: "error" });
            }
          }
        });
      }
    });
  }

  async function handleDelete(row) {
    try {
      const response = await deleteTag(row.id);
      if (response.success) {
        message(`删除标签【${row.tagName}】成功`, { type: "success" });
        onSearch();
      } else {
        message(response.message || "删除标签失败", { type: "error" });
      }
    } catch (error) {
      console.error("删除标签失败:", error);
      message("删除标签失败", { type: "error" });
    }
  }

  function handleSizeChange(val: number) {
    pagination.pageSize = val;
    pagination.currentPage = 1;
    onSearch();
  }

  function handleCurrentChange(val: number) {
    pagination.currentPage = val;
    onSearch();
  }

  function handleSortChange({ prop, order }) {
    if (prop === "usageCount") {
      if (order === "ascending") {
        sortConfig.value.orderBy = "usageCount";
        sortConfig.value.order = "asc";
      } else if (order === "descending") {
        sortConfig.value.orderBy = "usageCount";
        sortConfig.value.order = "desc";
      } else {
        sortConfig.value.orderBy = "";
        sortConfig.value.order = "";
      }
      pagination.currentPage = 1;
      onSearch();
    }
  }

  onMounted(async () => {
    await fetchCategories();
    await fetchTagTypes();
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
    handleDelete,
    handleSizeChange,
    handleCurrentChange,
    handleSortChange
  };
}
