# Kế hoạch triển khai: Tích hợp Hybrid Cloud (Firebase & Google Sheets)

## Mục tiêu
Nâng cấp hệ thống lưu trữ dữ liệu của AI Inventory Risk Hub sang mô hình Hybrid Cloud: sử dụng Firebase Firestore làm DB chính đồng bộ thời gian thực, Google Sheets phục vụ xuất/nhập báo cáo quản lý, và dự phòng cục bộ bằng dữ liệu mẫu nếu có sự cố.

## Các tệp bị ảnh hưởng
- `index.html`: Cập nhật cấu hình Firebase SDK (CDN), thêm thẻ Cloud Connection UI vào trang Cài đặt.
- `styles.css`: CSS nhỏ tối ưu hóa cho thẻ Cloud Connection mới (nếu cần).
- `scripts/app.js`: Tích hợp logic Firebase Firestore, lắng nghe thay đổi thời gian thực, cấu hình Google Sheets URL, xử lý xuất/nhập và cơ chế Offline fallback.
- `scripts/data.js`: Thêm hàm tiện ích hỗ trợ chuyển đổi dữ liệu phẳng từ Google Sheets/CSV thành cấu hình sản phẩm phân tầng.

## Kế hoạch công việc (Tasks)

- [ ] **Bước 1: Tải Firebase SDK trong `index.html`**  
  - Tải Firebase App và Firestore SDK thông qua các thẻ `<script type="module">` hoặc CDN cổ điển (compat SDK v9/v10) để dễ tương thích với Vanilla JS hiện tại.
  - *Kiểm tra:* Mở Console trình duyệt, không có lỗi tải thư viện `firebase` hoặc `firebase/firestore`.

- [ ] **Bước 2: Cập nhật giao diện trang Cài đặt (Flat UI)**  
  - Thêm thẻ `.card.settings-section` có tiêu đề "🔌 Kết nối Cloud (Firebase & Google Sheets)" vào `.settings-grid` của `index.html`.
  - Thiết kế các trường thông tin: Đèn trạng thái Firestore, Nút "Khởi tạo dữ liệu mẫu", Ô nhập "Apps Script Web App URL", Nút Lưu, và Nút Xuất/Nhập Google Sheets.
  - *Kiểm tra:* Giao diện hiển thị cân đối trong trang Cài đặt, các phần tử có ID duy nhất.

- [ ] **Bước 3: Khởi tạo Firebase Firestore Client trong `app.js`**  
  - Sử dụng cấu hình `firebaseConfig` của dự án `ces--ai-bootcamp` mà người dùng cung cấp.
  - Khởi tạo kết nối tới database và lưu đối tượng `db` toàn cục.
  - *Kiểm tra:* Giao diện hiển thị đèn báo trạng thái thích hợp (Chưa kết nối / Đã kết nối).

- [ ] **Bước 4: Đồng bộ Firestore thời gian thực (Realtime Sync & Seeding)**  
  - Viết logic lắng nghe dữ liệu từ Collection `products` qua `onSnapshot`.
  - Khi có thay đổi, cập nhật `state.products`, chạy lại `runAnalysis()`, và render lại giao diện.
  - Thêm chức năng: Nếu DB Firestore trống, hiển thị nút "Khởi tạo dữ liệu mẫu lên Cloud" để Admin click đẩy dữ liệu từ `window.AppData.buildSampleData()` lên Cloud.
  - *Kiểm tra:* Cập nhật một sản phẩm trực tiếp từ Firebase Console, trang web tự động đổi số liệu tồn kho mà không cần reload.

- [ ] **Bước 5: Đồng bộ xuất dữ liệu sang Google Sheets (Export)**  
  - Đọc URL Apps Script lưu trong `localStorage`.
  - Thực hiện lệnh gọi HTTP POST gửi dữ liệu sản phẩm hiện tại sang URL Apps Script.
  - *Kiểm tra:* Bảng tính Google Sheets được ghi đè chính xác dữ liệu 20 sản phẩm mới nhất.

- [ ] **Bước 6: Đồng bộ nhập dữ liệu từ Google Sheets (Import)**  
  - Thực hiện lệnh gọi HTTP GET đến Apps Script Web App để nhận danh sách dữ liệu phẳng.
  - Sử dụng hàm tiện ích để phân nhóm các dữ liệu phẳng này thành định dạng sản phẩm có cấu trúc 30 ngày lịch sử.
  - Cập nhật dữ liệu vào state hiện tại và đồng bộ lên Firebase.
  - *Kiểm tra:* Nhấn nút Nhập, hiển thị thông báo thành công và dữ liệu trên Dashboard cập nhật theo Google Sheets.

- [ ] **Bước 7: Tinh chỉnh cơ chế dự phòng (Local Fallback)**  
  - Nếu kết nối Firestore bị thất bại, tự động chuyển trạng thái kết nối sang `Offline/Local Fallback` và tải dữ liệu từ hàm sinh dữ liệu cục bộ.
  - Đảm bảo Chatbot AI vẫn hoạt động dựa trên dữ liệu fallback này.
  - *Kiểm tra:* Tắt mạng internet (hoặc chặn Firebase), app vẫn load được dữ liệu mẫu và hoạt động bình thường.

## Tiêu chí hoàn thành (Done When)
- [ ] Dữ liệu tồn kho đồng bộ tự động thời gian thực giữa các trình duyệt khác nhau qua Cloud Firestore.
- [ ] Giao diện quản lý kết nối Cloud hiển thị rõ ràng trên trang Cài đặt.
- [ ] Người dùng có thể điền link Apps Script và thực hiện Xuất/Nhập dữ liệu thành công với Google Sheets.
- [ ] Dự phòng offline hoạt động ổn định khi không có mạng.
