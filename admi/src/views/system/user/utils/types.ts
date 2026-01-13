interface FormItemProps {
  id?: number;
  /** 用于判断是`新增`还是`修改` */
  title: string;
  higherDeptOptions: Record<string, unknown>[];
  parentId: number;
  /** 真实姓名 */
  realName: string;
  /** 用户名 */
  username: string;
  password: string;
  email: string;
  gender: 0 | 1 | 2;
  status: number;
  dept?: {
    id?: number;
    name?: string;
  };
  dailySessionLimit?: number | string;
  welcomeEnabled?: boolean;
  welcomeMessage?: string;
  remark: string;
  roleIds?: number[];
  roleOptions?: any[];
  avatarUrl?: string | null;
}
interface FormProps {
  formInline: FormItemProps;
}

interface RoleFormItemProps {
  username: string;
  nickname: string;
  /** 角色列表 */
  roleOptions: any[];
  /** 选中的角色列表 */
  ids: number[];
}
interface RoleFormProps {
  formInline?: RoleFormItemProps;
}

export type { FormItemProps, FormProps, RoleFormItemProps, RoleFormProps };
