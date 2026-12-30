import { auth } from './firebase';

export type OrderItem = { id: string; name: string; price: number; qty: number };
export type Order = { id: string; code: string; uid: string; accountId: string; contact: string; note: string; items: OrderItem[]; total: number; status: string; payment: string; createdAt: string };
export type Ticket = { id: string; uid: string; name: string; contact: string; message: string; createdAt: string };
export type Donation = { id: string; uid: string; name: string; amount: number; message: string; createdAt: string; status?: string };
export type Topup = { id: string; uid: string; code: string; name: string; contact: string; amount: number; status: string; createdAt: string };
export type AccountData = { isOwner: boolean; balance: number; accountCode: string; loginMethod: string; email: string; orders: Order[]; tickets: Ticket[]; donations: Donation[]; topups: Topup[] };

async function request<T>(path: string, body?: unknown): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new Error('Bạn cần đăng nhập để sử dụng chức năng này.');
  const token = await user.getIdToken();
  const response = await fetch(path, { cache: 'no-store', method: body === undefined ? 'GET' : 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data && typeof data.error === 'string'
      ? data.error
      : `Máy chủ trả lỗi HTTP ${response.status}. Kiểm tra API trên Vercel.`;
    throw new Error(message);
  }
  if (data === null) throw new Error('Máy chủ trả về dữ liệu không hợp lệ. Kiểm tra API trên Vercel.');
  return data as T;
}

export const ensureAccount = (displayName: string, loginMethod: 'google' | 'email') => request<{code:string;displayName:string}>('/api/account', { action: 'ensure', displayName, loginMethod });
export const getAccount = () => request<AccountData>('/api/account');
export const getWalletStatus = () => request<{balance:number;accountCode:string}>('/api/account?action=status');
export const listDonations = () => request<Donation[]>('/api/shop?action=donations');
export const createTopup = (data: {name:string;contact:string;amount:number}) => request<Topup>('/api/shop', {action:'topup', ...data});
export const createOrder = (data: {accountId:string;contact:string;note:string;payWithWallet:boolean;items:OrderItem[]}) => request<Order>('/api/shop', {action:'order', ...data});
export const createSupport = (data: {name:string;contact:string;message:string}) => request<Ticket>('/api/shop', {action:'support', ...data});
export const createDonation = (data: {name:string;amount:number;message:string}) => request<Donation>('/api/shop', {action:'donation', ...data});
export const approveTopup = (id: string, action: 'approve' | 'reject' = 'approve') => request<{id:string}>('/api/approve-topup', {id, action});

export const analyzeTopupReceipt = (topupId: string, imageData: string) =>
  request<{analysis:string;verdict:"match"|"mismatch"|"uncertain";note:string;imageSaved:boolean;imageDeleted:boolean}>('/api/verify-topup-image', {topupId,imageData});
