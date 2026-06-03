(function () {
  /* ── Fallback (no Gemini) ───────────────────────────── */
  function fallbackAnswer(query, contextSummary, analysis) {
    const q = query.toLowerCase();

    if (q.includes("khẩn") || q.includes("cháy hàng") || q.includes("rủi ro cao")) {
      const high = analysis.filter(a => a.tier === "high").sort((a, b) => b.riskScore - a.riskScore);
      if (!high.length) return "Hiện không có sản phẩm nào ở mức rủi ro cao. Hệ thống đang vận hành ổn định.";
      let resp = `🚨 Có ${high.length} sản phẩm rủi ro cao cần xử lý:\n\n`;
      high.slice(0, 5).forEach((a, i) => {
        resp += `${i + 1}. ${a.product.name} (${a.product.brand}) — Rủi ro: ${a.riskScore}\n`;
        resp += `   Tồn kho: ${a.agg.lastStock} | Doanh số: ${a.agg.totalSales}\n`;
        resp += `   → ${a.interventions[0]}\n\n`;
      });
      return resp;
    }

    if (q.includes("thương hiệu") || q.includes("nhãn hàng") || q.includes("brand")) {
      const brands = window.AppAnalysis.buildBrandInsights(analysis);
      let resp = "📊 Đánh giá theo thương hiệu:\n\n";
      brands.forEach(b => {
        const emoji = b.averageRisk >= 60 ? "🔴" : b.averageRisk >= 30 ? "🟡" : "🟢";
        resp += `${emoji} ${b.brand}: Rủi ro TB ${b.averageRisk}, doanh số ${b.totalSales}, ${b.count} SP\n`;
      });
      return resp;
    }

    if (q.includes("email") || q.includes("nhà cung cấp") || q.includes("ncc") || q.includes("nhập hàng")) {
      const high = analysis.filter(a => a.tier === "high").sort((a, b) => b.riskScore - a.riskScore);
      if (!high.length) return "✅ Không có sản phẩm rủi ro cao cần đặt hàng khẩn cấp.";
      return `📧 Email mẫu cho sản phẩm rủi ro cao nhất:\n\n${high[0].parentNote}`;
    }

    if (q.includes("tổng quan") || q.includes("tình hình") || q.includes("chung")) {
      const ov = window.AppAnalysis.buildOverview(analysis);
      return `📋 TỔNG QUAN KHO HÀNG\n\n` +
        `• Rủi ro trung bình: ${ov.averageRisk}/100\n` +
        `• Tổng doanh số: ${ov.totalSales.toLocaleString()} cái\n` +
        `• SP rủi ro cao: ${ov.highRiskCount}\n` +
        `• SP rủi ro trung bình: ${ov.mediumRiskCount}\n` +
        `• SP rủi ro thấp: ${ov.lowRiskCount}\n` +
        `• Trễ NCC trung bình: ${ov.averageDelay} ngày`;
    }

    /* Product-specific query */
    const found = analysis.find(a =>
      a.product.name.toLowerCase().includes(q) ||
      a.product.id.toLowerCase().includes(q)
    );
    if (found) {
      return `📦 ${found.product.name} (${found.product.brand}):\n` +
        `• Mã: ${found.product.id}\n` +
        `• Tồn kho: ${found.agg.lastStock} cái\n` +
        `• Doanh số: ${found.agg.totalSales} cái\n` +
        `• Rủi ro: ${found.riskScore} (${found.tier === 'high' ? '🔴 CAO' : found.tier === 'medium' ? '🟡 TRUNG BÌNH' : '🟢 THẤP'})\n` +
        `• ROP: ${found.rop}\n` +
        `• ${found.explanation}\n` +
        `• Đề xuất: ${found.interventions[0]}`;
    }

    return `${contextSummary}\n\nVui lòng hỏi cụ thể hơn, ví dụ:\n• "Sản phẩm rủi ro cao"\n• "Phân tích iPhone 15 Pro Max"\n• "Soạn email nhà cung cấp"\n• "Tình hình chung"`;
  }

  /* ── Build rich context for Gemini ──────────────────── */
  function buildGeminiContext(contextSummary, analysis) {
    const top5 = analysis.sort((a, b) => b.riskScore - a.riskScore).slice(0, 5);
    let ctx = contextSummary + "\n\n";
    ctx += "TOP 5 SẢN PHẨM RỦI RO CAO NHẤT:\n";
    top5.forEach((a, i) => {
      ctx += `${i + 1}. ${a.product.name} (${a.product.brand}) — Rủi ro: ${a.riskScore}, ` +
        `Tồn: ${a.agg.lastStock}, Bán: ${a.agg.totalSales}, ROP: ${a.rop}, ` +
        `Lead time: ${a.agg.avgLeadTime} ngày, Delay: ${a.agg.avgDelay} ngày\n`;
    });
    ctx += "\nTẤT CẢ SẢN PHẨM:\n";
    analysis.forEach(a => {
      ctx += `• ${a.product.id} ${a.product.name}: rủi ro=${a.riskScore} (${a.tier}), tồn=${a.agg.lastStock}, bán=${a.agg.totalSales}\n`;
    });
    return ctx;
  }

  /* ── Process Message ────────────────────────────────── */
  async function processMessage(query, contextSummary, analysis, useGemini) {
    if (useGemini && window.GeminiClient) {
      try {
        const richContext = buildGeminiContext(contextSummary, analysis);
        const reply = await window.GeminiClient.callGemini(query, richContext);
        return reply;
      } catch (err) {
        console.error("Gemini error:", err);
        /* Parse user-friendly error */
        let errMsg = "kết nối thất bại";
        try {
          if (err.message.includes("API key")) errMsg = "API Key không hợp lệ";
          else if (err.message.includes("400")) errMsg = "yêu cầu không hợp lệ";
          else if (err.message.includes("429")) errMsg = "đã vượt giới hạn gọi API";
          else if (err.message.includes("500")) errMsg = "lỗi máy chủ Google";
          else if (err.message.includes("Failed to fetch")) errMsg = "không có kết nối mạng";
        } catch(_) {}
        return fallbackAnswer(query, contextSummary, analysis) +
          "\n\n⚠️ Gemini API " + errMsg + ". Đã dùng phân tích nội bộ thay thế.";
      }
    }
    return fallbackAnswer(query, contextSummary, analysis);
  }

  window.AppChat = { processMessage };
})();
