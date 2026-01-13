interface FormItemProps {
  higherDeptOptions: Record<string, unknown>[];
  parentId: number;
  name: string;
  principal: string;
  managerId?: number | null;
  managerOptions?: Array<{
    id: number;
    username?: string;
    realName?: string;
  }>;
  phone?: string | number;
  email?: string;
  sort: number;
  status: number;
  remark: string;
}
interface FormProps {
  formInline: FormItemProps;
}

export type { FormItemProps, FormProps };
