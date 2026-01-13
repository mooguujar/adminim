export type CustomerItem = {
  id: number;
  customerName: string;
  phone: string;
  email: string;
  customerLevel: string;
  status: number;
  createTime: string;
};

export type CustomerForm = {
  customerName?: string;
  phone?: string;
  email?: string;
  region?: string;
  language?: string;
  channel?: string;
};
