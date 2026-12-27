import { createHmac, timingSafeEqual, pbkdf2Sync } from 'node:crypto';

function cookieValue(req: any, name: string) {
  const raw = String(req.headers.cookie || '');
  const item = raw.split(';').map((x:string)=>x.trim()).find((x:string)=>x.startsWith(name+'='));
  return item ? decodeURIComponent(item.slice(name.length+1)) : '';
}
const b64url=(value:string)=>Buffer.from(value).toString('base64url');
function signature(value:string) {
  const secret=process.env.ADMIN_PANEL_SESSION_SECRET;
  if(!secret) throw new Error('Thiếu cấu hình phiên admin.');
  return createHmac('sha256',secret).update(value).digest('base64url');
}
export function hasAdminSession(req:any) {
  try {
    const token=cookieValue(req,'tn_admin_session');
    const [payload,sig]=token.split('.');
    if(!payload||!sig) return false;
    const expected=signature(payload);
    const a=Buffer.from(sig), b=Buffer.from(expected);
    if(a.length!==b.length||!timingSafeEqual(a,b)) return false;
    const data=JSON.parse(Buffer.from(payload,'base64url').toString('utf8'));
    return data.role==='admin' && Number(data.exp)>Date.now();
  } catch { return false; }
}
function verifyPassword(password:string) {
  const stored=process.env.ADMIN_PANEL_PASSWORD_HASH||'';
  const [scheme,iterations,salt,expected]=stored.split('$');
  if(scheme!=='pbkdf2'||!iterations||!salt||!expected) return false;
  const actual=pbkdf2Sync(password,Buffer.from(salt,'hex'),Number(iterations),32,'sha256').toString('hex');
  const a=Buffer.from(actual,'hex'), b=Buffer.from(expected,'hex');
  return a.length===b.length && timingSafeEqual(a,b);
}
export function issueAdminCookie(res:any) {
  const payload=b64url(JSON.stringify({role:'admin',exp:Date.now()+12*60*60*1000}));
  const token=payload+'.'+signature(payload);
  res.setHeader('Set-Cookie',`tn_admin_session=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200`);
}
export function clearAdminCookie(res:any) {
  res.setHeader('Set-Cookie','tn_admin_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0');
}
export function loginAdmin(username:string,password:string) {
  if(username!=='admin'||!verifyPassword(password)) return false;
  return true;
}
