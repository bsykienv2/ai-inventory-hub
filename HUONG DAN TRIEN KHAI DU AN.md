# HƯỚNG DẪN TRIỂN KHAI DỰ ÁN

## AI Academic Risk & Learning Progress Dashboard

Tài liệu này hướng dẫn cách triển khai từng phần của dự án `AI Academic Risk & Learning Progress Dashboard` từ phiên bản demo hiện tại sang phiên bản có thể dùng thực tế cho giáo viên trung học.

---

## 1. Mục tiêu dự án

Dự án này được xây dựng để hỗ trợ giáo viên:

- Theo dõi tiến độ học tập của học sinh theo từng tuần
- Phát hiện sớm học sinh có nguy cơ học tập cao
- Xếp hạng mức độ rủi ro theo dữ liệu học tập
- Gợi ý hành động hỗ trợ phù hợp
- Tạo báo cáo tuần tự động
- Hỏi đáp dữ liệu lớp học bằng chatbot AI

Phiên bản hiện tại đã có đủ khung của một web app MVP, gồm:

- Dashboard tổng quan
- Bộ lọc theo tuần, lớp và mức rủi ro
- Bảng học sinh
- Khu vực chi tiết từng học sinh
- Báo cáo tuần
- Copilot nội bộ
- Tùy chọn kết nối Gemini khi triển khai lên Vercel

---

## 2. Cấu trúc dự án hiện tại

Các tệp chính trong dự án:

- `index.html`: khung giao diện chính
- `styles.css`: giao diện và bố cục responsive
- `scripts/data.js`: dữ liệu mẫu, tạo tuần học, import CSV
- `scripts/analysis.js`: bộ máy phân tích rủi ro
- `scripts/chat.js`: chatbot nội bộ và kết nối Gemini
- `scripts/app.js`: state, render giao diện, xử lý sự kiện
- `api/gemini.js`: API route dùng khi triển khai lên Vercel
- `README.md`: mô tả nhanh cách chạy và deploy

---

## 3. Triển khai phần giao diện

### 3.1. Vai trò của giao diện

Giao diện giúp giáo viên nhìn thấy ngay:

- Tình hình chung của lớp
- Những học sinh nào cần hỗ trợ
- Lý do học sinh bị gắn cờ rủi ro
- Hành động hỗ trợ nên làm
- Báo cáo tuần và câu trả lời của copilot

### 3.2. Cấu trúc giao diện hiện tại

Trong `index.html`, giao diện được chia thành 4 khu vực lớn:

1. `Header`
   Hiển thị tên sản phẩm và các nút hành động chính như tạo báo cáo và tải CSV mẫu.

2. `Control band`
   Chứa các bộ lọc:
   - Chọn tuần
   - Chọn lớp
   - Chọn mức độ rủi ro
   - Tìm học sinh
   - Import dữ liệu CSV

3. `Main dashboard`
   Gồm:
   - Metrics tổng quan
   - Thanh chỉnh trọng số risk
   - Hàng đợi can thiệp ưu tiên
   - Các biểu đồ
   - Bảng học sinh

4. `Right panel`
   Gồm:
   - Chi tiết từng học sinh
   - Báo cáo tuần
   - Khu vực chatbot AI

### 3.3. Việc cần làm tiếp theo ở phần giao diện

- Việt hóa toàn bộ nhãn tiếng Anh còn lại
- Thêm tên trường hoặc tên môn học
- Tùy chỉnh màu sắc theo bộ nhận diện nếu cần
- Có thể thêm logo trường ở phần đầu trang
- Nếu muốn dùng thực tế, nên thêm dòng mô tả “Dữ liệu tuần được cập nhật từ Google Sheets”

---

## 4. Triển khai phần dữ liệu

### 4.1. Dữ liệu hiện tại

Trong `scripts/data.js`, dự án đang dùng dữ liệu mẫu để mô phỏng các tình huống học tập khác nhau.

Phần quan trọng gồm:

- `WEEKS`
  Danh sách tuần học từ Week 1 đến Week 6

- `STUDENT_PROFILES`
  Hồ sơ mẫu của từng học sinh

- `buildSampleData()`
  Sinh dữ liệu học tập theo từng tuần

- `csvTemplate()`
  Sinh file CSV mẫu

- `parseCsvSnapshot()`
  Đọc file CSV do người dùng import

### 4.2. Trường dữ liệu bắt buộc

Khi dùng dữ liệu thật, cần giữ đúng các cột sau:

- `id`
- `name`
- `classRoom`
- `homeroom`
- `week`
- `score`
- `attendance`
- `submission`
- `participation`
- `behavior`
- `Math`
- `Literature`
- `English`
- `Science`
- `teacherNote`

### 4.3. Cách triển khai dữ liệu thật

#### Giai đoạn 1: Dùng CSV thủ công

Đây là cách nhanh nhất để demo:

1. Tạo một Google Sheet chứa dữ liệu học sinh
2. Xuất dữ liệu ra CSV
3. Dùng nút `Download CSV template` để xem định dạng
4. Chỉnh dữ liệu thật theo đúng định dạng đó
5. Import vào giao diện bằng nút `Import weekly snapshot`

#### Giai đoạn 2: Đồng bộ với Google Sheets

Khi muốn dùng thật:

1. Tạo Google Sheet làm nguồn dữ liệu chính
2. Mỗi dòng là một học sinh trong một tuần
3. Tạo Apps Script để đọc dữ liệu từ Sheet
4. Xuất dữ liệu qua JSON hoặc CSV
5. Đưa dữ liệu đó vào web app

#### Giai đoạn 3: Tự động hóa hoàn toàn

1. Giáo viên cập nhật dữ liệu lên Google Sheets mỗi tuần
2. Apps Script tự xử lý và đồng bộ sang web app
3. App tự phân tích và tạo báo cáo

---

## 5. Triển khai bộ máy phân tích rủi ro

### 5.1. Vai trò của risk engine

Đây là phần cốt lõi nhất của dự án. Nó chịu trách nhiệm:

- Tính điểm rủi ro cho từng học sinh
- Xếp loại rủi ro
- Giải thích lý do
- Đề xuất hành động hỗ trợ

### 5.2. Risk engine nằm ở đâu

Toàn bộ logic này nằm trong `scripts/analysis.js`.

Các phần quan trọng:

- `DEFAULT_WEIGHTS`
  Trọng số mặc định của từng chỉ số

- `factorRisks()`
  Chuyển dữ liệu học tập thành điểm rủi ro theo từng yếu tố

- `determineTier()`
  Xếp loại `high`, `medium`, `low`

- `buildInterventionPlan()`
  Sinh gợi ý hành động hỗ trợ

- `buildExplanation()`
  Tạo phần giải thích lý do học sinh bị gắn cờ

- `analyzeStudents()`
  Hàm chính để phân tích toàn bộ danh sách học sinh

### 5.3. Các chỉ số đang dùng

Hiện tại dự án đang dùng 6 yếu tố:

- Điểm học tập
- Chuyên cần
- Tỷ lệ hoàn thành bài tập
- Mức độ tham gia
- Xu hướng tăng giảm điểm
- Hành vi học tập

### 5.4. Cách điều chỉnh risk engine cho phù hợp trường của bạn

#### Nếu trường ưu tiên phát hiện bỏ học sớm

Tăng trọng số:

- `attendance`
- `submission`

#### Nếu trường ưu tiên phát hiện học lực giảm

Tăng trọng số:

- `score`
- `trend`

#### Nếu giáo viên muốn chú ý hành vi lớp học

Tăng trọng số:

- `participation`
- `behavior`

### 5.5. Việc cần làm khi triển khai thật

1. Xác định rõ dữ liệu trường có thể thu thập được
2. Chỉ giữ lại những yếu tố có dữ liệu ổn định
3. Chỉnh ngưỡng risk trong `determineTier()`
4. Chỉnh câu gợi ý hỗ trợ trong `buildInterventionPlan()`
5. Test với 10 đến 20 trường hợp học sinh thật hoặc dữ liệu mô phỏng

---

## 6. Triển khai phần dashboard và render

### 6.1. Vai trò của `app.js`

Tệp `scripts/app.js` là nơi điều phối toàn bộ ứng dụng:

- Lưu trạng thái
- Đọc dữ liệu
- Lọc theo tuần, lớp, mức risk
- Render bảng và biểu đồ
- Gắn sự kiện cho nút bấm, bộ lọc, import file, chatbot

### 6.2. Các phần quan trọng

- `state`
  Là nguồn dữ liệu trung tâm của app

- `loadState()` và `saveState()`
  Lưu trạng thái người dùng vào `localStorage`

- `hydrateImportedSnapshot()`
  Gắn dữ liệu CSV import vào dữ liệu đang có

- `currentAnalysis()`
  Tạo bộ phân tích hiện hành theo bộ lọc

- `renderAll()`
  Hàm render toàn bộ giao diện

### 6.3. Cách triển khai phần này đúng

1. Mọi thay đổi dữ liệu phải cập nhật vào `state`
2. Sau khi đổi dữ liệu hoặc bộ lọc, chỉ cần gọi lại `renderAll()`
3. Không nên sửa trực tiếp vào HTML nếu chưa cập nhật `state`
4. Nếu sau này nối Google Sheets hoặc API, chỉ cần thay nguồn dữ liệu của `state.students`

---

## 7. Triển khai phần chatbot và AI copilot

### 7.1. Chế độ hiện tại

Trong `scripts/chat.js`, chatbot hiện có 2 cách trả lời:

1. `Fallback local`
   Trả lời theo luật đơn giản, không cần API key

2. `Gemini API`
   Chỉ dùng khi:
   - App không chạy bằng `file://`
   - Có route `api/gemini.js`
   - Có biến môi trường `GEMINI_API_KEY`

### 7.2. Câu hỏi chatbot đang hỗ trợ tốt

- Học sinh nào cần hỗ trợ gấp nhất?
- Lớp nào đang yếu nhất?
- Tạo nhận xét gửi phụ huynh
- Tạo báo cáo tuần
- Hỏi về một học sinh cụ thể

### 7.3. Cách triển khai Gemini thật

1. Deploy dự án lên Vercel
2. Thêm biến môi trường `GEMINI_API_KEY`
3. Mở app sau khi deploy
4. Bật tùy chọn `Use Gemini API when available`

### 7.4. Cách tinh chỉnh chất lượng trả lời

Chỉnh prompt trong `api/gemini.js`:

- Thêm vai trò rõ hơn cho Gemini
- Yêu cầu trả lời theo văn phong giáo viên trung học
- Yêu cầu nhấn mạnh hành động hỗ trợ cụ thể
- Có thể yêu cầu Gemini trả lời ngắn hoặc theo mẫu cố định

---

## 8. Triển khai phần báo cáo tuần

### 8.1. Báo cáo hiện tại

Báo cáo tuần được sinh trong `buildWeeklyReport()` ở `scripts/analysis.js`.

Nội dung hiện có:

- Điểm risk trung bình
- Điểm trung bình lớp
- Chuyên cần trung bình
- Tỷ lệ nộp bài
- Số học sinh risk cao
- Những lớp cần chú ý
- Những học sinh cần hỗ trợ ngay

### 8.2. Cách triển khai thực tế

1. Giáo viên cập nhật dữ liệu tuần vào Google Sheets
2. Ứng dụng đọc dữ liệu đó
3. Hệ thống phân tích tự động
4. Báo cáo tuần được sinh ra
5. Giáo viên:
   - Copy báo cáo
   - Tải xuống
   - Hoặc gửi qua email

### 8.3. Nâng cấp tiếp theo

- Xuất báo cáo thành PDF
- Gửi báo cáo theo lớp
- Gửi báo cáo riêng cho giáo viên chủ nhiệm
- Tạo nhận xét riêng cho phụ huynh từng học sinh

---

## 9. Triển khai phần import CSV

### 9.1. Mục đích

Import CSV là cầu nối nhanh giữa dữ liệu thật và giao diện demo.

### 9.2. Cách dùng hiện tại

1. Nhấn `Download CSV template`
2. Điền dữ liệu đúng theo mẫu
3. Lưu dưới dạng `.csv`
4. Nhấn `Import weekly snapshot`
5. App sẽ cập nhật dữ liệu cho tuần tương ứng

### 9.3. Lưu ý khi triển khai thật

- Không đổi tên cột
- Dữ liệu số phải đúng định dạng số
- Cột `week` phải khớp với tên tuần trong app
- Nên chuẩn hóa tên lớp và ID học sinh trước khi import

---

## 10. Triển khai lên môi trường thật

### 10.1. Chạy nhanh trên máy

Có 2 cách:

1. Mở trực tiếp `index.html`
2. Chạy bằng local server nếu muốn test gần giống lúc deploy

### 10.2. Deploy lên Vercel

Thực hiện theo thứ tự:

1. Đưa toàn bộ thư mục dự án lên GitHub
2. Đăng nhập Vercel
3. Import repository
4. Nếu muốn dùng Gemini thật, thêm biến môi trường:
   - `GEMINI_API_KEY`
5. Deploy

### 10.3. Sau khi deploy

Kiểm tra:

- Giao diện hiển thị đúng
- Dashboard render đủ dữ liệu
- Import CSV hoạt động
- Copilot fallback hoạt động
- Nếu có API key, chatbot Gemini hoạt động

---

## 11. Kết nối Google Sheets và Apps Script

Đây là bước nâng cấp quan trọng nhất để dự án sát với tiêu chí Bootcamp hơn.

### 11.1. Mục tiêu

Thay vì import CSV thủ công, dữ liệu sẽ đi theo luồng:

`Google Sheets -> Apps Script -> Web app`

### 11.2. Thiết kế Google Sheets đề xuất

Tạo 1 file Google Sheets với các sheet:

- `Students`
- `WeeklySnapshot`
- `TeacherNotes`
- `RiskReports`

### 11.3. Nội dung nên có trong `WeeklySnapshot`

Mỗi dòng gồm:

- ID học sinh
- Tên học sinh
- Lớp
- Tuần
- Điểm trung bình
- Chuyên cần
- Tỷ lệ nộp bài
- Mức độ tham gia
- Hành vi học tập
- Điểm từng môn
- Ghi chú giáo viên

### 11.4. Apps Script nên làm gì

1. Đọc dữ liệu từ Google Sheets
2. Chuẩn hóa dữ liệu
3. Xuất dữ liệu thành JSON hoặc CSV
4. Gửi báo cáo định kỳ cho giáo viên
5. Có thể gọi Gemini để sinh nhận xét

### 11.5. Cách tích hợp với web app

Có 2 hướng:

#### Hướng 1: Xuất CSV rồi import

Đơn giản nhất, không cần sửa app nhiều.

#### Hướng 2: Web app gọi API JSON

Tốt hơn cho phiên bản production:

1. Apps Script publish web app
2. Trả dữ liệu JSON
3. `scripts/app.js` gọi API này
4. Gán dữ liệu trả về vào `state.students`

---

## 12. Kế hoạch triển khai thực tế theo 3 giai đoạn

### Giai đoạn 1: Hoàn thiện bản demo

Mục tiêu:

- Giao diện đẹp và ổn định
- Dữ liệu mẫu hợp lý
- Risk engine chạy tốt
- Báo cáo tuần dùng được
- Chatbot fallback hoạt động

### Giai đoạn 2: Dữ liệu thật

Mục tiêu:

- Lấy dữ liệu từ Google Sheets
- Chuẩn hóa dữ liệu thật
- Test với ít nhất 1 lớp thật
- Điều chỉnh trọng số risk

### Giai đoạn 3: AI và tự động hóa

Mục tiêu:

- Kết nối Gemini thật
- Tạo nhận xét phụ huynh tự động
- Gửi báo cáo tuần qua Apps Script
- Tối ưu prompt và trải nghiệm người dùng

---

## 13. Checklist hoàn thiện

### Về dữ liệu

- Có dữ liệu học sinh theo tuần
- Có đủ các cột bắt buộc
- Import không lỗi

### Về phân tích

- Có risk score cho từng học sinh
- Có phân loại high, medium, low
- Có giải thích rõ vì sao bị gắn cờ

### Về giao diện

- Có dashboard tổng quan
- Có bảng học sinh
- Có chi tiết từng học sinh
- Có báo cáo tuần

### Về AI

- Copilot local hoạt động
- Gemini hoạt động khi deploy

### Về triển khai

- Mở được local
- Deploy được lên Vercel
- Có thể demo được toàn bộ luồng

---

## 14. Đề xuất bước tiếp theo

Thứ tự nên làm tiếp:

1. Việt hóa toàn bộ giao diện
2. Tạo Google Sheet dữ liệu thật
3. Kết nối import CSV từ dữ liệu thật
4. Chỉnh risk engine theo thực tế lớp học
5. Kết nối Apps Script
6. Deploy lên Vercel
7. Bật Gemini API

---

## 15. Kết luận

Dự án hiện tại đã có nền tảng rất tốt để phát triển thành một sản phẩm demo hoàn chỉnh cho khóa học, và cũng đủ linh hoạt để mở rộng sang phiên bản dùng thật trong trường học.

Nếu triển khai theo đúng thứ tự:

1. Dữ liệu
2. Risk engine
3. Dashboard
4. Báo cáo
5. Copilot
6. Google Sheets
7. Gemini

thì bạn sẽ có một dự án vừa đúng yêu cầu Bootcamp, vừa sát thực tế công việc của giáo viên trung học.
