import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db, fail, requireUser, receiptBucket } from './_lib/firebaseAdmin.js';

const MODEL = 'meta/llama-3.2-90b-vision-instruct';
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

function hasValidImageSignature(bytes: Buffer, mime: string) {
  if (mime === 'image/png') return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if (mime === 'image/jpeg') return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === 'image/webp') return bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  return false;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const user = await requireUser(req);
    const topupId = String(req.body?.topupId || '');
    const imageData = String(req.body?.imageData || '');
    if (!topupId) return res.status(400).json({ error: 'Thiếu mã yêu cầu nạp tiền.' });
    const match = imageData.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
    if (!match || imageData.length > 4_200_000) return res.status(400).json({ error: 'Ảnh không hợp lệ hoặc vượt quá 3 MB.' });
    const mime = match[1];
    const imageBuffer = Buffer.from(match[2], 'base64');
    if (imageBuffer.length > MAX_IMAGE_BYTES || !hasValidImageSignature(imageBuffer, mime)) {
      return res.status(400).json({ error: 'Tệp không phải ảnh PNG, JPG hoặc WEBP hợp lệ, hoặc vượt quá 3 MB.' });
    }

    const store = db();
    const ref = store.collection('topups').doc(topupId);
    const snap = await ref.get();
    if (!snap.exists || String(snap.data()?.uid || '') !== user.uid) {
      return res.status(404).json({ error: 'Không tìm thấy yêu cầu nạp của bạn.' });
    }
    const topup = snap.data()!;
    if (!['cho-xac-nhan', 'ai-review'].includes(String(topup.status))) {
      return res.status(409).json({ error: 'Yêu cầu nạp này đã được xử lý.' });
    }

    let bucket: ReturnType<typeof receiptBucket> | null = null;
    let object: any = null;
    let objectPath = '';
    let storageWarning = '';
    let storageErrorCode = '';
    try {
      bucket = receiptBucket();
      const extension = mime === 'image/jpeg' ? 'jpg' : mime === 'image/png' ? 'png' : 'webp';
      objectPath = `topup-receipts/${user.uid}/${topupId}/${Date.now()}.${extension}`;
      object = bucket.file(objectPath);
      await object.save(imageBuffer, {
        resumable: false,
        metadata: { contentType: mime, cacheControl: 'private, no-store, max-age=0' },
      });
      const previousPath = String(topup.receiptStoragePath || '');
      if (previousPath && previousPath.startsWith(`topup-receipts/${user.uid}/${topupId}/`) && previousPath !== objectPath) {
        try { await bucket.file(previousPath).delete({ ignoreNotFound: true }); }
        catch { console.warn('Could not remove replaced receipt image.'); }
      }
    } catch (error) {
      // Keep AI analysis available, but never claim the image was saved when Storage failed.
      storageErrorCode = String((error && typeof error === 'object' && 'code' in error ? error.code : '') || (error && typeof error === 'object' && 'name' in error ? error.name : '') || 'storage-error').slice(0, 80);
      console.error('Receipt storage unavailable:', storageErrorCode);
      bucket = null;
      object = null;
      objectPath = '';
      storageWarning = ' Firebase Storage chưa sẵn sàng nên ảnh không được lưu cho Admin xem lại.';
    }

    let analysis = '';
    let verdict: 'match' | 'mismatch' | 'uncertain' = 'uncertain';
    const key = process.env.NVIDIA_API_KEY;
    if (!key) {
      analysis = 'NVIDIA_API_KEY chưa được cấu hình. Cần Admin kiểm tra yêu cầu nạp thủ công.';
    } else {
      try {
        const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: MODEL, temperature: 0.1, max_tokens: 700, stream: false,
            messages: [
              {
                role: 'system',
                content: 'Bạn là công cụ hỗ trợ đối chiếu biên lai. Chỉ đọc thông tin nhìn thấy: số tiền, mã giao dịch, ngân hàng, người nhận và nội dung chuyển khoản. Không được tuyên bố ảnh là thật, không thể phát hiện chắc chắn ảnh chỉnh sửa, và không thể biết tiền đã vào tài khoản ngân hàng hay chưa. Chỉ chọn MATCH khi số tiền nhìn thấy khớp chính xác và nội dung có mã yêu cầu hoặc mã tài khoản được cung cấp. Chọn MISMATCH khi dữ liệu nhìn thấy mâu thuẫn rõ ràng. Thiếu, mờ hoặc không đủ căn cứ thì chọn UNCERTAIN. Dòng đầu tiên bắt buộc đúng một trong ba dạng: VERDICT=MATCH, VERDICT=MISMATCH, VERDICT=UNCERTAIN. Sau đó giải thích ngắn bằng tiếng Việt. Không quyết định cộng tiền hoặc khóa tài khoản.'
              },
              {
                role: 'user',
                content: [
                  {
                    type: 'text',
                    text: `Mã yêu cầu: ${String(topup.code || topupId)}. Mã tài khoản: ${String(topup.tnCode || '')}. Số tiền yêu cầu: ${Number(topup.amount || 0)} VND. Hãy đối chiếu số tiền và nội dung chuyển khoản như hướng dẫn. Không suy đoán thông tin bị che hoặc không nhìn thấy.`,
                  },
                  { type: 'image_url', image_url: { url: imageData } },
                ],
              },
            ],
          }),
        });
        if (!response.ok) {
          analysis = 'NVIDIA AI hiện không xử lý được ảnh. Cần Admin kiểm tra yêu cầu nạp thủ công.';
        } else {
          const payload: any = await response.json();
          analysis = String(payload?.choices?.[0]?.message?.content || '').slice(0, 5000);
          const verdictLine = analysis.match(/^\s*VERDICT\s*=\s*(MATCH|MISMATCH|UNCERTAIN)\s*$/im);
          if (verdictLine) verdict = verdictLine[1].toLowerCase() as 'match' | 'mismatch' | 'uncertain';
          if (!analysis) analysis = 'AI không trả về kết quả rõ ràng. Cần Admin kiểm tra yêu cầu nạp thủ công.';
        }
      } catch (error) {
        console.error('NVIDIA vision request failed.');
        analysis = 'Không kết nối được NVIDIA AI. Cần Admin kiểm tra yêu cầu nạp thủ công.';
      }
    }

    const now = new Date().toISOString();
    // Retain every uploaded receipt for Admin review. An AI MATCH is not proof
    // that funds arrived; only the Admin's bank statement can authorize wallet credit.
    const savedPath = objectPath;

    const receiptAI = { analysis, verdict, model: key ? MODEL : 'not-configured', reviewedAt: now, imageDeleted };
    const update = {
      status: 'ai-review',
      receiptAI,
      receiptStoragePath: savedPath,
      receiptMimeType: savedPath ? mime : '',
      receiptImageAvailable: Boolean(savedPath),
      receiptUploadedAt: now,
      receiptDeletedAt: imageDeleted ? now : '',
    };
    await ref.set(update, { merge: true });
    await store.collection('users').doc(user.uid).collection('topups').doc(topupId).set(update, { merge: true });

    const note = savedPath
      ? (verdict === 'match'
        ? 'Ảnh biên lai đã được lưu riêng tư để Admin đối chiếu. AI chỉ đọc nội dung hiển thị, không xác nhận tiền đã vào ngân hàng. Admin phải kiểm tra giao dịch thực nhận trước khi cộng ví.'
        : 'Ảnh biên lai đã được lưu riêng tư để Admin xem lại trong mục Nạp tiền. AI không xác nhận tiền đã vào ngân hàng.')
      : 'Ảnh KHÔNG được lưu vì Firebase Storage chưa có bucket hợp lệ hoặc tài khoản máy chủ thiếu quyền ghi. Admin chưa thể xem ảnh; hãy bật Firebase Storage và cấu hình đúng bucket. Không cộng ví khi chưa kiểm tra giao dịch thực nhận.';
    return res.status(200).json({ analysis, verdict, imageSaved: Boolean(savedPath), imageDeleted: false, note, storageError: storageErrorCode || undefined });
  } catch (error) {
    return fail(res, error, 400);
  }
}