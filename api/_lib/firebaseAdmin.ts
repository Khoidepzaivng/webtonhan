import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { createHash } from 'node:crypto';
function adminApp() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error('Thiếu FIREBASE_SERVICE_ACCOUNT_JSON trên Vercel.');
  const serviceAccount = JSON.parse(raw);
  const projectId = process.env.FIREBASE_PROJECT_ID || serviceAccount.project_id;
  const storageBucket = process.env.FIREBASE_STORAGE_BUCKET || process.env.VITE_FIREBASE_STORAGE_BUCKET || `${projectId}.firebasestorage.app`;
  return initializeApp({ credential: cert(serviceAccount), projectId, storageBucket });
}
export const adminAuth = () => getAuth(adminApp());
export const db = () => getFirestore(adminApp());
function clientIp(req: any) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return (forwarded || String(req.headers['x-real-ip'] || '').trim()).replace(/^::ffff:/i, '').slice(0, 80);
}
export function ipFingerprint(ip: string) { return ip ? createHash('sha256').update(ip).digest('hex') : ''; }
function maskIp(ip: string) {
  if (!ip) return '';
  if (ip.includes('.')) return ip.split('.').slice(0, 3).join('.') + '.x';
  if (ip.includes(':')) return ip.split(':').slice(0, 4).join(':') + '::/64';
  return 'Không xác định';
}
function activeUntil(data: any, now: number) {
  if (!data?.active) return false;
  if (!data.banUntil) return true;
  const until = new Date(data.banUntil).getTime();
  return Number.isFinite(until) && until > now;
}
export async function requireUser(req: any) {
  const rawHeader = req.headers.authorization;
  const header = Array.isArray(rawHeader) ? (rawHeader[0] || '') : (rawHeader || '');
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) throw new Error('Bạn cần đăng nhập lại.');
  const decoded = await adminAuth().verifyIdToken(match[1]);
  const store = db(), now = Date.now(), ip = clientIp(req), hash = ipFingerprint(ip);
  const [banSnap, ipSnap] = await Promise.all([
    store.collection('userModeration').doc(decoded.uid).get(),
    hash ? store.collection('ipBlocks').doc(hash).get() : Promise.resolve(null)
  ]);
  if (activeUntil(banSnap.data(), now)) {
    const data = banSnap.data()!;
    throw new Error(data.banUntil ? 'Tài khoản của bạn đang bị tạm khóa đến ' + new Date(data.banUntil).toLocaleString('vi-VN') + '. Lý do: ' + String(data.reason || 'Vi phạm quy định.') : 'Tài khoản của bạn đã bị khóa vĩnh viễn. Lý do: ' + String(data.reason || 'Vi phạm quy định.'));
  }
  if (activeUntil(ipSnap?.data(), now)) throw new Error('Kết nối mạng này đang bị chặn do vi phạm quy định. Vui lòng liên hệ quản trị viên để được xem xét.');
  if (hash) {
    const ref = store.collection('users').doc(decoded.uid), snap = await ref.get(), p = snap.data() || {};
    if (snap.exists && (p.lastSeenIpHash !== hash || now - Number(p.lastSeenAt || 0) > 600000)) {
      await ref.set({ lastSeenIpHash: hash, lastSeenIpMasked: maskIp(ip), lastSeenAt: now }, { merge: true });
    }
  }
  return decoded;
}
export function isAdmin(uid: string) { return Boolean(process.env.ADMIN_UID && uid === process.env.ADMIN_UID); }
export function fail(res: any, error: unknown, status = 400) {
  const message = error instanceof Error ? error.message : 'Có lỗi xảy ra.';
  const blocked = /đang bị tạm khóa|bị khóa vĩnh viễn|kết nối mạng này đang bị chặn/i.test(message);
  res.status(blocked ? 403 : status).json({ error: message, code: blocked ? 'ACCOUNT_BLOCKED' : undefined });
}

export const receiptBucket = () => getStorage(adminApp()).bucket();
