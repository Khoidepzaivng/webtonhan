import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

function adminApp() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error('Thiếu FIREBASE_SERVICE_ACCOUNT_JSON trên Vercel.');
  const serviceAccount = JSON.parse(raw);
  return initializeApp({ credential: cert(serviceAccount), projectId: process.env.FIREBASE_PROJECT_ID || serviceAccount.project_id });
}
export const adminAuth = () => getAuth(adminApp());
export const db = () => getFirestore(adminApp());
export async function requireUser(req: any) {
  const rawHeader = req.headers.authorization;
  const header = Array.isArray(rawHeader) ? (rawHeader[0] || '') : (rawHeader || '');
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) throw new Error('Bạn cần đăng nhập lại.');
  return adminAuth().verifyIdToken(match[1]);
}
export function isAdmin(uid: string) { return Boolean(process.env.ADMIN_UID && uid === process.env.ADMIN_UID); }
export function fail(res: any, error: unknown, status = 400) {
  const message = error instanceof Error ? error.message : 'Có lỗi xảy ra.';
  res.status(status).json({ error: message });
}
