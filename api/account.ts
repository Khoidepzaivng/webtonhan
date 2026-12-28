import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db, fail, isAdmin, requireUser } from './_lib/firebaseAdmin.js';
import { hasAdminSession } from './_lib/adminSession.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  try {
    // Customer requests always carry a Firebase Bearer token and must be authorized by UID.
    // Only the standalone Admin Control Panel request (no customer Bearer token) may use the
    // separate signed Admin cookie. This prevents an Admin cookie in a shared browser from
    // elevating ordinary customer account requests to shop-wide access.
    const rawAuthorization = Array.isArray(req.headers.authorization)
      ? req.headers.authorization[0]
      : req.headers.authorization;
    const hasCustomerBearer = /^Bearer\s+\S+/i.test(String(rawAuthorization || ''));
    const adminSession = req.method === 'GET' && !hasCustomerBearer && hasAdminSession(req);
    const decoded = adminSession ? { uid: '__admin_panel__', email: 'admin', name: '관리자' } : await requireUser(req);
    const store = db();
    const userRef = store.collection('users').doc(decoded.uid);
    if (req.method === 'POST') {
      if (req.body?.action !== 'ensure') return res.status(400).json({ error: 'Yêu cầu không hợp lệ.' });
      const snap = await userRef.get();
      if (!snap.exists) {
        let code = '';
        for (let attempt = 0; attempt < 8; attempt++) {
          const candidate = `TN-${String(Math.floor(100000 + Math.random() * 900000))}`;
          const codeRef = store.collection('tnCodes').doc(candidate);
          try {
            await store.runTransaction(async tx => {
              const existing = await tx.get(codeRef);
              if (existing.exists) throw new Error('CODE_COLLISION');
              tx.create(codeRef, { uid: decoded.uid, createdAt: new Date().toISOString() });
              tx.create(userRef, { uid: decoded.uid, email: decoded.email || '', displayName: String(req.body.displayName || decoded.name || '').slice(0,80), tnCode: candidate, balance: 0, loginMethod: req.body.loginMethod === 'email' ? 'email' : 'google', createdAt: new Date().toISOString() });
            });
            code = candidate; break;
          } catch (e: any) { if (e.message !== 'CODE_COLLISION') throw e; }
        }
        if (!code) throw new Error('Không tạo được mã TN, vui lòng thử lại.');
      } else {
        await userRef.set({ uid: decoded.uid, email: decoded.email || '', displayName: String(req.body.displayName || decoded.name || snap.data()?.displayName || '').slice(0,80), loginMethod: req.body.loginMethod === 'email' ? 'email' : 'google', updatedAt: new Date().toISOString() }, { merge: true });
      }
      const data = (await userRef.get()).data()!;
      return res.status(200).json({ code: data.tnCode, displayName: data.displayName });
    }
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
    const profileSnap = adminSession ? null : await userRef.get();
    if (!adminSession && !profileSnap?.exists) return res.status(404).json({ error: 'Chưa khởi tạo hồ sơ tài khoản.' });
    const profile = profileSnap?.data() || {};
    if (req.query.action === 'status' && !adminSession) {
      return res.status(200).json({ balance: Number(profile.balance || 0), accountCode: String(profile.tnCode || '') });
    }
    const owner = adminSession || isAdmin(decoded.uid);
    const collect = async (name: string) => {
      const q = owner ? await store.collection(name).orderBy('createdAt','desc').limit(150).get() : await userRef.collection(name).orderBy('createdAt','desc').limit(100).get();
      return q.docs.map(d => {
        const raw = d.data();
        const safeData: any = { ...raw };
        const receiptStoragePath = String(safeData.receiptStoragePath || '');
        delete safeData.receiptStoragePath;
        return { id: d.id, ...safeData, ...(name === 'topups' ? { receiptImageAvailable: Boolean(receiptStoragePath) } : {}) };
      });
    };
    const [orders,tickets,donations,topups] = await Promise.all([collect('orders'),collect('tickets'),collect('donations'),collect('topups')]);
    return res.status(200).json({ isOwner: owner, balance: Number(profile.balance || 0), accountCode: profile.tnCode || '', loginMethod: String(profile.loginMethod || ''), email: profile.email || '', orders, tickets, donations, topups });
  } catch (e) { return fail(res, e, 401); }
}
