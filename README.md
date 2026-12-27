# Tờ Nhân – Gear 5 Shop (Vercel + Firebase)

Bản Vite/React hoàn chỉnh được chuyển từ mã nguồn shop hiện có. Giữ giao diện, hiệu ứng video loading, hình ảnh, 4 danh mục và toàn bộ 28 dịch vụ/giá gốc.

## 1. Chuẩn bị Firebase

1. Mở https://console.firebase.google.com/ và chọn project `studio-8687424225-7e45d`.
2. Authentication > Sign-in method: bật **Google** và **Email/Password**.
3. Firestore Database: tạo database nếu chưa có. Vào Rules, dán file `firestore.rules` rồi Publish. Rules chặn truy cập trực tiếp từ trình duyệt; Vercel API dùng Admin SDK.
4. Project settings > Service accounts > Generate new private key. Tải JSON về và giữ kín.

## 2. Deploy lên Vercel

1. Đưa toàn bộ thư mục dự án lên GitHub repository (không commit `.env`, service-account JSON hoặc `node_modules`).
2. Vercel > Add New > Project > Import Git Repository.
3. Framework preset Vite; Build Command `npm run build`; Output Directory `dist`.
4. Project Settings > Environment Variables, thêm:
   - `FIREBASE_SERVICE_ACCOUNT_JSON`: toàn bộ nội dung JSON service account (dán nguyên JSON).
   - `FIREBASE_PROJECT_ID`: `studio-8687424225-7e45d`.
   - Có thể thêm các biến `VITE_FIREBASE_*` theo `.env.example`; cấu hình web đã có sẵn trong `src/firebase.ts`.
5. Deploy và lấy hostname, ví dụ `ten-shop.vercel.app`.
6. Firebase Console > Authentication > Settings > Authorized domains > Add domain, nhập `ten-shop.vercel.app` (không thêm `https://`, không thêm đường dẫn). Thêm hostname preview hoặc domain riêng nếu bạn dùng domain đó để đăng nhập.
7. Mở website, đăng nhập Google bằng tài khoản sẽ làm admin. Sau khi đăng nhập, vào Firebase Console > Authentication > Users, sao chép **User UID** của tài khoản đó.
8. Vercel > Project > Settings > Environment Variables, thêm `ADMIN_UID` với UID vừa sao chép. Redeploy. Từ đây tài khoản đó mới có quyền xem đơn/nạp của shop và duyệt nạp tiền.

## 3. Tài khoản, đơn hàng và ví

- Đăng nhập thành công, API tạo `users/{uid}` gồm `email`, `displayName`, `tnCode` dạng `TN-XXXXXX`, `balance: 0`, `loginMethod`.
- Đơn hàng, nạp tiền, hỗ trợ và Donate được lưu ở collection gốc để admin quản lý và trong `users/{uid}/...`; mọi bản ghi đều có `uid`.
- Khách tạo yêu cầu nạp, chuyển tiền và liên hệ admin Zalo. Số dư chỉ tăng sau khi admin xác nhận đã nhận tiền.
- Chỉ UID khớp `ADMIN_UID` mới gọi được API duyệt nạp. API transaction cộng số dư và đổi trạng thái; yêu cầu đã duyệt không thể cộng lần hai.
- Đơn thanh toán bằng ví được kiểm tra giá từ bảng giá phía máy chủ, kiểm tra số dư và trừ tiền bằng transaction; không tin giá do trình duyệt gửi.

## 4. Chạy thử

```bash
npm install
npm run dev
npm run build
```

Để thử các API `/api/*` tại máy, cần biến môi trường server và Vercel CLI (`npx vercel dev`). Vite preview chỉ phục vụ frontend tĩnh.

## 5. Bảo mật

- `FIREBASE_SERVICE_ACCOUNT_JSON` là bí mật máy chủ. Chỉ đặt trong Vercel Environment Variables; không đưa vào `VITE_...`, GitHub hoặc `src/`.
- `ADMIN_UID` phải là UID Firebase bạn kiểm soát, không dùng email làm quyền admin.
- Nếu lộ service-account key, thu hồi trong Google Cloud IAM và tạo key mới.
- Firebase Web API key là cấu hình client; quyền dữ liệu được bảo vệ bởi ID token, API server và Firestore Rules.

## Ghi chú triển khai

- Đăng nhập Email/Password xác thực với Firebase thật và chỉ chấp nhận email đã được tạo trong Firebase Authentication. Giao diện hiện tại chưa có chức năng đăng ký email mới.
- Bản đóng gói đã kiểm tra cú pháp TypeScript/JSX và kiểm tra toàn vẹn ZIP. Môi trường tạo file không tải được các gói npm nên chưa chạy được `npm run build` tại đây; Vercel sẽ cài các dependency từ `package.json` khi import repository.
