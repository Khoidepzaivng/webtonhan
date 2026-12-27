import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db, fail, requireUser } from './_lib/firebaseAdmin.js';
import { SHOP_SERVICES } from '../shared/catalog.js';

const catalog: Record<string, {name:string;price:number}> = Object.fromEntries(
  SHOP_SERVICES.map(({ id, name, price }) => [id, { name, price }])
);
const stamp = () => new Date().toISOString();
const shortCode = (prefix: string) => `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,6).toUpperCase()}`;
async function saveForUser(uid:string, collection:string, id:string, data:any) {
  const store=db(); const payload={...data,uid,id,createdAt:data.createdAt || stamp()};
  const batch=store.batch(); batch.set(store.collection(collection).doc(id),payload); batch.set(store.collection('users').doc(uid).collection(collection).doc(id),payload); await batch.commit(); return payload;
}
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const user=await requireUser(req); const uid=user.uid; const store=db();
    if (req.method==='GET' && req.query.action==='donations') {
      const snap=await store.collection('donations').orderBy('createdAt','desc').limit(100).get();
      // The public leaderboard only needs display fields. Never expose UID or private account data.
      return res.status(200).json(snap.docs.map(d=>{
        const data=d.data();
        return {id:d.id,name:String(data.name||'Người dùng').slice(0,80),amount:Number(data.amount||0),message:String(data.message||'').slice(0,300),createdAt:data.createdAt||''};
      }));
    }
    if (req.method!=='POST') return res.status(405).json({error:'Method not allowed'});
    const b=req.body || {}; const profile=(await store.collection('users').doc(uid).get()).data();
    if (!profile) return res.status(404).json({error:'Không tìm thấy hồ sơ người dùng.'});
    if (b.action==='topup') {
      const amount=Number(b.amount);
      const name=String(b.name||profile.displayName||'').trim().slice(0,80);
      const contact=String(b.contact||'').trim().slice(0,120);
      if (!Number.isInteger(amount)||amount<10000||amount>100000000) throw new Error('Số tiền nạp không hợp lệ.');
      if (!name || !contact) throw new Error('Vui lòng nhập tên và số Zalo để shop xác nhận nạp tiền.');
      const id=store.collection('topups').doc().id;
      const requestCode=`TN-${Math.random().toString(36).slice(2,8).toUpperCase()}`;
      const doc=await saveForUser(uid,'topups',id,{code:requestCode,tnCode:profile.tnCode,name,contact,amount,status:'cho-xac-nhan',createdAt:stamp()});
      // Email is sent server-side; missing provider config never blocks the customer's top-up request.
      const mailKey=process.env.RESEND_API_KEY;
      if(mailKey){
        const base=(process.env.APP_URL||'https://webtonhan.vercel.app').replace(/\/$/,'');
        const adminUrl=base+'/adminonggiabatcoctrecon%40webtonhan/?topup='+encodeURIComponent(id);
        const html=`<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#172033"><h2>ROYAL GAMING · Yêu cầu nạp tiền mới</h2><p>Mã yêu cầu: <b>${requestCode}</b></p><p>Mã tài khoản: <b>${String(profile.tnCode||'')}</b></p><p>Khách hàng: ${name.replace(/[&<>"]/g,'')}</p><p>Liên hệ: ${contact.replace(/[&<>"]/g,'')}</p><p>Số tiền: <b>${amount.toLocaleString('vi-VN')}đ</b></p><p>Trạng thái: Chờ xác nhận</p><p><a href="${adminUrl}">Mở phiên kiểm tra yêu cầu trong Admin</a></p><p>Chỉ xác nhận sau khi tự kiểm tra giao dịch đã vào tài khoản nhận tiền.</p></div>`;
        try{const mail=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+mailKey,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.RESEND_FROM_EMAIL||'ROYAL GAMING <onboarding@resend.dev>',to:['Nhanlam09ghj@gmail.com','ytbkhoi0@gmail.com'],subject:'[ROYAL GAMING] Nạp tiền mới · '+requestCode,html})});if(!mail.ok)console.error('Topup email failed',mail.status,await mail.text());}
        catch(mailError){console.error('Topup email error',mailError);}
      }
      return res.status(200).json(doc);
    }
    if (b.action==='order') {
      const items=Array.isArray(b.items)?b.items:[]; if (!items.length||items.length>50) throw new Error('Giỏ hàng không hợp lệ.');
      const clean=items.map((it:any)=>{const product=catalog[String(it.id)]; const qty=Number(it.qty); if(!product||!Number.isInteger(qty)||qty<1||qty>99) throw new Error('Dịch vụ hoặc số lượng không hợp lệ.'); return {id:String(it.id),name:product.name,price:product.price,qty};});
      const total=clean.reduce((sum:any,it:any)=>sum+it.price*it.qty,0); const id=store.collection('orders').doc().id; const orderCode=shortCode('TN');
      const userRef=store.collection('users').doc(uid); const orderData={code:orderCode,accountId:String(b.accountId||'').trim().slice(0,80),contact:String(b.contact||'').trim().slice(0,80),note:String(b.note||'').trim().slice(0,500),items:clean,total,status:'cho-xac-nhan',payment:b.payWithWallet?'vi':'zalo',createdAt:stamp()};
      if(!orderData.accountId||!orderData.contact) throw new Error('Vui lòng nhập ID Roblox và thông tin liên hệ.');
      await store.runTransaction(async tx=>{const profileSnap=await tx.get(userRef); const balance=Number(profileSnap.data()?.balance||0); if(b.payWithWallet&&balance<total) throw new Error('Số dư ví không đủ.'); if(b.payWithWallet) tx.update(userRef,{balance:balance-total,updatedAt:stamp()}); const root=store.collection('orders').doc(id); tx.create(root,{...orderData,id,uid}); tx.create(userRef.collection('orders').doc(id),{...orderData,id,uid});});
      return res.status(200).json({id,uid,...orderData});
    }
    if (b.action==='support') {
      const name=String(b.name||profile.displayName||'').trim().slice(0,80), contact=String(b.contact||'').trim().slice(0,120), message=String(b.message||'').trim().slice(0,1000);
      if(!name||!contact||!message) throw new Error('Vui lòng điền đầy đủ nội dung hỗ trợ.');
      const id=store.collection('tickets').doc().id; return res.status(200).json(await saveForUser(uid,'tickets',id,{name,contact,message,createdAt:stamp()}));
    }
    if (b.action==='donation') {
      const amount=Number(b.amount); if(!Number.isInteger(amount)||amount<1000||amount>100000000) throw new Error('Số tiền Donate không hợp lệ.');
      const name=String(b.name||profile.displayName||'').trim().slice(0,80);
      if (!name) throw new Error('Vui lòng nhập tên hiển thị Donate.');
      const id=store.collection('donations').doc().id; return res.status(200).json(await saveForUser(uid,'donations',id,{name,amount,message:String(b.message||'').trim().slice(0,300),createdAt:stamp()}));
    }
    return res.status(400).json({error:'Không nhận diện được thao tác.'});
  } catch(e) { return fail(res,e,400); }
}
