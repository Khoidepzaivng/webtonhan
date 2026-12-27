import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db, fail, isAdmin, requireUser } from './_lib/firebaseAdmin.js';
import { hasAdminSession } from './_lib/adminSession.js';
export default async function handler(req:VercelRequest,res:VercelResponse){
  try{
    const panelSession=hasAdminSession(req);
    const user=panelSession ? {uid:'__admin_panel__'} : await requireUser(req);
    if(!panelSession && !isAdmin(user.uid)) return res.status(403).json({error:'Chỉ tài khoản admin được duyệt nạp tiền.'});
    if(req.method!=='POST') return res.status(405).json({error:'Method not allowed'});
    const id=String(req.body?.id||''); if(!id) throw new Error('Thiếu mã yêu cầu nạp.');
    const store=db(); const topupRef=store.collection('topups').doc(id); let result:any;
    await store.runTransaction(async tx=>{
      const topupSnap=await tx.get(topupRef); if(!topupSnap.exists) throw new Error('Không tìm thấy yêu cầu nạp tiền.');
      const topup=topupSnap.data()!; if(topup.status==='da-nap') throw new Error('Yêu cầu này đã được cộng tiền trước đó.');
      const userRef=store.collection('users').doc(topup.uid); const profile=await tx.get(userRef); if(!profile.exists) throw new Error('Không tìm thấy tài khoản nhận tiền.');
      const balance=Number(profile.data()?.balance||0)+Number(topup.amount||0); tx.update(userRef,{balance,updatedAt:new Date().toISOString()});
      tx.update(topupRef,{status:'da-nap',approvedAt:new Date().toISOString(),approvedBy:user.uid});
      tx.update(userRef.collection('topups').doc(id),{status:'da-nap',approvedAt:new Date().toISOString(),approvedBy:user.uid});
      result={id,uid:topup.uid,amount:topup.amount,balance,status:'da-nap'};
    });
    return res.status(200).json(result);
  }catch(e){return fail(res,e,400);}
}
