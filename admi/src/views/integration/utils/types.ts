interface FormItemProps {
  id?: number;
  pluginName: string;
  pluginCode?: string; // Optional for create, readonly for update
  siteUrl?: string;
  bindType: string;
  deptId?: number;
  deptIds?: number[];
  receptionistUserIds?: number[];
  status: number;
  createTime?: string;
  displayName?: string;
  triggerType?: string;
  position?: string;
  iconType?: string;
  customIconUrl?: string;
  welcomeText?: string;
  sessionIdleMinutes?: number | null;
  historyDisplay?: 0 | 1;
}

interface FormProps {
  formInline?: FormItemProps;
}

export type { FormItemProps, FormProps };
