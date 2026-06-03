(function () {
  /* ── Default Weights ────────────────────────────────── */
  function getDefaultWeights() {
    return { stockLevel: 0.50, overstock: 0.20, leadTime: 0.20, trend: 0.10 };
  }

  /* ── Filter daily records by date range ─────────────── */
  function filterRecords(product, dateFrom, dateTo) {
    return product.dailyRecords.filter((r) => r.date >= dateFrom && r.date <= dateTo);
  }

  /* ── Aggregate records for a date range ─────────────── */
  function aggregateRecords(records) {
    if (!records.length) {
      return {
        totalSales: 0, avgDailySales: 0, lastStock: 0,
        safetyStock: 5, leadTime: 3, totalPreOrder: 0,
        avgDelay: 0, maxDelay: 0, lastNote: "",
        days: 0, lastDate: "",
      };
    }
    const last = records[records.length - 1];
    const totalSales = records.reduce((s, r) => s + r.dailySales, 0);
    const avgDailySales = totalSales / records.length;
    const totalPreOrder = records.reduce((s, r) => s + r.preOrder, 0);
    const avgDelay = records.reduce((s, r) => s + r.historicalDelay, 0) / records.length;
    const maxDelay = Math.max(...records.map((r) => r.historicalDelay));
    const avgLeadTime = records.reduce((s, r) => s + r.leadTime, 0) / records.length;

    return {
      totalSales,
      avgDailySales,
      lastStock: last.currentStock,
      safetyStock: last.safetyStock,
      leadTime: avgLeadTime,
      totalPreOrder,
      avgDelay,
      maxDelay,
      lastNote: records.filter((r) => r.managerNote).map((r) => r.managerNote).pop() || "",
      days: records.length,
      lastDate: last.date,
    };
  }

  /* ── Risk Scoring ───────────────────────────────────── */
  function scoreProduct(product, agg, weights) {
    /* Stock-out risk (ROP dynamic) */
    const rop = agg.avgDailySales * agg.leadTime + agg.safetyStock;
    const stockRatio = rop > 0 ? agg.lastStock / rop : 1;
    let stockScore;
    if (agg.lastStock === 0) stockScore = 100;
    else if (stockRatio >= 2) stockScore = 0;
    else if (stockRatio >= 1.2) stockScore = 20;
    else if (stockRatio >= 0.8) stockScore = 45;
    else if (stockRatio >= 0.4) stockScore = 70;
    else stockScore = 95;
    /* Pre-order bonus: if customers are waiting, urgency is higher */
    if (agg.totalPreOrder > 0) stockScore = Math.min(100, stockScore + 15);

    /* Overstock & depreciation risk */
    const currentYear = 2026;
    const age = currentYear - product.releaseYear;
    const daysOfStock = agg.avgDailySales > 0 ? agg.lastStock / agg.avgDailySales : 999;
    let overstockScore;
    if (daysOfStock >= 90 && age >= 2) overstockScore = 95;
    else if (daysOfStock >= 60) overstockScore = 80;
    else if (daysOfStock >= 30 && age >= 1) overstockScore = 60;
    else if (daysOfStock >= 20) overstockScore = 30;
    else overstockScore = 0;

    /* Lead time risk */
    const delayRatio = product.defaultLeadTime > 0 ? agg.avgDelay / product.defaultLeadTime : 0;
    const ratingPenalty = Math.max(0, (4.5 - product.supplierRating) * 12);
    const leadTimeScore = Math.min(100, delayRatio * 80 + ratingPenalty + (agg.maxDelay >= 5 ? 20 : 0));

    /* Sales trend risk */
    let trendScore;
    if (agg.avgDailySales < 0.5) trendScore = 80;
    else if (agg.avgDailySales < 1) trendScore = 60;
    else if (agg.avgDailySales < 2) trendScore = 35;
    else trendScore = 10;

    /* Weighted composite */
    const composite =
      stockScore * weights.stockLevel +
      overstockScore * weights.overstock +
      leadTimeScore * weights.leadTime +
      trendScore * weights.trend;

    /* Emergency bonus: critical situations get extra points */
    let emergencyBonus = 0;
    if (agg.lastStock === 0) emergencyBonus += 15; // Hết hàng hoàn toàn
    if (agg.totalPreOrder > 0) emergencyBonus += 10; // Có khách đang chờ
    if (agg.maxDelay >= 5) emergencyBonus += 8; // NCC trễ nghiêm trọng

    const riskScore = Math.round(Math.min(100, Math.max(0, composite + emergencyBonus)) * 10) / 10;
    const tier = riskScore >= 60 ? "high" : riskScore >= 30 ? "medium" : "low";

    /* Flags */
    const flags = [];
    if (stockScore >= 50) flags.push("stockLevel");
    if (overstockScore >= 50) flags.push("overstock");
    if (leadTimeScore >= 40) flags.push("leadTime");
    if (trendScore >= 50) flags.push("trend");
    if (!flags.length) flags.push("stable");

    /* Subject scores (operational health) */
    const demandScore = Math.min(100, Math.max(0, agg.avgDailySales * 15));
    const stockHealthScore = Math.min(100, Math.max(0, 100 - stockScore));
    const supplierScore = Math.min(100, Math.max(0, product.supplierRating * 20));
    const margin = product.retailPrice > 0 ? ((product.retailPrice - product.costPrice) / product.retailPrice) * 100 : 0;
    const marginScore = Math.min(100, Math.max(0, margin * 3));

    const subjectScores = {
      Demand: Math.round(demandScore),
      Stock: Math.round(stockHealthScore),
      Supplier: Math.round(supplierScore),
      Margin: Math.round(marginScore),
    };

    /* Explanation */
    const flagLabels = { stockLevel: "Cháy hàng", overstock: "Tồn đọng", leadTime: "Trễ giao hàng", trend: "Doanh thu sụt giảm", stable: "Ổn định" };
    const mainIssues = flags.map((f) => flagLabels[f] || f).join(" và ");
    const explanation = `${product.name} đang ở trạng thái ${mainIssues}. ` +
      `Tồn kho hiện tại: ${agg.lastStock} cái (an toàn: ${agg.safetyStock} cái), ` +
      `doanh số TB: ${agg.avgDailySales.toFixed(1)} cái/ngày, trễ giao hàng: ${agg.avgDelay.toFixed(1)} ngày.`;

    /* Interventions */
    const interventions = [];
    if (stockScore >= 50) {
      interventions.push(`⚡ Đặt hàng khẩn cấp ${Math.ceil(rop * 1.5)} cái từ ${product.supplierName}.`);
    }
    if (overstockScore >= 50) {
      interventions.push(`📉 Cân nhắc giảm giá hoặc chương trình khuyến mãi để đẩy hàng tồn.`);
    }
    if (leadTimeScore >= 40) {
      interventions.push(`📞 Liên hệ ${product.supplierName} để xác nhận tiến độ giao hàng.`);
    }
    if (trendScore >= 50) {
      interventions.push(`📊 Xem xét chiến lược marketing hoặc combo bán kèm để kích cầu.`);
    }
    if (!interventions.length) {
      interventions.push("✅ Sản phẩm đang vận hành ổn định, không cần hành động khẩn cấp.");
    }

    /* Parent/Supplier note */
    const parentNote = riskScore >= 30
      ? `Kính gửi: ${product.supplierName}\nChủ đề: Yêu cầu bổ sung hàng hóa — ${product.name}\n\nChúng tôi nhận thấy sản phẩm ${product.name} (${product.config}) đang có mức tồn kho ${agg.lastStock} cái, doanh số trung bình ${agg.avgDailySales.toFixed(1)} cái/ngày.\n\nĐề xuất: Bổ sung ${Math.ceil(rop * 2)} cái trong vòng ${product.defaultLeadTime} ngày.\n\nTrân trọng,\nĐội ngũ quản lý kho`
      : "Sản phẩm đang ổn định, chưa cần liên hệ nhà cung cấp.";

    return {
      product,
      agg,
      riskScore,
      tier,
      flags,
      subjectScores,
      explanation,
      interventions,
      parentNote,
      rop: Math.round(rop),
      handled: false,
    };
  }

  /* ── Analyze all products ───────────────────────────── */
  function analyzeProducts(products, dateFrom, dateTo, weights) {
    return products.map((product) => {
      const records = filterRecords(product, dateFrom, dateTo);
      const agg = aggregateRecords(records);
      return scoreProduct(product, agg, weights);
    });
  }

  /* ── Build Overview ─────────────────────────────────── */
  function buildOverview(analysis) {
    const count = analysis.length || 1;
    const avgRisk = (analysis.reduce((s, a) => s + a.riskScore, 0) / count).toFixed(1);
    const totalSales = analysis.reduce((s, a) => s + a.agg.totalSales, 0);
    const highCount = analysis.filter((a) => a.tier === "high").length;
    const mediumCount = analysis.filter((a) => a.tier === "medium").length;
    const avgDelay = (analysis.reduce((s, a) => s + a.agg.avgDelay, 0) / count).toFixed(1);
    return { averageRisk: avgRisk, totalSales, highRiskCount: highCount, mediumRiskCount: mediumCount, averageDelay: parseFloat(avgDelay) };
  }

  /* ── Risk Distribution ──────────────────────────────── */
  function buildRiskDistribution(analysis) {
    const high = analysis.filter((a) => a.tier === "high").length;
    const medium = analysis.filter((a) => a.tier === "medium").length;
    const low = analysis.filter((a) => a.tier === "low").length;
    return [
      { label: "Cao", value: high, color: "#DC2626" },
      { label: "Vừa", value: medium, color: "#F59E0B" },
      { label: "Thấp", value: low, color: "#16A34A" },
    ];
  }

  /* ── Daily Trend (for line chart) ───────────────────── */
  function buildDailyTrend(products, dateFrom, dateTo, weights) {
    const dates = window.AppData.ALL_DATES.filter((d) => d >= dateFrom && d <= dateTo);
    return dates.map((date) => {
      let totalSales = 0, totalStock = 0, totalRisk = 0;
      products.forEach((p) => {
        const rec = p.dailyRecords.find((r) => r.date === date);
        if (rec) {
          totalSales += rec.dailySales;
          totalStock += rec.currentStock;
        }
      });
      const avgSales = products.length ? totalSales / products.length : 0;
      const avgStock = products.length ? totalStock / products.length : 0;
      return { date, label: date.slice(5), totalSales, avgSales, totalStock, avgStock };
    });
  }

  /* ── Subject Averages ───────────────────────────────── */
  function buildSubjectAverages(analysis) {
    const subjects = ["Demand", "Stock", "Supplier", "Margin"];
    return subjects.map((sub) => {
      const avg = analysis.reduce((s, a) => s + (a.subjectScores[sub] || 0), 0) / (analysis.length || 1);
      return { subject: sub, score: Math.round(avg) };
    });
  }

  /* ── Scatter Points ─────────────────────────────────── */
  function buildScatterPoints(analysis) {
    return analysis.map((a) => ({
      name: a.product.name,
      x: a.agg.lastStock,
      y: a.agg.totalSales,
      tier: a.tier,
    }));
  }

  /* ── Intervention Queue ─────────────────────────────── */
  function buildInterventionQueue(analysis) {
    return [...analysis]
      .filter((a) => a.riskScore >= 20)
      .sort((a, b) => b.riskScore - a.riskScore)
      .slice(0, 10)
      .map((a, i) => ({
        priority: `#${i + 1}`,
        productId: a.product.id,
        productName: a.product.name,
        brand: a.product.brand,
        riskScore: a.riskScore,
        tier: a.tier,
        mainFlag: a.flags[0],
        action: a.interventions[0],
        note: a.agg.lastNote || `Tồn kho: ${a.agg.lastStock}, doanh số TB: ${a.agg.avgDailySales.toFixed(1)}/ngày`,
        handled: a.handled,
      }));
  }

  /* ── Brand Insights ─────────────────────────────────── */
  function buildBrandInsights(analysis) {
    const brandMap = {};
    analysis.forEach((a) => {
      const b = a.product.brand;
      if (!brandMap[b]) brandMap[b] = [];
      brandMap[b].push(a);
    });
    return Object.entries(brandMap).map(([brand, items]) => {
      const avgRisk = (items.reduce((s, a) => s + a.riskScore, 0) / items.length).toFixed(1);
      const totalSales = items.reduce((s, a) => s + a.agg.totalSales, 0);
      const avgStock = Math.round(items.reduce((s, a) => s + a.agg.lastStock, 0) / items.length);
      const subjects = buildSubjectAverages(items);
      const weakest = subjects.reduce((min, s) => s.score < min.score ? s : min, subjects[0]);
      return { brand, averageRisk: parseFloat(avgRisk), totalSales, avgStock, weakestSubject: weakest, count: items.length };
    }).sort((a, b) => b.averageRisk - a.averageRisk);
  }

  /* ── Weekly Report ──────────────────────────────────── */
  function buildReport(analysis, dateFrom, dateTo, role) {
    const overview = buildOverview(analysis);
    const brands = buildBrandInsights(analysis);
    const queue = buildInterventionQueue(analysis);
    const now = new Date();
    const exportDate = `${now.getDate().toString().padStart(2,"0")}/${(now.getMonth()+1).toString().padStart(2,"0")}/${now.getFullYear()} ${now.getHours().toString().padStart(2,"0")}:${now.getMinutes().toString().padStart(2,"0")}`;
    const fromDisplay = dateFrom.split("-").reverse().join("/");
    const toDisplay = dateTo.split("-").reverse().join("/");

    let report = "";
    report += "═══════════════════════════════════════════════════\n";
    report += "       BÁO CÁO TÌNH HÌNH KHO HÀNG\n";
    report += "       AI Inventory Risk & Supply Chain Hub\n";
    report += "═══════════════════════════════════════════════════\n\n";
    report += `Cửa hàng:     CES GLOBAL Tech Store\n`;
    report += `Khoảng thời gian: ${fromDisplay} — ${toDisplay}\n`;
    report += `Ngày xuất:    ${exportDate}\n`;
    report += `Người xuất:   ${role === "admin" ? "Quản trị viên" : "Nhân viên"}\n\n`;
    report += "───────────────────────────────────────────────────\n";
    report += " TÓM TẮT THỰC TRẠNG KHO HÀNG\n";
    report += "───────────────────────────────────────────────────\n";
    report += `Điểm rủi ro trung bình hệ thống: ${overview.averageRisk}\n`;
    report += `Tổng doanh số trong kỳ: ${overview.totalSales} cái\n`;
    report += `Sản phẩm rủi ro CAO: ${overview.highRiskCount}\n`;
    report += `Sản phẩm rủi ro TRUNG BÌNH: ${overview.mediumRiskCount}\n`;
    report += `Số ngày trễ giao TB của NCC: ${overview.averageDelay} ngày\n\n`;

    report += "───────────────────────────────────────────────────\n";
    report += " ĐÁNH GIÁ THEO THƯƠNG HIỆU\n";
    report += "───────────────────────────────────────────────────\n";
    brands.forEach((b) => {
      report += `• ${b.brand}: Rủi ro TB ${b.averageRisk}, doanh số ${b.totalSales} cái, tồn kho TB ${b.avgStock}\n`;
    });
    report += "\n";

    if (queue.length) {
      report += "───────────────────────────────────────────────────\n";
      report += " SẢN PHẨM CẦN XỬ LÝ KHẨN CẤP\n";
      report += "───────────────────────────────────────────────────\n";
      queue.slice(0, 5).forEach((q) => {
        report += `${q.priority} ${q.productName} (${q.brand}) — Rủi ro: ${q.riskScore}\n`;
        report += `   → ${q.action}\n`;
      });
      report += "\n";
    }

    report += "═══════════════════════════════════════════════════\n";
    report += " Được tạo tự động bởi AI Inventory Hub\n";
    report += "═══════════════════════════════════════════════════\n";

    return report;
  }

  /* ── Find product by name ───────────────────────────── */
  function findProductByName(analysis, query) {
    return analysis.find((a) =>
      a.product.name.toLowerCase().includes(query) ||
      a.product.id.toLowerCase().includes(query)
    );
  }

  /* ── Exports ────────────────────────────────────────── */
  window.AppAnalysis = {
    getDefaultWeights,
    analyzeProducts,
    buildOverview,
    buildRiskDistribution,
    buildDailyTrend,
    buildSubjectAverages,
    buildScatterPoints,
    buildInterventionQueue,
    buildBrandInsights,
    buildReport,
    findProductByName,
  };
})();
