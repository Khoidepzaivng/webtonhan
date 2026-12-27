import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db, fail, requireUser } from './_lib/firebaseAdmin.js';

const MODEL = 'meta/llama-3.2-90b-vision-instruct';
export default async function handler(req:VercelRequest,res:VercelResponse) {
  try {
    res.setHeader('Cache-Control','no-store');
    if(req.method!=='POST') return res.status(405).json({error:'Method not allowed'});
    const user=await requireUser(req);
    const topupId=String(req.body?.topupId||'');
    const imageData=String(req.body?.imageData||'');
    if(!topupId) return res.status(400).json({error:'Thiếu mã yêu cầu nạp tiền.'});
    if(!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(imageData) || imageData.length>7_000_000)
      return res.status(400).json({error:'Ảnh không hợp lệ hoặc vượt quá 5 MB.'});
    const store=db(), ref=store.collection('topups').doc(topupId), snap=await ref.get();
    if(!snap.exists || String(snap.data()?.uid||'')!==user.uid) return res.status(404).json({error:'Không tìm thấy yêu cầu nạp của bạn.'});
    const topup=snap.data()!;
    if(!['cho-xac-nhan','ai-review'].includes(String(topup.status))) return res.status(409).json({error:'Yêu cầu nạp này đã được xử lý.'});
    const key=process.env.NVIDIA_API_KEY;
    if(!key) return res.status(503).json({error:'Shop chưa cấu hình NVIDIA_API_KEY trên Vercel. Hãy báo Admin cấu hình khóa API trong Environment Variables.'});
    const response=await fetch('https://integrate.api.nvidia.com/v1/chat/completions',{
      method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify({model:MODEL,temperature:0.1,max_tokens:700,stream:false,messages:[
        {role:'system',content:'Bạn là công cụ hỗ trợ kiểm tra biên lai chuyển khoản. Chỉ đọc thông tin nhìn thấy: số tiền, thời gian, mã giao dịch, ngân hàng, nội dung chuyển khoản. Đối chiếu số tiền dự kiến và mã yêu cầu được cung cấp. Không khẳng định ảnh thật/giả chỉ từ ảnh; ảnh có thể bị chỉnh sửa. Không bao giờ quyết định cộng tiền, khóa tài khoản hay từ chối thanh toán. Trả lời tiếng Việt, kết luận MATCH, MISMATCH hoặc UNCERTAIN và nêu giới hạn.'},
        {role:'user',content:[
          {type:'text',text:'Yêu cầu nạp: mã yêu cầu '+String(topup.code||topupId)+', mã tài khoản '+String(topup.tnCode||'')+', số tiền cần nhận '+Number(topup.amount||0)+' VND. Đọc ảnh và so sánh nội dung chuyển khoản. Nếu không nhìn rõ hoặc thiếu dữ liệu hãy chọn UNCERTAIN. Không coi ảnh chụp màn hình là bằng chứng tiền đã vào tài khoản.'},
          {type:'image_url',image_url:{url:imageData}}
        ]}
      ]})
    });
    if(!response.ok) { console.error('NVIDIA vision failed',response.status); return res.status(502).json({error:'NVIDIA AI không xử lý được ảnh lúc này.'}); }
    const payload:any=await response.json();
    const analysis=String(payload?.choices?.[0]?.message?.content||'').slice(0,5000);
    if(!analysis) throw new Error('AI không trả về kết quả phân tích.');
    const upper=analysis.toUpperCase();
    const verdict=upper.includes('MISMATCH')?'mismatch':upper.includes('MATCH')?'match':'uncertain';
    const now=new Date().toISOString();
    await ref.set({status:'ai-review',receiptAI:{analysis,verdict,model:MODEL,reviewedAt:now}}, {merge:true});
    await store.collection('users').doc(user.uid).collection('topups').doc(topupId).set({status:'ai-review',receiptAI:{analysis,verdict,model:MODEL,reviewedAt:now}},{merge:true});
    return res.status(200).json({analysis,verdict,note:'Kết quả AI không thay thế sao kê ngân hàng hoặc xác nhận tiền thực nhận của Admin.'});
  } catch(e) { return fail(res,e,400); }
}