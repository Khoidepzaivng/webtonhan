import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db, fail } from './_lib/firebaseAdmin.js';
import { hasAdminSession } from './_lib/adminSession.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    if (!hasAdminSession(req)) return res.status(401).json({ error: 'Phiên admin hết hạn. Hãy đăng nhập lại.' });

    const body = req.body || {};
    const action = String(body.action || '');
    const code = String(body.tnCode || '').trim().toUpperCase();
    if (!/^TN-\d{6}$/.test(code)) return res.status(400).json({ error: 'Mã tài khoản phải có dạng TN-123456.' });

    const store = db();
    const codeSnap = await store.collection('tnCodes').doc(code).get();
    if (!codeSnap.exists) return res.status(404).json({ error: 'Không tìm thấy mã tài khoản này.' });
    const uid = String(codeSnap.data()?.uid || '');
    if (!uid) return res.status(404).json({ error: 'Mã tài khoản chưa liên kết người dùng.' });
    const userRef = store.collection('users').doc(uid);
    const userSnap = await userRef.get();
    if (!userSnap.exists || String(userSnap.data()?.tnCode || '').toUpperCase() !== code) {
      return res.status(404).json({ error: 'Không tìm thấy hồ sơ hợp lệ cho mã tài khoản này.' });
    }
    const profile = userSnap.data()!;

    if (action === 'lookup') {
      return res.status(200).json({
        tnCode: code,
        displayName: String(profile.displayName || 'Chưa đặt tên').slice(0, 80),
        balance: Number(profile.balance || 0)
      });
    }

    if (action !== 'credit') return res.status(400).json({ error: 'Thao tác không hợp lệ.' });
    const amount = Number(body.amount);
    const note = String(body.note || '').trim().slice(0, 160);
    const requestId = String(body.requestId || '');
    if (!Number.isSafeInteger(amount) || amount < 1000 || amount > 100000000) {
      return res.status(400).json({ error: 'Số tiền cộng phải từ 1.000đ đến 100.000.000đ.' });
    }
    if (!/^[a-zA-Z0-9_-]{16,80}$/.test(requestId)) {
      return res.status(400).json({ error: 'Mã giao dịch không hợp lệ. Hãy thử lại.' });
    }

    const now = new Date().toISOString();
    const ledgerRef = store.collection('adminCredits').doc(requestId);
    const topupId = 'admin_' + requestId;
    const topupRef = store.collection('topups').doc(topupId);
    const userTopupRef = userRef.collection('topups').doc(topupId);
    let result: any;

    await store.runTransaction(async tx => {
      const [ledgerSnap, freshUser] = await Promise.all([tx.get(ledgerRef), tx.get(userRef)]);
      if (ledgerSnap.exists) throw new Error('Giao dịch này đã được xử lý, không cộng tiền lần nữa.');
      if (!freshUser.exists || String(freshUser.data()?.tnCode || '').toUpperCase() !== code) {
        throw new Error('Hồ sơ tài khoản đã thay đổi hoặc không còn hợp lệ.');
      }
      const oldBalance = Number(freshUser.data()?.balance || 0);
      const balance = oldBalance + amount;
      if (!Number.isSafeInteger(balance)) throw new Error('Số dư mới không hợp lệ.');
      const record = {
        code: 'ADMIN-' + requestId.slice(0, 8).toUpperCase(),
        tnCode: code,
        uid,
        name: String(freshUser.data()?.displayName || 'Người dùng').slice(0, 80),
        contact: 'Cộng ví thủ công bởi admin',
        amount,
        note,
        status: 'da-nap',
        source: 'admin-manual-credit',
        createdAt: now,
        approvedAt: now,
        approvedBy: 'admin'
      };
      tx.update(userRef, { balance, updatedAt: now });
      tx.create(ledgerRef, { tnCode: code, uid, amount, note, previousBalance: oldBalance, newBalance: balance, createdAt: now, createdBy: 'admin' });
      tx.create(topupRef, record);
      tx.create(userTopupRef, record);
      result = { tnCode: code, amount, previousBalance: oldBalance, balance, transactionCode: record.code };
    });

    return res.status(200).json(result);
  } catch (e: any) {
    const message = String(e?.message || 'Không thể cộng tiền.');
    return res.status(message.includes('đã được xử lý') ? 409 : 400).json({ error: message });
  }
}
