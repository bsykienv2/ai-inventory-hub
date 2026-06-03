(function () {
  /* ── Helpers ────────────────────────────────────────── */
  function dateStr(y, m, d) {
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }

  function generateDateRange(startISO, days) {
    const dates = [];
    const start = new Date(startISO);
    for (let i = 0; i < days; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      dates.push(dateStr(d.getFullYear(), d.getMonth() + 1, d.getDate()));
    }
    return dates;
  }

  const DATE_START = "2026-05-01";
  const DATE_DAYS = 30;
  const ALL_DATES = generateDateRange(DATE_START, DATE_DAYS);

  /* ── Seeded Random (deterministic) ──────────────────── */
  function seededRng(seed) {
    let s = seed;
    return function (min, max) {
      s = (s * 16807 + 12345) & 0x7fffffff;
      return min + (s % (max - min + 1));
    };
  }

  /* ── Product Catalog ────────────────────────────────── */
  const PRODUCTS = [
    { id: "P01", name: "iPhone 15 Pro Max", category: "Phone", brand: "Apple", config: "256GB, Titanium Blue", releaseYear: 2024, costPrice: 28000000, retailPrice: 34990000, safetyStock: 5, defaultLeadTime: 3, supplierName: "Apple Vietnam Distribution", supplierRating: 4.8 },
    { id: "P02", name: "iPhone 15", category: "Phone", brand: "Apple", config: "128GB, Blue", releaseYear: 2024, costPrice: 18000000, retailPrice: 22990000, safetyStock: 8, defaultLeadTime: 3, supplierName: "Apple Vietnam Distribution", supplierRating: 4.8 },
    { id: "P03", name: "iPhone 14", category: "Phone", brand: "Apple", config: "128GB, Midnight", releaseYear: 2023, costPrice: 14000000, retailPrice: 17990000, safetyStock: 10, defaultLeadTime: 3, supplierName: "Apple Vietnam Distribution", supplierRating: 4.8 },
    { id: "P04", name: "MacBook Air 13 M3", category: "Laptop", brand: "Apple", config: "8GB/256GB, Starlight", releaseYear: 2024, costPrice: 24000000, retailPrice: 27990000, safetyStock: 4, defaultLeadTime: 5, supplierName: "Apple Vietnam Distribution", supplierRating: 4.8 },
    { id: "P05", name: "MacBook Pro 14 M3", category: "Laptop", brand: "Apple", config: "18GB/512GB, Space Black", releaseYear: 2024, costPrice: 38000000, retailPrice: 44990000, safetyStock: 3, defaultLeadTime: 5, supplierName: "Apple Vietnam Distribution", supplierRating: 4.8 },
    { id: "P06", name: "Galaxy S24 Ultra", category: "Phone", brand: "Samsung", config: "256GB, Titanium Gray", releaseYear: 2024, costPrice: 25000000, retailPrice: 31990000, safetyStock: 5, defaultLeadTime: 4, supplierName: "Samsung Vina", supplierRating: 4.5 },
    { id: "P07", name: "Galaxy S24 Plus", category: "Phone", brand: "Samsung", config: "256GB, Cobalt Violet", releaseYear: 2024, costPrice: 19000000, retailPrice: 24990000, safetyStock: 6, defaultLeadTime: 4, supplierName: "Samsung Vina", supplierRating: 4.5 },
    { id: "P08", name: "Galaxy A55", category: "Phone", brand: "Samsung", config: "128GB, Ice Blue", releaseYear: 2024, costPrice: 7500000, retailPrice: 9990000, safetyStock: 15, defaultLeadTime: 3, supplierName: "Samsung Vina", supplierRating: 4.5 },
    { id: "P09", name: "Galaxy Z Fold5", category: "Phone", brand: "Samsung", config: "256GB, Phantom Black", releaseYear: 2023, costPrice: 32000000, retailPrice: 39990000, safetyStock: 3, defaultLeadTime: 5, supplierName: "Samsung Vina", supplierRating: 4.5 },
    { id: "P10", name: "Galaxy Book4 Pro", category: "Laptop", brand: "Samsung", config: "16GB/512GB, Moonstone Gray", releaseYear: 2024, costPrice: 28000000, retailPrice: 33990000, safetyStock: 3, defaultLeadTime: 6, supplierName: "Samsung Vina", supplierRating: 4.5 },
    { id: "P11", name: "Dell XPS 15", category: "Laptop", brand: "Dell", config: "16GB/512GB, i7-13700H", releaseYear: 2023, costPrice: 30000000, retailPrice: 36990000, safetyStock: 3, defaultLeadTime: 7, supplierName: "Dell Technologies VN", supplierRating: 4.2 },
    { id: "P12", name: "Dell XPS 13 Plus", category: "Laptop", brand: "Dell", config: "16GB/512GB, i7-1360P", releaseYear: 2023, costPrice: 26000000, retailPrice: 31990000, safetyStock: 3, defaultLeadTime: 7, supplierName: "Dell Technologies VN", supplierRating: 4.2 },
    { id: "P13", name: "Dell Inspiron 15", category: "Laptop", brand: "Dell", config: "8GB/256GB, i5-1335U", releaseYear: 2024, costPrice: 13000000, retailPrice: 16490000, safetyStock: 8, defaultLeadTime: 5, supplierName: "Dell Technologies VN", supplierRating: 4.2 },
    { id: "P14", name: "Dell Vostro 3520", category: "Laptop", brand: "Dell", config: "8GB/256GB, i5-1235U", releaseYear: 2023, costPrice: 11000000, retailPrice: 13990000, safetyStock: 10, defaultLeadTime: 5, supplierName: "Dell Technologies VN", supplierRating: 4.2 },
    { id: "P15", name: "Dell Latitude 5540", category: "Laptop", brand: "Dell", config: "16GB/512GB, i7-1365U", releaseYear: 2023, costPrice: 24000000, retailPrice: 28990000, safetyStock: 3, defaultLeadTime: 7, supplierName: "Dell Technologies VN", supplierRating: 4.2 },
    { id: "P16", name: "Asus ROG Zephyrus G14", category: "Laptop", brand: "Asus", config: "16GB/1TB, Ryzen 9, RTX 4060", releaseYear: 2024, costPrice: 35000000, retailPrice: 41990000, safetyStock: 3, defaultLeadTime: 6, supplierName: "Asus Vietnam", supplierRating: 4.0 },
    { id: "P17", name: "Asus ZenBook 14 OLED", category: "Laptop", brand: "Asus", config: "16GB/512GB, i7-1360P", releaseYear: 2024, costPrice: 22000000, retailPrice: 26990000, safetyStock: 4, defaultLeadTime: 5, supplierName: "Asus Vietnam", supplierRating: 4.0 },
    { id: "P18", name: "Asus VivoBook 15", category: "Laptop", brand: "Asus", config: "8GB/512GB, i5-1335U", releaseYear: 2024, costPrice: 12000000, retailPrice: 14990000, safetyStock: 10, defaultLeadTime: 4, supplierName: "Asus Vietnam", supplierRating: 4.0 },
    { id: "P19", name: "Asus TUF Gaming F15", category: "Laptop", brand: "Asus", config: "16GB/512GB, i7, RTX 4050", releaseYear: 2024, costPrice: 22000000, retailPrice: 26990000, safetyStock: 5, defaultLeadTime: 5, supplierName: "Asus Vietnam", supplierRating: 4.0 },
    { id: "P20", name: "Asus ExpertBook B5", category: "Laptop", brand: "Asus", config: "16GB/512GB, i7-1355U", releaseYear: 2023, costPrice: 20000000, retailPrice: 24990000, safetyStock: 3, defaultLeadTime: 6, supplierName: "Asus Vietnam", supplierRating: 4.0 },
  ];

  /* ── Scenario Profiles ─────────────────────────────── */
  const SCENARIOS = {
    // P01: iPhone 15 Pro Max — CHÁY HÀNG (stock-out crisis): bán mạnh, tồn kho cạn
    P01: { type: "stockout", baseSales: 5, startStock: 18, crisisDays: [13,14,15,16,17,18], surgeMultiplier: 3, note: "KHẨN CẤP: Hết hàng, 12 khách đang chờ." },
    // P06: Galaxy S24 Ultra — CHÁY HÀNG CUỐI KỲ
    P06: { type: "stockout_late", baseSales: 4, startStock: 15, crisisDays: [22,23,24,25,26,27,28,29], surgeMultiplier: 2.5, note: "Bán mạnh cuối tháng, tồn kho sắp hết." },
    // P16: Asus ROG Zephyrus — TRỄ NCC NGHIÊM TRỌNG
    P16: { type: "supplier_delay", baseSales: 2, startStock: 8, delayDays: [14,15,16,17,18,19,20,21,22,23], delayAmount: 7, note: "NCC Asus thông báo trễ giao 7 ngày do thiếu chip GPU." },
    // P09: Galaxy Z Fold5 — BÁN CHẬM + TỒN ĐỌNG CAO
    P09: { type: "overstock", baseSales: 0, startStock: 25, note: "Sản phẩm thế hệ cũ, doanh số gần bằng 0. Cân nhắc xả hàng." },
    // P12: Dell XPS 13 Plus — TỒN ĐỌNG + TRỄ NCC
    P12: { type: "overstock_delay", baseSales: 0, startStock: 20, delayDays: [10,11,12,13,14,15], delayAmount: 5, note: "Hàng tồn cao + NCC trễ, nên tạm dừng nhập." },
    // P11: Dell XPS 15 — CHÁY HÀNG + TRỄ NCC (kết hợp)
    P11: { type: "combined_crisis", baseSales: 3, startStock: 10, crisisDays: [18,19,20,21,22], surgeMultiplier: 2, delayDays: [18,19,20,21,22,23,24], delayAmount: 6, note: "Vừa hết hàng vừa NCC trễ giao - khủng hoảng kép." },
    // Normal products
    P02: { type: "normal", baseSales: 6, startStock: 30 },
    P03: { type: "normal_high", baseSales: 7, startStock: 25 },
    P04: { type: "normal", baseSales: 2, startStock: 14 },
    P05: { type: "normal", baseSales: 3, startStock: 12 },
    P07: { type: "weekend_surge", baseSales: 3, startStock: 20 },
    P08: { type: "steady_high", baseSales: 8, startStock: 50 },
    P10: { type: "normal", baseSales: 1, startStock: 8 },
    P13: { type: "normal_high", baseSales: 4, startStock: 30 },
    P14: { type: "normal_high", baseSales: 5, startStock: 35 },
    P15: { type: "normal", baseSales: 1, startStock: 6 },
    P17: { type: "normal", baseSales: 2, startStock: 12 },
    P18: { type: "steady_high", baseSales: 6, startStock: 40 },
    P19: { type: "weekend_surge", baseSales: 3, startStock: 15 },
    P20: { type: "normal", baseSales: 1, startStock: 7 },
  };

  /* ── Sample Data Generator (30 days, deterministic) ─── */
  function buildSampleData() {
    return PRODUCTS.map((product) => {
      const scenario = SCENARIOS[product.id] || { type: "normal", baseSales: 2, startStock: 15 };
      const rng = seededRng(parseInt(product.id.replace("P", "")) * 31 + 42);
      let stock = scenario.startStock;
      const dailyRecords = [];

      ALL_DATES.forEach((date, dayIndex) => {
        let sales = scenario.baseSales + rng(-1, 1);
        let delay = 0;
        let leadTime = product.defaultLeadTime;
        let promo = "none";
        let season = 1.0;
        let preOrder = 0;
        let note = "";
        const dayOfWeek = new Date(date).getDay();

        switch (scenario.type) {
          case "stockout":
            if (scenario.crisisDays && scenario.crisisDays.includes(dayIndex)) {
              sales = Math.round(scenario.baseSales * scenario.surgeMultiplier) + rng(0, 3);
              promo = "flash_sale";
              season = 1.5;
              if (stock <= 2) preOrder = rng(3, 8);
              if (dayIndex === scenario.crisisDays[scenario.crisisDays.length - 1]) note = scenario.note;
            }
            break;

          case "stockout_late":
            if (scenario.crisisDays && scenario.crisisDays.includes(dayIndex)) {
              sales = Math.round(scenario.baseSales * scenario.surgeMultiplier) + rng(0, 2);
              season = 1.3;
              if (stock <= 3) preOrder = rng(2, 6);
              if (dayIndex === scenario.crisisDays[scenario.crisisDays.length - 1]) note = scenario.note;
            }
            break;

          case "supplier_delay":
            if (scenario.delayDays && scenario.delayDays.includes(dayIndex)) {
              delay = scenario.delayAmount;
              leadTime = product.defaultLeadTime + delay;
              if (dayIndex === scenario.delayDays[0]) note = scenario.note;
            }
            break;

          case "overstock":
            sales = rng(0, 1); // Gần như không bán
            if (dayIndex === 15) note = scenario.note;
            break;

          case "overstock_delay":
            sales = rng(0, 1);
            if (scenario.delayDays && scenario.delayDays.includes(dayIndex)) {
              delay = scenario.delayAmount;
              leadTime = product.defaultLeadTime + delay;
            }
            if (dayIndex === 12) note = scenario.note;
            break;

          case "combined_crisis":
            if (scenario.crisisDays && scenario.crisisDays.includes(dayIndex)) {
              sales = Math.round(scenario.baseSales * scenario.surgeMultiplier) + rng(0, 2);
              promo = "active";
              if (stock <= 2) preOrder = rng(2, 5);
            }
            if (scenario.delayDays && scenario.delayDays.includes(dayIndex)) {
              delay = scenario.delayAmount;
              leadTime = product.defaultLeadTime + delay;
            }
            if (dayIndex === 22) note = scenario.note;
            break;

          case "weekend_surge":
            if (dayOfWeek === 0 || dayOfWeek === 6) {
              sales = scenario.baseSales + rng(3, 6);
              season = 1.2;
            }
            break;

          case "steady_high":
            sales = scenario.baseSales + rng(-1, 2);
            break;

          case "normal_high":
            sales = scenario.baseSales + rng(-1, 2);
            break;

          default: // normal
            sales = scenario.baseSales + rng(-1, 1);
            break;
        }

        sales = Math.max(0, sales);
        stock = Math.max(0, stock - sales);

        /* Restock logic: if stock drops below safety every 7 days */
        if (stock <= product.safetyStock && dayIndex > 0 && dayIndex % 7 === 0) {
          // For crisis products, DON'T restock (to simulate real shortage)
          if (!["stockout", "stockout_late", "combined_crisis"].includes(scenario.type)) {
            const restockQty = rng(12, 25);
            stock += restockQty;
            note = note || `Nhập thêm ${restockQty} cái từ ${product.supplierName}.`;
          }
        }

        dailyRecords.push({
          date,
          currentStock: stock,
          dailySales: sales,
          safetyStock: product.safetyStock,
          leadTime,
          preOrder,
          promoStatus: promo,
          seasonalityFactor: season,
          historicalDelay: delay,
          managerNote: note,
        });
      });

      return { ...product, dailyRecords };
    });
  }

  /* ── CSV Template ───────────────────────────────────── */
  function csvTemplate() {
    const headers = [
      "id", "name", "category", "brand", "config", "releaseYear",
      "costPrice", "retailPrice", "date",
      "currentStock", "dailySales", "safetyStock", "leadTime",
      "preOrder", "promoStatus", "seasonalityFactor",
      "supplierName", "supplierRating", "historicalDelay", "managerNote"
    ];
    const sampleRow = [
      "P01", "iPhone 15 Pro Max", "Phone", "Apple", "256GB Titanium Blue", "2024",
      "28000000", "34990000", "2026-05-01",
      "15", "3", "5", "3",
      "0", "none", "1.0",
      "Apple Vietnam Distribution", "4.8", "0", ""
    ];
    return headers.join(",") + "\n" + sampleRow.join(",") + "\n";
  }

  /* ── CSV Parser ─────────────────────────────────────── */
  function parseCsvSnapshot(csvText) {
    const lines = csvText.trim().split("\n");
    if (lines.length < 2) throw new Error("Tệp CSV phải có ít nhất 2 dòng (header + dữ liệu).");
    const headers = lines[0].split(",").map((h) => h.trim());
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(",").map((v) => v.trim());
      if (values.length < headers.length) continue;
      const row = {};
      headers.forEach((h, idx) => { row[h] = values[idx]; });
      rows.push({
        id: row.id || `IMPORT-${i}`,
        name: row.name || "Unknown",
        category: row.category || "Phone",
        brand: row.brand || "Other",
        config: row.config || "",
        releaseYear: parseInt(row.releaseYear) || 2024,
        costPrice: parseInt(row.costPrice) || 0,
        retailPrice: parseInt(row.retailPrice) || 0,
        date: row.date || ALL_DATES[0],
        currentStock: parseInt(row.currentStock) || 0,
        dailySales: parseInt(row.dailySales) || 0,
        safetyStock: parseInt(row.safetyStock) || 5,
        leadTime: parseInt(row.leadTime) || 3,
        preOrder: parseInt(row.preOrder) || 0,
        promoStatus: row.promoStatus || "none",
        seasonalityFactor: parseFloat(row.seasonalityFactor) || 1.0,
        supplierName: row.supplierName || "",
        supplierRating: parseFloat(row.supplierRating) || 3.0,
        historicalDelay: parseInt(row.historicalDelay) || 0,
        managerNote: row.managerNote || "",
      });
    }
    return rows;
  }

  /* ── Utility ────────────────────────────────────────── */
  function getBrands(products) {
    const brands = new Set(products.map((p) => p.brand));
    return ["Tất cả", ...Array.from(brands).sort()];
  }

  function getDateBounds() {
    return { min: ALL_DATES[0], max: ALL_DATES[ALL_DATES.length - 1] };
  }

  function groupRowsToProducts(rows) {
    const productMap = {};
    rows.forEach(r => {
      if (!productMap[r.id]) {
        productMap[r.id] = {
          id: r.id,
          name: r.name,
          category: r.category,
          brand: r.brand,
          config: r.config || "",
          releaseYear: parseInt(r.releaseYear) || 2024,
          costPrice: parseInt(r.costPrice) || 0,
          retailPrice: parseInt(r.retailPrice) || 0,
          safetyStock: parseInt(r.safetyStock) || 5,
          defaultLeadTime: parseInt(r.leadTime) || 3,
          supplierName: r.supplierName || "",
          supplierRating: parseFloat(r.supplierRating) || 4.0,
          dailyRecords: []
        };
      }
      productMap[r.id].dailyRecords.push({
        date: r.date,
        currentStock: parseInt(r.currentStock) || 0,
        dailySales: parseInt(r.dailySales) || 0,
        safetyStock: parseInt(r.safetyStock) || 5,
        leadTime: parseInt(r.leadTime) || 3,
        preOrder: parseInt(r.preOrder) || 0,
        promoStatus: r.promoStatus || "none",
        seasonalityFactor: parseFloat(r.seasonalityFactor) || 1.0,
        historicalDelay: parseInt(r.historicalDelay) || 0,
        managerNote: r.managerNote || ""
      });
    });
    return Object.values(productMap).map(p => {
      p.dailyRecords.sort((a, b) => a.date.localeCompare(b.date));
      return p;
    });
  }

  /* ── Exports ────────────────────────────────────────── */
  window.AppData = {
    ALL_DATES,
    buildSampleData,
    csvTemplate,
    parseCsvSnapshot,
    groupRowsToProducts,
    getBrands,
    getDateBounds,
    PRODUCTS,
  };
})();
