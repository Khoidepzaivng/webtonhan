import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db, fail, receiptBucket } from './_lib/firebaseAdmin.js';
import { hasAdminSession } from './_lib/adminSession.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (!hasAdminSession(req)) return res.status(403).json({ error: 'Chỉ Admin đã đăng nhập mới được xem hoặc xóa ảnh biên lai.' });

    const id = String(req.method === 'GET' ? req.query.id || '' : req.body?.id || '');
    if (!id || id.length > 160) return res.status(400).json({ error: 'Thiếu mã yêu cầu nạp hợp lệ.' });

    const store = db();
    const ref = store.collection('topups').doc(id);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: 'Không tìm thấy yêu cầu nạp tiền.' });
    const topup = snap.data()!;
    const objectPath = String(topup.receiptStoragePath || '');
    if (!objectPath || !objectPath.startsWith('topup-receipts/')) {
      return res.status(404).json({ error: 'Yêu cầu này không còn ảnh biên lai được lưu.' });
    }

    const file = receiptBucket().file(objectPath);
    if (req.method === 'GET') {
      const mime = String(topup.receiptMimeType || '');
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(mime)) {
        return res.status(415).json({ error: 'Định dạng ảnh không được hỗ trợ.' });
      }
      const [buffer] = await file.download();
      res.setHeader('Content-Type', mime);
      res.setHeader('Content-Length', String(buffer.length));
      res.setHeader('Content-Disposition', 'inline; filename="transfer-receipt"');
      return res.status(200).send(buffer);
    }

    if (req.method === 'POST') {
      if (String(req.body?.action || '') !== 'delete') {
        return res.status(400).json({ error: 'Thao tác không hợp lệ.' });
      }
      await file.delete({ ignoreNotFound: true });
      const now = new Date().toISOString();
      const update = { receiptStoragePath: '', receiptMimeType: '', receiptImageAvailable: false, receiptDeletedAt: now, receiptDeletedBy: 'admin-panel' };
      await ref.set(update, { merge: true });
      const uid = String(topup.uid || '');
      if (uid) await store.collection('users').doc(uid).collection('topups').doc(id).set(update, { merge: true });
      return res.status(200).json({ id, deleted: true });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error || '');
    if (/bucket.*does not exist|specified bucket does not exist|no such bucket/i.test(message)) {
      return res.status(503).json({ error: 'Firebase Storage chưa có bucket hoặc tên bucket cấu hình sai. Hãy tạo Storage bucket trong Firebase Console và đặt FIREBASE_STORAGE_BUCKET đúng tên bucket. NVIDIA AI vẫn có thể phân tích ảnh, nhưng Admin chưa thể mở ảnh đã lưu.' });
    }
    return fail(res, error, 400);
  }
}