import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db, fail } from './_lib/firebaseAdmin.js';
import { hasAdminSession } from './_lib/adminSession.js';

export default async function handler(req:VercelRequest,res:VercelResponse){
  try{
    res.setHeader('Cache-Control','no-store');
    if(req.method!=='POST') return res.status(405).json({error:'Method not allowed'});
    // Only the separately authenticated Admin Control Panel may approve/reject.
    // A customer Firebase session or a mistakenly configured ADMIN_UID is never sufficient.
    if(!hasAdminSession(req)) return res.status(403).json({error:'Chỉ phiên đăng nhập Admin Control Panel mới được duyệt nạp tiền.'});
    const id=String(req.body?.id||'');
    if(!id) throw new Error('Thiếu mã yêu cầu nạp.');
    const action=String(req.body?.action||'');
    if(!['approve','reject','not_received'].includes(action)) throw new Error('Thao tác không hợp lệ.');
    const store=db(), topupRef=store.collection('topups').doc(id);
    let result:any;
    await store.runTransaction(async tx=>{
      const snap=await tx.get(topupRef);
      if(!snap.exists) throw new Error('Không tìm thấy yêu cầu nạp tiền.');
      const topup=snap.data()!;
      if(!['cho-xac-nhan','ai-review'].includes(String(topup.status))) throw new Error('Yêu cầu này đã được xử lý hoặc không còn chờ xác nhận.');
      const uid=String(topup.uid||'');
      if(!uid) throw new Error('Yêu cầu nạp không có tài khoản nhận.');
      const userRef=store.collection('users').doc(uid);
      const mirrorRef=userRef.collection('topups').doc(id);
      const now=new Date().toISOString();
      if(action==='reject'){
        tx.update(topupRef,{status:'tu-choi',rejectedAt:now,rejectedBy:'admin-panel'});
        tx.set(mirrorRef,{status:'tu-choi',rejectedAt:now,rejectedBy:'admin-panel'},{merge:true});
        result={id,status:'tu-choi'};
        return;
      }
      if(action==='not_received'){
        const modRef=store.collection('userModeration').doc(uid);
        const modSnap=await tx.get(modRef);
        const old=modSnap.data()||{};
        const reason='Admin xác nhận chưa nhận được tiền cho yêu cầu '+String(topup.code||id)+'. Tài khoản đang bị tạm khóa để kiểm tra.';
        tx.set(modRef,{uid,tnCode:topup.tnCode||'',active:true,banUntil:null,reason,updatedAt:now,updatedBy:'admin-payment-review',createdAt:old.createdAt||now},{merge:true});
        tx.update(topupRef,{status:'chua-nhan-tien',reportedNotReceivedAt:now,reportedNotReceivedBy:'admin-panel'});
        tx.set(mirrorRef,{status:'chua-nhan-tien',reportedNotReceivedAt:now},{merge:true});
        const noticeRef=userRef.collection('notifications').doc();
        tx.set(noticeRef,{type:'security',title:'Tài khoản tạm khóa để xác minh thanh toán',message:'Shop xác nhận chưa nhận được tiền của yêu cầu '+String(topup.code||id)+'. Tài khoản tạm khóa trong khi kiểm tra. Vui lòng liên hệ shop để đối soát.',createdAt:now,read:false});
        result={id,uid,status:'chua-nhan-tien',accountLocked:true};
        return;
      }
      const profile=await tx.get(userRef);
      if(!profile.exists) throw new Error('Không tìm thấy tài khoản nhận tiền.');
      const balance=Number(profile.data()?.balance||0)+Number(topup.amount||0);
      tx.update(userRef,{balance,updatedAt:now});
      tx.update(topupRef,{status:'da-nap',approvedAt:now,approvedBy:'admin-panel'});
      tx.set(mirrorRef,{status:'da-nap',approvedAt:now,approvedBy:'admin-panel'},{merge:true});
      result={id,uid,amount:topup.amount,balance,status:'da-nap'};
    });
    return res.status(200).json(result);
  }catch(e){return fail(res,e,400);}
}