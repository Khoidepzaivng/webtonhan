import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireUser, fail } from "./_lib/firebaseAdmin.js";

const services = [
  ["full-vo","Lấy Full Vỏ",150000,"Trọn bộ vỏ kiếm"],
  ["good","Lấy Good",20000,"Lấy nhanh, báo khi xong"],
  ["huyet-quy","Lấy Huyết Quỷ Thuật (ko tính tim)",10000,"Chưa gồm tim"],
  ["combat-v2","Combat V2",30000,"Nâng Combat lên V2"],
  ["cdk","Song Kiếm (CDK) Full",30000,"Full Song Kiếm CDK"],
  ["tam-bao","Tam Bảo Kiếm Full",40000,"Full Tam Bảo Kiếm"],
  ["yama","Yama / Tusita",10000,"Lấy Yama hoặc Tusita"],
  ["luoi-hai","Lưỡi Hái / Gitar",15000,"Lấy Lưỡi Hái hoặc Gitar"],
  ["mo-neo","Mỏ Neo / Dragon Stom / Dragon Huts",30000,"Chọn 1 món"],
  ["beli-10","Beli 10M",5000,"Cày 10M Beli"],
  ["beli-20","Beli 20M",10000,"Cày 20M Beli"],
  ["beli-30","Beli 30M",15000,"Cày 30M Beli"],
  ["beli-40","Beli 40M",20000,"Cày 40M Beli"],
  ["raid-thuong","Raid Thường",10000,"Kéo raid thường"],
  ["raid-mochi","Raid Mochi",20000,"Kéo raid Mochi Dough"],
  ["loi-v2","Lôi V2",40000,"Lấy Lôi V2 qua Sea Event"],
  ["control-v2","Control V2",150000,"Lấy Control V2"],
  ["keo-tym","Kéo Tym về Tiki / Hidra",20000,"Kéo tim về Tiki hoặc Hydra"],
  ["gat-can","Gạt Cần",25000,"Gạt cần mở tộc V4"],
  ["gear-123","Gear 1 / 2 / 3 (mỗi Gear)",15000,"Giá cho mỗi Gear"],
  ["full-gear","Full Gear",100000,"Full Gear tộc V4"],
  ["toc-ca","Tộc Cá (Full)",50000,"Tộc Cá full Gear"],
  ["nguoi-may","Người Máy (Full)",200000,"Tộc Người Máy full Gear"],
  ["lv1-max","Cày Lv 1 - Max",90000,"Từ Lv 1 lên Max"],
  ["lv700-max","Cày Lv 700 - Max",50000,"Từ Lv 700 lên Max"],
  ["lv1500-max","Cày Lv 1500 - Max",30000,"Từ Lv 1500 lên Max"],
  ["lv1800-3000","Cày Lv 1800 - 3000",75000,"Cày từ Lv 1800 đến 3000"],
  ["combo","COMBO: Lv Max + Sougutar + CDK + Gạt Cần + 1 Tộc V4",250000,"Combo trọn gói"]
] as const;

const catalogText = services.map(([id,name,price,desc]) => `- ${id}: ${name} — ${price.toLocaleString("vi-VN")}đ. ${desc}`).join("\n");

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    await requireUser(req);
    const apiKey = process.env.NVIDIA_API_KEY;
    if (!apiKey || apiKey === "PASTE_REAL_NVIDIA_API_KEY_HERE") {
      return res.status(503).json({ error: "Shop chưa cấu hình NVIDIA API key thật." });
    }
    const incoming = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const messages = incoming.slice(-12).map((m: any) => ({
      role: m?.role === "assistant" ? "assistant" : "user",
      content: String(m?.content || "").slice(0, 1000)
    })).filter((m: any) => m.content);
    if (!messages.length || messages[messages.length - 1].role !== "user") {
      return res.status(400).json({ error: "Tin nhắn không hợp lệ." });
    }

    const system = `Bạn là trợ lý tư vấn của Tờ Nhân Gear 5 Shop. Trả lời tiếng Việt, thân thiện, ngắn gọn.
Chỉ được tư vấn dựa trên danh mục và giá dưới đây. Không tự bịa giá, thời gian hoàn thành, khuyến mãi, bảo hành hoặc điều kiện chưa được ghi rõ; nếu thiếu thông tin, nói khách liên hệ shop qua Zalo/hotline 0355 123 456 để xác nhận.
Không tự đặt đơn, không yêu cầu mật khẩu, mã OTP hoặc thông tin đăng nhập Roblox. Chỉ khuyến khích khách đọc kỹ mô tả và tự quyết định.
Danh mục chính xác:
${catalogText}
Hãy chọn tối đa 3 mã dịch vụ liên quan nhất (nếu có) và trả về DUY NHẤT JSON hợp lệ theo dạng: {"reply":"câu trả lời cho khách","serviceIds":["id1","id2"]}. Nếu không có dịch vụ liên quan, serviceIds là []. Không thêm markdown hay văn bản ngoài JSON.`;

    const upstream = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "nvidia/nemotron-3.5-lightning-30b-a3b",
        messages: [{ role: "system", content: system }, ...messages],
        temperature: 0.35,
        max_tokens: 700,
        stream: false
      })
    });
    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => "");
      console.error("NVIDIA chat error", upstream.status, detail.slice(0, 500));
      return res.status(502).json({ error: "NVIDIA chưa phản hồi được. Kiểm tra API key hoặc quyền truy cập model nhé." });
    }
    const result: any = await upstream.json();
    const raw = String(result?.choices?.[0]?.message?.content || "").trim();
    let parsed: any;
    try {
      parsed = JSON.parse(raw.replace(/^\`\`\`json\s*/i, "").replace(/\s*\`\`\`$/, ""));
    } catch {
      parsed = { reply: raw, serviceIds: [] };
    }
    const validIds = new Set(services.map(([id]) => id));
    const serviceIds = Array.isArray(parsed.serviceIds)
      ? parsed.serviceIds.filter((id: unknown) => typeof id === "string" && validIds.has(id as any)).slice(0, 3)
      : [];
    return res.status(200).json({
      reply: String(parsed.reply || "Mình chưa có câu trả lời phù hợp.").slice(0, 3000),
      serviceIds
    });
  } catch (error) {
    return fail(res, error, 400);
  }
}
