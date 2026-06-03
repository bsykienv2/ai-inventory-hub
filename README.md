# 🏪 AI Inventory Risk & Supply Chain Intelligence Hub

> Hệ thống quản lý tồn kho thông minh, cảnh báo sớm nguy cơ đứt gãy chuỗi cung ứng cho cửa hàng bán lẻ công nghệ.
> **Google AI Bootcamp 2026 — Capstone Project**

## ✨ Tính năng chính

| Tính năng | Mô tả |
|---|---|
| 📊 **Dashboard tổng quan** | 4 metric chính, 4 biểu đồ SVG, bộ lọc ngày linh hoạt |
| 📦 **Danh mục sản phẩm** | 20 SP (Apple, Samsung, Dell, Asus) với panel chi tiết |
| ⚠️ **Cảnh báo & Xử lý** | Hàng đợi ưu tiên theo mức rủi ro giảm dần |
| 📄 **Báo cáo chuyên nghiệp** | Header đầy đủ, sao chép & tải xuống (.txt) |
| 🤖 **Trợ lý AI Copilot** | Tích hợp Gemini 2.0 Flash + fallback nội bộ |
| ⚙️ **Cài đặt Admin** | Trọng số rủi ro tùy chỉnh, import CSV |

## 🧠 Google AI Integration

1. **Gemini 2.0 Flash** — Trợ lý AI phân tích tồn kho, soạn email NCC, đề xuất nhập hàng
2. **NotebookLM** — Knowledge base chứa tài liệu quản lý kho và chuỗi cung ứng
3. **Google AI Studio** — Prompt engineering cho system instruction

## 🏗️ Kiến trúc

```
GOOGLE_AI_BOOTCAMP/
├── index.html          # SPA shell (Single Page Application)
├── styles.css          # Design system (Inter font, white/silver theme)
├── api/
│   └── gemini.js       # Gemini 2.0 Flash client (browser-side)
└── scripts/
    ├── data.js         # 20 SP × 30 ngày dữ liệu deterministic
    ├── analysis.js     # Risk engine: ROP + weighted scoring + emergency bonus
    ├── chat.js         # AI chat: Gemini integration + smart fallback
    └── app.js          # SPA routing, RBAC, chart rendering, state mgmt
```

## 🚀 Chạy dự án

```bash
# Chạy local server
python -m http.server 8000

# Truy cập
http://localhost:8000
```

## 📊 Thuật toán Risk Scoring

```
RiskScore = StockScore × 50% + OverstockScore × 20% + LeadTimeScore × 20% + TrendScore × 10%
          + EmergencyBonus (stock=0: +15, pre-order: +10, delay≥5: +8)

Phân loại: CAO (≥60) | TRUNG BÌNH (30-59) | THẤP (<30)
```

## 🎭 Kịch bản rủi ro mẫu

| Sản phẩm | Kịch bản | Mô tả |
|---|---|---|
| iPhone 15 Pro Max | 🔴 Cháy hàng | Flash sale → tồn kho = 0 ngày 14-18 |
| Galaxy S24 Ultra | 🔴 Cháy hàng cuối kỳ | Doanh số tăng mạnh ngày 22-29 |
| Dell XPS 15 | 🔴 Khủng hoảng kép | Hết hàng + NCC trễ 6 ngày |
| Asus ROG Zephyrus G14 | 🟡 Trễ NCC | Thiếu chip GPU, trễ 7 ngày |
| Galaxy Z Fold5 | 🟡 Tồn đọng | Thế hệ cũ, doanh số ≈ 0 |
| Dell XPS 13 Plus | 🟡 Tồn đọng + Trễ | Bán chậm + NCC trễ giao |

## 🔐 Phân quyền (RBAC)

- **Admin**: Truy cập đầy đủ + Cài đặt trọng số + Import CSV + Xuất báo cáo
- **Nhân viên**: Chỉ xem Dashboard, Sản phẩm, Cảnh báo, AI Chat

## 📝 License

MIT © 2026 — Google AI Bootcamp Capstone Project
