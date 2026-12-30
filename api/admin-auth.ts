import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createHash } from 'node:crypto';
import { db } from './_lib/firebaseAdmin.js';
import { clearAdminCookie, hasAdminSession, issueAdminCookie, loginAdmin } from './_lib/adminSession.js';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 8;

function clientAddress(req: VercelRequest) {
  const real = String(req.headers['x-real-ip'] || '').trim();
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return (real || forwarded || 'unknown').slice(0, 100);
}

async function recordLoginAttempt(req: VercelRequest, valid: boolean) {
  const key = createHash('sha256').update(clientAddress(req)).digest('hex');
  const store = db();
  const ref = store.collection('adminLoginAttempts').doc(key);
  const now = Date.now();
  return store.runTransaction(async tx => {
    const snap = await tx.get(ref);
    const data = snap.data() || {};
    const blockedUntil = Number(data.blockedUntil || 0);
    if (blockedUntil > now) return { blocked: true, retryAfter: Math.ceil((blockedUntil - now) / 1000) };

    const startedAt = Number(data.windowStartedAt || 0);
    const inWindow = startedAt > 0 && now >= startedAt && now - startedAt < WINDOW_MS;
    if (valid) {
      tx.delete(ref);
      return { blocked: false, retryAfter: 0 };
    }

    const failures = (inWindow ? Number(data.failures || 0) : 0) + 1;
    const nextBlockedUntil = failures >= MAX_FAILURES ? now + WINDOW_MS : 0;
    tx.set(ref, {
      windowStartedAt: inWindow ? startedAt : now,
      failures,
      blockedUntil: nextBlockedUntil,
      updatedAt: now,
    });
    return { blocked: nextBlockedUntil > now, retryAfter: nextBlockedUntil > now ? WINDOW_MS / 1000 : 0 };
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ authenticated: hasAdminSession(req) });
  if (req.method === 'DELETE') { clearAdminCookie(res); return res.status(200).json({ ok: true }); }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const username = String(req.body?.username || '').slice(0, 50);
    const password = String(req.body?.password || '').slice(0, 256);
    const valid = loginAdmin(username, password);
    const attempt = await recordLoginAttempt(req, valid);
    if (attempt.blocked) {
      res.setHeader('Retry-After', String(attempt.retryAfter));
      return res.status(429).json({ error: 'Quá nhiều lần đăng nhập không thành công. Vui lòng thử lại sau 15 phút.' });
    }
    if (!valid) return res.status(401).json({ error: 'Tên đăng nhập hoặc mật khẩu không chính xác.' });
    issueAdminCookie(res);
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Admin authentication unavailable:', error instanceof Error ? error.name : 'unknown');
    return res.status(503).json({ error: 'Đăng nhập Admin tạm thời không khả dụng. Kiểm tra cấu hình máy chủ.' });
  }
}
