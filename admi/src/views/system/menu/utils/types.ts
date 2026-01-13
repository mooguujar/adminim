interface FormItemProps {
  permissionType: number;
  higherMenuOptions: Record<string, unknown>[];
  parentId: number;
  permissionName: string;
  permissionCode: string;
  path: string;
  component: string;
  sort: number;
  icon: string;
  status: number;
}
interface FormProps {
  formInline: FormItemProps;
}

export type { FormItemProps, FormProps };
