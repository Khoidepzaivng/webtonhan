import type { VercelRequest, VercelResponse } from '@vercel/node';
import { clearAdminCookie, hasAdminSession, issueAdminCookie, loginAdmin } from './_lib/adminSession.js';

export default async function handler(req:VercelRequest,res:VercelResponse) {
  res.setHeader('Cache-Control','no-store');
  if(req.method==='GET') return res.status(200).json({authenticated:hasAdminSession(req)});
  if(req.method==='DELETE') { clearAdminCookie(res); return res.status(200).json({ok:true}); }
  if(req.method!=='POST') return res.status(405).json({error:'Method not allowed'});
  const b=req.body||{};
  if(!loginAdmin(String(b.username||''),String(b.password||''))) {
    return res.status(401).json({error:'Tên đăng nhập hoặc mật khẩu không chính xác.'});
  }
  issueAdminCookie(res);
  return res.status(200).json({ok:true});
}
