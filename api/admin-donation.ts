import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db, fail } from './_lib/firebaseAdmin.js';
import { hasAdminSession } from './_lib/adminSession.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!hasAdminSession(req)) return res.status(403).json({ error: 'Chỉ Admin đã đăng nhập mới được duyệt Donate.' });

  try {
    const id = String(req.body?.id || '').trim();
    const action = String(req.body?.action || '');
    if (!id) throw new Error('Thiếu mã yêu cầu Donate.');
    if (!['approve', 'reject'].includes(action)) throw new Error('Thao tác không hợp lệ.');

    const store = db();
    const donationRef = store.collection('donations').doc(id);
    let result: any;
    await store.runTransaction(async tx => {
      const snap = await tx.get(donationRef);
      if (!snap.exists) throw new Error('Không tìm thấy yêu cầu Donate.');
      const donation = snap.data() || {};
      const status = String(donation.status || 'cho-xac-nhan');
      if (status !== 'cho-xac-nhan') throw new Error('Yêu cầu Donate đã được xử lý.');
      const uid = String(donation.uid || '');
      const mirrorRef = uid ? store.collection('users').doc(uid).collection('donations').doc(id) : null;
      if (mirrorRef) await tx.get(mirrorRef);

      const now = new Date().toISOString();
      const nextStatus = action === 'approve' ? 'da-xac-nhan' : 'tu-choi';
      const update = {
        status: nextStatus,
        reviewedAt: now,
        reviewedBy: 'admin-panel',
        ...(action === 'approve' ? { approvedAt: now } : { rejectedAt: now }),
      };
      tx.update(donationRef, update);
      if (mirrorRef) tx.set(mirrorRef, update, { merge: true });
      result = { id, status: nextStatus, amount: Number(donation.amount || 0) };
    });
    return res.status(200).json(result);
  } catch (error) {
    return fail(res, error, 400);
  }
}
