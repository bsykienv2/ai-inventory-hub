# AI Inventory Risk & Supply Chain Intelligence Hub

Web app phân tích và quản lý rủi ro tồn kho, cảnh báo sớm nguy cơ đứt gãy chuỗi cung ứng dành cho chủ cửa hàng bán lẻ công nghệ (điện thoại & laptop) để:

- Tổng hợp dữ liệu tồn kho và bán hàng theo tuần.
- Xếp hạng nguy cơ cháy hàng (ROP động) hoặc tồn đọng lâu ngày.
- Đề xuất hành động xử lý & liên hệ nhà cung cấp tự động.
- Tạo báo cáo tổng hợp tuần.
- Hỏi đáp bằng chatbot Copilot thông minh (tích hợp Gemini API khi deploy).

## Tính năng nổi bật

- **Dashboard tổng quan**: Theo dõi sức khỏe kho hàng theo tuần, thương hiệu (Apple, Samsung, Dell, Asus) và mức độ rủi ro.
- **Risk engine tùy chỉnh**: Điều chỉnh trọng số của 4 khía cạnh rủi ro (Cháy hàng, Tồn đọng, Nhà cung cấp, Xu hướng).
- **Quản lý danh mục sản phẩm**: Bảng danh sách chi tiết có tìm kiếm, bộ lọc và thẻ thông tin sản phẩm.
- **Hành động khẩn cấp**: Hàng đợi các đề xuất xử lý ưu tiên.
- **Báo cáo tuần tự động**: Xuất bản báo cáo chi tiết kèm đề xuất nhập hàng có thể sao chép hoặc tải xuống.
- **Import CSV snapshot**: Cập nhật nhanh số liệu tuần của kho.
- **Trợ lý AI Copilot**: Giải đáp nhanh về tình hình tồn kho và soạn thảo email/đề xuất gửi nhà cung cấp.

## Chạy dự án cục bộ

Bạn có thể mở trực tiếp tệp [index.html](./index.html) trong trình duyệt hoặc chạy server local:

```bash
python -m http.server 8000
```

Truy cập `http://localhost:8000`.

## Triển khai lên Vercel

1. Đưa toàn bộ thư mục này lên repository Git.
2. Import repository vào Vercel.
3. Để kích hoạt Gemini thật, cấu hình biến môi trường `GEMINI_API_KEY`.
4. Deploy.

## Định dạng CSV Import

Bạn có thể tải tệp mẫu trực tiếp từ giao diện thông qua nút `Tải mẫu CSV`.

Các cột bắt buộc:

- `id`: Mã sản phẩm (ví dụ: P01)
- `name`: Tên sản phẩm
- `category`: Danh mục (Phone/Laptop)
- `brand`: Thương hiệu (Apple/Samsung/Dell/Asus)
- `config`: Cấu hình chi tiết
- `releaseYear`: Năm ra mắt
- `costPrice`: Giá nhập
- `retailPrice`: Giá bán lẻ
- `currentStock`: Tồn kho thực tế tuần này
- `weeklySales`: Doanh số bán ra tuần này
- `safetyStock`: Tồn kho an toàn thiết lập
- `leadTime`: Thời gian giao hàng định kỳ (ngày)
- `preOrder`: Số lượng khách đặt trước tuần này
- `promoStatus`: Trạng thái khuyến mãi (none/active)
- `seasonalityFactor`: Hệ số mùa vụ (ví dụ: 1.0, 1.2)
- `supplierName`: Tên nhà cung cấp
- `supplierRating`: Điểm đánh giá nhà cung cấp (1-5)
- `historicalDelay`: Số ngày trễ giao hàng lịch sử của NCC
- `week`: Tuần ghi nhận (Week 1 đến Week 6)
- `managerNote`: Ghi chú của quản lý kho

## Cấu trúc mã nguồn

- `index.html`: Giao diện ứng dụng
- `styles.css`: Hệ thống giao diện, responsive và theme màu sắc
- `scripts/data.js`: Quản lý dữ liệu mẫu, tạo file CSV mẫu và parse tệp tải lên
- `scripts/analysis.js`: Thuật toán tính ROP động, đánh giá rủi ro tồn kho, tạo báo cáo và đề xuất hành động
- `scripts/chat.js`: Xử lý phản hồi của chatbot và fallback
- `scripts/app.js`: Quản lý state ứng dụng, binding sự kiện và render giao diện
- `api/gemini.js`: Serverless function xử lý API Gemini trên Vercel
