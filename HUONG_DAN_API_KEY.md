# 🔑 Hướng dẫn lấy và sử dụng Gemini API Key

## Gemini API Key là gì?

Gemini API Key là **mã xác thực** cho phép ứng dụng kết nối với trí tuệ nhân tạo Google Gemini.
Khi có API Key, tính năng **Trợ lý AI** trong ứng dụng sẽ có thể:
- Phân tích rủi ro tồn kho bằng AI
- Soạn email gửi nhà cung cấp tự động
- Đề xuất số lượng nhập hàng thông minh
- Trả lời câu hỏi bằng ngôn ngữ tự nhiên

---

## 📋 Các bước lấy API Key (Miễn phí)

### Bước 1: Truy cập Google AI Studio

1. Mở trình duyệt (Chrome, Edge, Firefox,...)
2. Truy cập: **https://aistudio.google.com/apikey**
3. Đăng nhập bằng tài khoản Google (Gmail) của bạn

> 💡 Nếu chưa có tài khoản Google, hãy tạo tại https://accounts.google.com

### Bước 2: Tạo API Key mới

1. Tại trang API Keys, nhấn nút **"Create API key"** (nút màu xanh dương)
2. Nếu được hỏi chọn Project:
   - Chọn **"Create API key in new project"**
   - Hoặc chọn project có sẵn nếu bạn đã có

### Bước 3: Sao chép API Key

1. Sau khi tạo, API Key sẽ hiển thị trên màn hình
2. API Key có dạng: `AIzaSy...` (khoảng 39 ký tự)
3. Nhấn nút **"Copy"** để sao chép

> ⚠️ **QUAN TRỌNG:** API Key chỉ hiển thị một lần! Hãy lưu lại ở nơi an toàn.

### Bước 4: Dán API Key vào ứng dụng

1. Quay lại ứng dụng **AI Inventory Hub**
2. Vào trang **"Trợ lý AI"** (menu bên trái)
3. Tìm ô **"Dán API Key tại đây"**
4. Dán API Key vào ô (nhấn `Ctrl + V`)
5. Nhấn nút **"💾 Lưu & Kết nối"**

### Bước 5: Kiểm tra kết nối

- Nếu thành công: Trạng thái hiển thị **🟢 Đã kết nối ✓**
- Nếu thất bại: Trạng thái hiển thị **🔴 Kết nối thất bại** → kiểm tra lại key

---

## ❓ Câu hỏi thường gặp

### API Key có miễn phí không?
**Có!** Gemini API miễn phí với giới hạn:
- 15 requests/phút
- 1.500 requests/ngày
- Model: Gemini 2.0 Flash

### API Key được lưu ở đâu?
API Key được lưu **trong trình duyệt** của bạn (localStorage). Không ai có thể truy cập được ngoại trừ bạn trên thiết bị này.

### Nếu không có API Key thì sao?
Ứng dụng vẫn hoạt động bình thường! Tính năng **Trợ lý AI** sẽ sử dụng chế độ phân tích nội bộ (fallback) thay vì Gemini.

### Tôi có thể xóa API Key không?
Có! Nhấn nút **"🗑️ Xóa Key"** trên trang Trợ lý AI.

### API Key bị lỗi "Invalid" thì phải làm sao?
1. Kiểm tra key có bắt đầu bằng `AIzaSy` không
2. Kiểm tra key có đúng 39 ký tự không
3. Thử tạo key mới tại https://aistudio.google.com/apikey
4. Đảm bảo kết nối internet ổn định

---

## 🔒 Bảo mật

- **KHÔNG** chia sẻ API Key với người khác
- **KHÔNG** đăng API Key lên mạng xã hội hoặc GitHub
- Nếu nghi ngờ key bị lộ, hãy xóa key cũ và tạo key mới
- API Key chỉ có quyền gọi Gemini API, không thể truy cập dữ liệu cá nhân

---

## 📞 Hỗ trợ

Nếu gặp vấn đề, liên hệ:
- **Google AI Studio docs:** https://ai.google.dev/gemini-api/docs
- **Trang quản lý API Key:** https://aistudio.google.com/apikey
