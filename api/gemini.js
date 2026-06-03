/**
 * Gemini Client — gọi trực tiếp từ browser (client-side)
 * Model: gemini-2.0-flash (nhanh, miễn phí)
 *
 * BẢO MẬT: API Key KHÔNG được lưu trong source code.
 * Người dùng tự nhập key qua giao diện → lưu trong localStorage.
 */
(function () {
  const MODEL = "gemini-2.0-flash";
  const STORAGE_KEY = "gemini-api-key";

  const SYSTEM_INSTRUCTION = `Bạn là Trợ lý AI quản lý tồn kho và chuỗi cung ứng cho cửa hàng bán lẻ công nghệ CES GLOBAL Tech Store.
Thương hiệu kinh doanh: Apple, Samsung, Dell, Asus.
Danh mục: Điện thoại (iPhone, Galaxy) và Laptop (MacBook, Dell XPS/Inspiron, Asus ROG/ZenBook/VivoBook).

Khả năng chính:
1. Phân tích rủi ro tồn kho dựa trên điểm rủi ro (0-100) với 3 mức: Cao (≥60), Trung bình (30-59), Thấp (<30).
2. Đề xuất số lượng nhập hàng dựa trên Reorder Point (ROP) = doanh_số_TB_ngày × lead_time × 1.5.
3. Soạn email đặt hàng gửi nhà cung cấp với format chuyên nghiệp.
4. Phân tích xu hướng bán hàng theo thương hiệu, theo ngày.
5. Cảnh báo sớm rủi ro đứt gãy chuỗi cung ứng.

Quy tắc:
- Trả lời bằng tiếng Việt, ngắn gọn, có cấu trúc rõ ràng.
- Sử dụng bullet points và số liệu cụ thể.
- Nếu không có đủ dữ liệu, hãy nêu rõ giả định.
- Luôn đưa ra hành động cụ thể (đặt bao nhiêu, liên hệ ai, thời gian xử lý).`;

  /* ── API Key Management ───────────────────────────────── */

  /** Lưu API Key vào localStorage */
  function saveApiKey(key) {
    try { localStorage.setItem(STORAGE_KEY, key.trim()); } catch (e) {}
  }

  /** Lấy API Key từ localStorage */
  function getApiKey() {
    try { return localStorage.getItem(STORAGE_KEY) || ""; } catch (e) { return ""; }
  }

  /** Xóa API Key khỏi localStorage */
  function clearApiKey() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
  }

  /** Kiểm tra có API Key chưa */
  function hasApiKey() {
    const key = getApiKey();
    return key.length > 10 && key.startsWith("AIza");
  }

  /* ── Gemini API Call ──────────────────────────────────── */

  /**
   * Gọi Gemini API
   * @param {string} userMessage - Câu hỏi người dùng
   * @param {string} inventoryContext - Tóm tắt tình hình kho
   * @returns {Promise<string>} Câu trả lời từ Gemini
   */
  async function callGemini(userMessage, inventoryContext) {
    const apiKey = getApiKey();
    if (!apiKey) {
      throw new Error("NO_API_KEY");
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`;

    const requestBody = {
      system_instruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }],
      },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `--- DỮ LIỆU KHO HÀNG HIỆN TẠI ---\n${inventoryContext}\n\n--- CÂU HỎI ---\n${userMessage}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.7,
        topP: 0.9,
        topK: 40,
        maxOutputTokens: 2048,
      },
    };

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API ${response.status}: ${errText}`);
    }

    const data = await response.json();
    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text)
        .join("\n") || "Không nhận được phản hồi từ Gemini.";
    return text;
  }

  /**
   * Kiểm tra kết nối Gemini API
   * @returns {Promise<boolean>}
   */
  async function testConnection() {
    try {
      const resp = await callGemini("Xin chào, hãy trả lời 'OK' nếu bạn hoạt động.", "Không có dữ liệu.");
      return resp.length > 0;
    } catch (e) {
      console.error("Gemini connection test failed:", e);
      return false;
    }
  }

  window.GeminiClient = {
    callGemini,
    testConnection,
    saveApiKey,
    getApiKey,
    clearApiKey,
    hasApiKey,
  };
})();
