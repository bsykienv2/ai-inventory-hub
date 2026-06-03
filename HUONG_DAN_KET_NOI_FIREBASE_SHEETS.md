# 📡 Hướng Dẫn Tích Hợp Firebase & Google Sheets (20 Cột Chi Tiết)

Tài liệu này hướng dẫn chi tiết cách chuyển đổi hệ thống lưu trữ của **AI Inventory Risk & Supply Chain Hub** từ `localStorage` sang kiến trúc Hybrid Cloud:
1. **Firebase Firestore:** Đồng bộ dữ liệu tồn kho theo thời gian thực (realtime) giữa nhiều nhân sự kho và quản lý.
2. **Google Sheets API:** Xuất báo cáo quản trị định kỳ và nhập danh mục sản phẩm số lượng lớn.

---

## 🏗️ Tổng quan kiến trúc Hybrid Cloud

```mermaid
graph TD
    A[Giao diện Web App] <-->|Đồng bộ realtime| B[(Firebase Firestore)]
    A -->|Xuất báo cáo / Xuất CSV| C[Google Sheets]
    C -->|Import danh mục| A
    D[Gemini API] <-->|Phân tích rủi ro & Copilot| A
```

---

## 🛠️ PHẦN 1: TÍCH HỢP FIREBASE (CLOUD FIRESTORE)

### Bước 1: Tạo dự án Firebase
1. Truy cập [Firebase Console](https://console.firebase.google.com/) và đăng nhập bằng tài khoản Google.
2. Nhấp vào **"Add project"** (Thêm dự án), đặt tên dự án (ví dụ: `ces--ai-bootcamp` hoặc đặt tên riêng) và bấm Tiếp tục.
3. Chọn hoặc tắt cấu hình Google Analytics (tùy nhu cầu), sau đó nhấp vào **"Create project"**.

### Bước 2: Thiết lập Cloud Firestore & Giải quyết lỗi `permission-denied`
> [!IMPORTANT]
> **Giải pháp khắc phục lỗi Cloud Firestore API disabled:**
> Nếu bạn thấy lỗi `FirebaseError: [code=permission-denied]: Cloud Firestore API has not been used...` trong màn hình Console của trình duyệt, đây là lỗi do cơ sở dữ liệu Firestore chưa được kích hoạt trên dự án của bạn. Hãy xử lý theo các bước sau:
1. Ở thanh menu bên trái của Firebase Console, nhấp vào **Build** (Xây dựng) -> **Firestore Database**.
2. Nhấp vào nút **"Create database"** (Tạo cơ sở dữ liệu).
3. Chọn chế độ **"Start in test mode"** (Bắt đầu ở chế độ thử nghiệm) để tạm thời cho phép đọc/ghi trực tiếp mà không cần cấu hình phân quyền phức tạp ban đầu -> Nhấp Tiếp tục.
4. Chọn vị trí lưu trữ database (chọn vùng gần nhất, ví dụ `asia-southeast1` cho Việt Nam) và nhấp **Enable** (Kích hoạt).
5. Đợi hệ thống chuẩn bị xong. Sau khi hoàn tất, cơ sở dữ liệu của bạn đã sẵn sàng hoạt động.

### Bước 3: Lấy thông tin cấu hình (Firebase Config SDK)
1. Ở trang tổng quan Project Overview, nhấp vào biểu tượng **Web `</>`** để đăng ký ứng dụng mới.
2. Nhập biệt danh cho app (ví dụ: `AI Inventory Web`) và bấm **Register app**.
3. Sao chép đối tượng `firebaseConfig` chứa các khóa của bạn (như `apiKey`, `authDomain`, `projectId`, v.v.).
4. Nhấp vào biểu tượng Settings trên giao diện Web App, chọn mục **Cấu hình Firebase**, điền thông tin và bấm lưu lại.

---

## 📈 PHẦN 2: TÍCH HỢP GOOGLE SHEETS VIA APPS SCRIPT

Hệ thống hỗ trợ xuất và nhập 20 trường dữ liệu tồn kho đầy đủ (bao gồm thông tin sản phẩm và lịch sử dữ liệu hàng ngày).

### Bước 1: Tạo Google Sheet
1. Truy cập [Google Sheets](https://sheets.google.com) và tạo một bảng tính mới.
2. Đổi tên bảng tính thành `AI Inventory Hub Data`.
3. Bạn không cần điền trước bất kỳ cột nào. Script tự động tạo dòng tiêu đề và ghi các hàng sản phẩm chi tiết cho bạn khi xuất dữ liệu.

### Bước 2: Tạo kịch bản Apps Script
1. Tại Google Sheet vừa tạo, chọn **Tiện ích mở rộng** (Extensions) -> **Apps Script**.
2. Xóa toàn bộ mã mặc định trong tệp `Mã.gs` và dán đoạn mã bên dưới vào:

```javascript
function doPost(e) {
  const headers = [
    "id", "name", "category", "brand", "config", "releaseYear", 
    "costPrice", "retailPrice", "supplierName", "supplierRating", 
    "date", "currentStock", "dailySales", "safetyStock", "leadTime", 
    "preOrder", "promoStatus", "seasonalityFactor", "historicalDelay", "managerNote"
  ];

  try {
    const payload = JSON.parse(e.postData.contents);
    
    if (payload.action === "export") {
      const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
      
      // Xóa toàn bộ dữ liệu cũ
      sheet.clear();
      
      // Ghi dòng tiêu đề cột
      sheet.appendRow(headers);
      
      // Chuẩn bị dữ liệu để ghi hàng loạt
      const rows = [];
      payload.data.forEach(function(r) {
        rows.push([
          r.id, r.name, r.category, r.brand, r.config, r.releaseYear,
          r.costPrice, r.retailPrice, r.supplierName, r.supplierRating,
          r.date, r.currentStock, r.dailySales, r.safetyStock, r.leadTime,
          r.preOrder, r.promoStatus, r.seasonalityFactor, r.historicalDelay, r.managerNote
        ]);
      });
      
      // Ghi dữ liệu xuống trang tính bắt đầu từ hàng thứ 2
      if (rows.length > 0) {
        sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
      }
      
      return ContentService.createTextOutput(JSON.stringify({ 
        status: "success", 
        message: "Exported successfully", 
        count: rows.length 
      })).setMimeType(ContentService.MimeType.JSON);
    } else if (payload.action === "send_email") {
      // Gửi email cảnh báo/thông báo chi tiết
      MailApp.sendEmail({
        to: payload.to,
        subject: payload.subject,
        body: payload.body
      });
      
      return ContentService.createTextOutput(JSON.stringify({ 
        status: "success", 
        message: "Email sent successfully" 
      })).setMimeType(ContentService.MimeType.JSON);
    }
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ 
      status: "error", 
      message: error.toString() 
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  try {
    const action = e.parameter.action;
    
    if (action === "import") {
      const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
      const values = sheet.getDataRange().getValues();
      
      if (values.length <= 1) {
        return ContentService.createTextOutput(JSON.stringify({ 
          status: "success", 
          data: [] 
        })).setMimeType(ContentService.MimeType.JSON);
      }
      
      const headers = values[0];
      const data = [];
      
      for (let i = 1; i < values.length; i++) {
        const row = values[i];
        const record = {};
        headers.forEach(function(header, idx) {
          record[header] = row[idx];
        });
        data.push(record);
      }
      
      return ContentService.createTextOutput(JSON.stringify({ 
        status: "success", 
        data: data 
      })).setMimeType(ContentService.MimeType.JSON);
    }
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ 
      status: "error", 
      message: error.toString() 
    })).setMimeType(ContentService.MimeType.JSON);
  }
}
```

### Bước 3: Triển khai ứng dụng Web Apps Script
1. Bấm nút **"Triển khai"** (Deploy) ở góc trên bên phải -> chọn **"Triển khai mới"** (New deployment).
2. Nhấp vào biểu tượng bánh răng cài đặt ở "Chọn loại" -> Chọn **"Ứng dụng web"** (Web app).
3. Cấu hình các mục như sau:
   * **Mô tả:** `AI Inventory Web Sync`
   * **Thực thi dưới dạng (Execute as):** `Tôi` (Tài khoản Google cá nhân của bạn)
   * **Ai có quyền truy cập (Who has access):** `Bất kỳ ai` (Anyone) - *Bắt buộc chọn mục này để Web App Client gửi/nhận dữ liệu không bị chặn quyền.*
4. Bấm nút **Triển khai** (Deploy).
5. Google sẽ yêu cầu xác thực và ủy quyền truy cập cho script. Hãy bấm **"Ủy quyền truy cập"** (Authorize access) và chọn tài khoản Google của bạn.
6. Khi thấy cảnh báo bảo mật của Google, hãy nhấp vào **Advanced (Nâng cao)** ở góc dưới bên trái -> Bấm vào link **Go to AI Inventory (unsafe)** hoặc **Đi tới AI Inventory Hub (không an toàn)**.
7. Bấm **Allow (Cho phép)** để cấp quyền.
8. Sau khi triển khai xong, hãy sao chép **URL ứng dụng web** (Web app URL) hiển thị trên màn hình.

### Bước 4: Cấu hình và đồng bộ từ Giao diện Ứng dụng
1. Mở ứng dụng quản lý kho của bạn.
2. Truy cập tab **Cài đặt** (Settings) -> phần **Kết nối đám mây (Cloud Connection)**.
3. Dán URL Web App vừa copy ở trên vào ô **"Google Sheets Apps Script URL"**.
4. Bấm **Lưu cài đặt**.
5. Bây giờ bạn có thể bấm **"Xuất sang Google Sheets"** hoặc **"Nhập từ Google Sheets"** để truyền/nhận dữ liệu hai chiều tức thì.

---

## 🔒 LƯU Ý BẢO MẬT & VẬN HÀNH

1. **Local-First Privacy:** Tất cả thông tin kết nối và API Key được lưu trữ trực tiếp dưới trình duyệt máy cá nhân của bạn qua `localStorage`. Hệ thống không gửi hay lưu trữ các thông tin này lên bất kỳ server trung gian nào khác ngoài Firebase và Google Sheets của chính bạn.
2. **Quy tắc Firestore Rules:** Để bảo vệ dữ liệu khi đưa vào vận hành thực tế, hãy cấu hình lại Rules trong Firebase để chỉ những tài khoản đã đăng nhập mới có quyền đọc/ghi dữ liệu.
3. **Firestore Offline Cache:** Firebase SDK hỗ trợ lưu bộ nhớ đệm tự động giúp ứng dụng vẫn chạy mượt mà ngay cả khi đường truyền internet gặp sự cố. Dữ liệu sẽ tự động đồng bộ lên mây khi mạng được kết nối trở lại.
