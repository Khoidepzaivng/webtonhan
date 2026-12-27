import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db, fail, requireUser } from './_lib/firebaseAdmin.js';

const catalog: Record<string, {name:string;price:number}> = {
  'full-vo':{name:'Lấy Full Vỏ',price:150000}, 'good':{name:'Lấy Good',price:20000}, 'huyet-quy':{name:'Lấy Huyết Quỷ Thuật (ko tính tim)',price:10000},
  'combat-v2':{name:'Combat V2',price:30000}, 'cdk':{name:'Song Kiếm (CDK) Full',price:30000}, 'tam-bao':{name:'Tam Bảo Kiếm Full',price:40000},
  'yama':{name:'Yama / Tusita',price:10000}, 'luoi-hai':{name:'Lưỡi Hái / Gitar',price:15000}, 'mo-neo':{name:'Mỏ Neo / Dragon Stom / Dragon Huts',price:30000},
  'beli-10':{name:'Beli 10M',price:5000}, 'beli-20':{name:'Beli 20M',price:10000}, 'beli-30':{name:'Beli 30M',price:15000}, 'beli-40':{name:'Beli 40M',price:20000},
  'raid-thuong':{name:'Raid Thường',price:10000}, 'raid-mochi':{name:'Raid Mochi',price:20000}, 'loi-v2':{name:'Lôi V2',price:40000}, 'control-v2':{name:'Control V2',price:150000},
  'keo-tym':{name:'Kéo Tym về Tiki / Hidra',price:20000}, 'gat-can':{name:'Gạt Cần',price:25000}, 'gear-123':{name:'Gear 1 / 2 / 3 (mỗi Gear)',price:15000},
  'full-gear':{name:'Full Gear',price:100000}, 'toc-ca':{name:'Tộc Cá (Full)',price:50000}, 'nguoi-may':{name:'Người Máy (Full)',price:200000},
  'lv1-max':{name:'Cày Lv 1 - Max',price:90000}, 'lv700-max':{name:'Cày Lv 700 - Max',price:50000}, 'lv1500-max':{name:'Cày Lv 1500 - Max',price:30000},
  'lv1800-3000':{name:'Cày Lv 1800 - 3000',price:75000}, 'combo':{name:'COMBO: Lv Max + Sougutar + CDK + Gạt Cần + 1 Tộc V4',price:250000}
};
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
      return res.status(200).json(snap.docs.map(d=>({id:d.id,...d.data()})));
    }
    if (req.method!=='POST') return res.status(405).json({error:'Method not allowed'});
    const b=req.body || {}; const profile=(await store.collection('users').doc(uid).get()).data();
    if (!profile) return res.status(404).json({error:'Không tìm thấy hồ sơ người dùng.'});
    if (b.action==='topup') {
      const amount=Number(b.amount); if (!Number.isInteger(amount)||amount<10000||amount>100000000) throw new Error('Số tiền nạp không hợp lệ.');
      const id=store.collection('topups').doc().id;
      const doc=await saveForUser(uid,'topups',id,{code:shortCode('NAP'),tnCode:profile.tnCode,name:String(b.name||profile.displayName).slice(0,80),contact:String(b.contact||'').slice(0,120),amount,status:'cho-xac-nhan',createdAt:stamp()});
      return res.status(200).json(doc);
    }
    if (b.action==='order') {
      const items=Array.isArray(b.items)?b.items:[]; if (!items.length||items.length>50) throw new Error('Giỏ hàng không hợp lệ.');
      const clean=items.map((it:any)=>{const product=catalog[String(it.id)]; const qty=Number(it.qty); if(!product||!Number.isInteger(qty)||qty<1||qty>99) throw new Error('Dịch vụ hoặc số lượng không hợp lệ.'); return {id:String(it.id),name:product.name,price:product.price,qty};});
      const total=clean.reduce((sum:any,it:any)=>sum+it.price*it.qty,0); const id=store.collection('orders').doc().id; const orderCode=shortCode('TN');
      const userRef=store.collection('users').doc(uid); const orderData={code:orderCode,accountId:String(b.accountId||'').slice(0,80),contact:String(b.contact||'').slice(0,80),note:String(b.note||'').slice(0,500),items:clean,total,status:'cho-xac-nhan',payment:b.payWithWallet?'vi':'zalo',createdAt:stamp()};
      if(!orderData.accountId||!orderData.contact) throw new Error('Vui lòng nhập ID Roblox và thông tin liên hệ.');
      await store.runTransaction(async tx=>{const profileSnap=await tx.get(userRef); const balance=Number(profileSnap.data()?.balance||0); if(b.payWithWallet&&balance<total) throw new Error('Số dư ví không đủ.'); if(b.payWithWallet) tx.update(userRef,{balance:balance-total,updatedAt:stamp()}); const root=store.collection('orders').doc(id); tx.create(root,{...orderData,id,uid}); tx.create(userRef.collection('orders').doc(id),{...orderData,id,uid});});
      return res.status(200).json({id,uid,...orderData});
    }
    if (b.action==='support') {
      const name=String(b.name||profile.displayName).slice(0,80), contact=String(b.contact||'').slice(0,120), message=String(b.message||'').slice(0,1000);
      if(!name||!contact||!message) throw new Error('Vui lòng điền đầy đủ nội dung hỗ trợ.');
      const id=store.collection('tickets').doc().id; return res.status(200).json(await saveForUser(uid,'tickets',id,{name,contact,message,createdAt:stamp()}));
    }
    if (b.action==='donation') {
      const amount=Number(b.amount); if(!Number.isInteger(amount)||amount<1000||amount>100000000) throw new Error('Số tiền Donate không hợp lệ.');
      const id=store.collection('donations').doc().id; return res.status(200).json(await saveForUser(uid,'donations',id,{name:String(b.name||profile.displayName).slice(0,80),amount,message:String(b.message||'').slice(0,300),createdAt:stamp()}));
    }
    return res.status(400).json({error:'Không nhận diện được thao tác.'});
  } catch(e) { return fail(res,e,400); }
}
