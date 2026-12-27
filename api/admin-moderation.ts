import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db } from './_lib/firebaseAdmin.js';
import { hasAdminSession } from './_lib/adminSession.js';
const durations: Record<string, number | null> = { '1d': 1, '3d': 3, '7d': 7, '30d': 30, permanent: null };
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    if (!hasAdminSession(req)) return res.status(401).json({ error: 'Phiên admin hết hạn. Hãy đăng nhập lại.' });
    const store = db(), body = req.body || {}, action = String(body.action || '');
    if (action === 'reset_all') {
      if (body.confirm !== 'RESET_ALL_ACCOUNT_BANS') return res.status(400).json({ error: 'Thiếu xác nhận reset trạng thái khóa.' });
      const now = new Date().toISOString();
      let moderationReset = 0, ipBlocksReset = 0;
      for (const collectionName of ['userModeration', 'ipBlocks']) {
        const snap = await store.collection(collectionName).get();
        for (let i = 0; i < snap.docs.length; i += 450) {
          const batch = store.batch();
          for (const doc of snap.docs.slice(i, i + 450)) {
            batch.set(doc.ref, { active: false, banUntil: null, reason: '', resetAt: now, resetBy: 'admin-bulk-reset' }, { merge: true });
            if (collectionName === 'userModeration') moderationReset++; else ipBlocksReset++;
          }
          await batch.commit();
        }
      }
      return res.status(200).json({ ok: true, moderationReset, ipBlocksReset, message: 'Đã gỡ trạng thái khóa tài khoản và chặn IP; dữ liệu ví, đơn hàng, lịch sử và đăng nhập được giữ nguyên.' });
    }
    const code = String(body.tnCode || '').trim().toUpperCase();
    if (!/^TN-\d{6}$/.test(code)) return res.status(400).json({ error: 'Mã tài khoản phải có dạng TN-123456.' });
    const codeSnap = await store.collection('tnCodes').doc(code).get();
    if (!codeSnap.exists) return res.status(404).json({ error: 'Không tìm thấy mã tài khoản.' });
    const uid = String(codeSnap.data()?.uid || '');
    if (!uid) return res.status(404).json({ error: 'Mã TN chưa liên kết UID.' });
    const userRef = store.collection('users').doc(uid), userSnap = await userRef.get();
    if (!userSnap.exists || String(userSnap.data()?.tnCode || '').toUpperCase() !== code) return res.status(404).json({ error: 'Hồ sơ người dùng không hợp lệ.' });
    const user = userSnap.data() || {}, modRef = store.collection('userModeration').doc(uid), modSnap = await modRef.get(), moderation = modSnap.data() || {};
    if (action === 'lookup') {
      const active = Boolean(moderation.active && (!moderation.banUntil || new Date(moderation.banUntil).getTime() > Date.now()));
      return res.status(200).json({ tnCode: code, uid, displayName: String(user.displayName || 'Chưa đặt tên'), email: String(user.email || ''), balance: Number(user.balance || 0), active, banUntil: moderation.banUntil || null, reason: moderation.reason || '', lastSeenIpMasked: user.lastSeenIpMasked || '', canBlockIp: Boolean(user.lastSeenIpHash) });
    }
    if (action === 'ban') {
      const duration = String(body.duration || '1d');
      if (!(duration in durations)) return res.status(400).json({ error: 'Thời hạn khóa không hợp lệ.' });
      const reason = String(body.reason || '').trim().slice(0, 300);
      if (reason.length < 5) return res.status(400).json({ error: 'Hãy nhập lý do khóa ít nhất 5 ký tự.' });
      const days = durations[duration], banUntil = days === null ? null : new Date(Date.now() + days * 86400000).toISOString();
      const blockIp = Boolean(body.blockIp && user.lastSeenIpHash), now = new Date().toISOString(), notificationRef = userRef.collection('notifications').doc();
      const batch = store.batch();
      batch.set(modRef, { uid, tnCode: code, active: true, banUntil, reason, blockIp, updatedAt: now, updatedBy: 'admin', createdAt: moderation.createdAt || now });
      batch.set(notificationRef, { type: 'security', title: 'Tài khoản bị khóa', message: banUntil ? 'Tài khoản của bạn bị tạm khóa đến ' + new Date(banUntil).toLocaleString('vi-VN') + '. Lý do: ' + reason : 'Tài khoản của bạn đã bị khóa vĩnh viễn. Lý do: ' + reason, createdAt: now, read: false });
      if (blockIp) batch.set(store.collection('ipBlocks').doc(String(user.lastSeenIpHash)), { active: true, uid, tnCode: code, banUntil, reason, updatedAt: now });
      await batch.commit();
      return res.status(200).json({ ok: true, tnCode: code, banUntil, blockIp });
    }
    if (action === 'unban') {
      const now = new Date().toISOString(), notificationRef = userRef.collection('notifications').doc(), batch = store.batch();
      batch.set(modRef, { uid, tnCode: code, active: false, banUntil: null, reason: '', updatedAt: now, updatedBy: 'admin' }, { merge: true });
      batch.set(notificationRef, { type: 'security', title: 'Tài khoản đã được mở khóa', message: 'Quyền truy cập tài khoản của bạn đã được khôi phục.', createdAt: now, read: false });
      if (user.lastSeenIpHash) batch.set(store.collection('ipBlocks').doc(String(user.lastSeenIpHash)), { active: false, uid, tnCode: code, updatedAt: now }, { merge: true });
      await batch.commit();
      return res.status(200).json({ ok: true, tnCode: code });
    }
    return res.status(400).json({ error: 'Thao tác không hợp lệ.' });
  } catch (e: any) {
    return res.status(400).json({ error: String(e?.message || 'Không thể xử lý kiểm duyệt.') });
  }
}
