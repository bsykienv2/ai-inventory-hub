(function () {
  /* ── State ──────────────────────────────────────────── */
  const STORAGE_KEY = "inventory-risk-dashboard-state";
  let state = {
    role: "admin",
    page: "dashboard",
    dateFrom: "",
    dateTo: "",
    brand: "Tất cả",
    risk: "all",
    search: "",
    weights: window.AppAnalysis.getDefaultWeights(),
    selectedProduct: null,
    products: [],
    analysis: [],
    transactions: [],
    alertEmail: "",
    autoEmail: true,
    deliveryEmail: true
  };

  function save() {
    const s = {
      role: state.role,
      weights: state.weights,
      alertEmail: state.alertEmail,
      autoEmail: state.autoEmail,
      deliveryEmail: state.deliveryEmail,
      transactions: state.transactions
    };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch(e) {}
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (s) {
        state.role = s.role || "admin";
        state.weights = s.weights || window.AppAnalysis.getDefaultWeights();
        state.alertEmail = s.alertEmail || "";
        state.autoEmail = s.autoEmail !== undefined ? s.autoEmail : true;
        state.deliveryEmail = s.deliveryEmail !== undefined ? s.deliveryEmail : true;
        state.transactions = s.transactions || [];
      }
    } catch(e) {}
  }

  /* ── Init ───────────────────────────────────────────── */
  function init() {
    load();
    state.products = window.AppData.buildSampleData();
    const bounds = window.AppData.getDateBounds();
    state.dateFrom = bounds.min;
    state.dateTo = bounds.max;

    setupBrandFilter();
    setupDateInputs();
    setupNavigation();
    setupRoleSwitch();
    setupWeightsForm();
    setupSettings();
    setupTransactions();
    setupCloudConnection();
    setupChatForm();
    setupModals();
    applyRole();
    runAnalysis();
    renderCurrentPage();
  }

  /* ── Analysis ───────────────────────────────────────── */
  function runAnalysis() {
    state.analysis = window.AppAnalysis.analyzeProducts(state.products, state.dateFrom, state.dateTo, state.weights);
    updateAlertBadge();
  }

  function getFiltered() {
    let list = state.analysis;
    if (state.brand !== "Tất cả") list = list.filter(a => a.product.brand === state.brand);
    if (state.risk !== "all") list = list.filter(a => a.tier === state.risk);
    if (state.search) {
      const q = state.search.toLowerCase();
      list = list.filter(a => a.product.name.toLowerCase().includes(q) || a.product.id.toLowerCase().includes(q));
    }
    return list;
  }

  /* ── Navigation ─────────────────────────────────────── */
  function setupNavigation() {
    document.querySelectorAll(".nav-item").forEach(btn => {
      btn.addEventListener("click", () => {
        const page = btn.dataset.page;
        if (page === "settings" && state.role !== "admin") return;
        navigateTo(page);
      });
    });
  }

  function navigateTo(page) {
    state.page = page;
    document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.page === page));
    document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === "page-" + page));
    const titles = { dashboard:"Tổng quan", products:"Danh mục sản phẩm", alerts:"Cảnh báo & Xử lý", reports:"Báo cáo", copilot:"Trợ lý AI", settings:"Cài đặt" };
    document.getElementById("pageTitle").textContent = titles[page] || page;
    renderCurrentPage();
  }

  function renderCurrentPage() {
    const filtered = getFiltered();
    switch(state.page) {
      case "dashboard": renderDashboard(filtered); break;
      case "products": renderProducts(filtered); break;
      case "transactions": renderTransactions(); break;
      case "alerts": renderAlerts(filtered); break;
      case "reports": break;
      case "copilot": break;
      case "settings": break;
    }
  }

  /* ── Role Switch ────────────────────────────────────── */
  function setupRoleSwitch() {
    const sel = document.getElementById("roleSelect");
    sel.value = state.role;
    sel.addEventListener("change", () => { state.role = sel.value; applyRole(); save(); });
  }

  function applyRole() {
    const isAdmin = state.role === "admin";
    document.querySelectorAll("[data-admin-only]").forEach(el => el.style.display = isAdmin ? "" : "none");
    document.getElementById("userAvatar").textContent = isAdmin ? "QT" : "NV";
    document.getElementById("userName").textContent = isAdmin ? "Quản trị viên" : "Nhân viên";
    document.getElementById("userRoleLabel").textContent = isAdmin ? "Admin" : "Staff";
    if (state.page === "settings" && !isAdmin) navigateTo("dashboard");
  }

  /* ── Date & Filters ─────────────────────────────────── */
  function setupDateInputs() {
    const df = document.getElementById("dateFrom");
    const dt = document.getElementById("dateTo");
    df.value = state.dateFrom;
    dt.value = state.dateTo;
    document.getElementById("applyDateBtn").addEventListener("click", () => {
      state.dateFrom = df.value || state.dateFrom;
      state.dateTo = dt.value || state.dateTo;
      runAnalysis(); renderCurrentPage();
    });
    document.getElementById("riskFilter").addEventListener("change", (e) => { state.risk = e.target.value; renderCurrentPage(); });
    document.getElementById("searchInput").addEventListener("input", (e) => { state.search = e.target.value; renderCurrentPage(); });
  }

  function setupBrandFilter() {
    const sel = document.getElementById("brandFilter");
    const brands = window.AppData.getBrands(state.products);
    sel.innerHTML = brands.map(b => `<option value="${b}">${b}</option>`).join("");
    sel.addEventListener("change", (e) => { state.brand = e.target.value; renderCurrentPage(); });
  }

  /* ── Alert Badge ────────────────────────────────────── */
  function updateAlertBadge() {
    const high = state.analysis.filter(a => a.tier === "high").length;
    const badge = document.getElementById("alertBadge");
    if (high > 0) { badge.textContent = high; badge.style.display = ""; }
    else badge.style.display = "none";
  }

  /* ── Dashboard ──────────────────────────────────────── */
  function renderDashboard(filtered) {
    renderMetrics(filtered);
    renderRiskChart(filtered);
    renderTrendChart();
    renderOperationChart(filtered);
    renderScatterChart(filtered);
  }

  function renderMetrics(filtered) {
    const ov = window.AppAnalysis.buildOverview(filtered);
    const row = document.getElementById("metricsRow");
    row.innerHTML = `
      <div class="metric-card">
        <div class="metric-label">Rủi ro trung bình</div>
        <div class="metric-value" style="color:${ov.averageRisk>=60?'var(--danger)':ov.averageRisk>=30?'var(--warning)':'var(--success)'}">${ov.averageRisk}</div>
        <div class="metric-note">${ov.highRiskCount} sản phẩm rủi ro cao</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Tổng doanh số</div>
        <div class="metric-value">${ov.totalSales.toLocaleString()}</div>
        <div class="metric-note">Trong khoảng ngày đã chọn</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Sản phẩm rủi ro cao</div>
        <div class="metric-value" style="color:var(--danger)">${ov.highRiskCount}</div>
        <div class="metric-note">Cần xử lý ngay</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Trễ NCC trung bình</div>
        <div class="metric-value">${ov.averageDelay}</div>
        <div class="metric-note">ngày</div>
      </div>`;
  }

  /* ── SVG Charts ─────────────────────────────────────── */
  function renderRiskChart(filtered) {
    const dist = window.AppAnalysis.buildRiskDistribution(filtered);
    const maxVal = Math.max(1, ...dist.map(d => d.value));
    const w = 400, h = 200, barW = 80, gap = 40;
    const startX = (w - (dist.length * barW + (dist.length-1) * gap)) / 2;
    let svg = `<svg viewBox="0 0 ${w} ${h+40}">`;
    dist.forEach((d, i) => {
      const barH = maxVal ? (d.value / maxVal) * h * 0.8 : 0;
      const x = startX + i * (barW + gap);
      const y = h - barH;
      svg += `<rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="6" fill="${d.color}" opacity="0.85"/>`;
      svg += `<text x="${x+barW/2}" y="${y-8}" text-anchor="middle" font-size="16" font-weight="700" fill="${d.color}">${d.value}</text>`;
      svg += `<text x="${x+barW/2}" y="${h+20}" text-anchor="middle" font-size="12" fill="#64748B">${d.label}</text>`;
    });
    svg += `</svg>`;
    document.getElementById("riskChart").innerHTML = svg;
  }

  function renderTrendChart() {
    const trend = window.AppAnalysis.buildDailyTrend(state.products, state.dateFrom, state.dateTo, state.weights);
    if (!trend.length) { document.getElementById("trendChart").innerHTML = '<p class="empty-state">Không có dữ liệu</p>'; return; }
    const w = 500, h = 200, padL = 40, padR = 10, padT = 10, padB = 30;
    const cw = w - padL - padR, ch = h - padT - padB;
    const maxS = Math.max(1, ...trend.map(t => t.totalSales));
    const maxK = Math.max(1, ...trend.map(t => t.totalStock));
    const scaleMax = Math.max(maxS, maxK);

    let salesPath = "", stockPath = "";
    trend.forEach((t, i) => {
      const x = padL + (i / (trend.length - 1 || 1)) * cw;
      const ys = padT + ch - (t.totalSales / scaleMax) * ch;
      const yk = padT + ch - (t.totalStock / scaleMax) * ch;
      salesPath += (i === 0 ? "M" : "L") + `${x.toFixed(1)},${ys.toFixed(1)} `;
      stockPath += (i === 0 ? "M" : "L") + `${x.toFixed(1)},${yk.toFixed(1)} `;
    });

    let svg = `<svg viewBox="0 0 ${w} ${h}">`;
    svg += `<line x1="${padL}" y1="${padT+ch}" x2="${padL+cw}" y2="${padT+ch}" stroke="#E2E8F0" stroke-width="1"/>`;
    // Labels
    const step = Math.max(1, Math.floor(trend.length / 6));
    trend.forEach((t, i) => {
      if (i % step === 0) {
        const x = padL + (i / (trend.length - 1 || 1)) * cw;
        svg += `<text x="${x}" y="${h-4}" text-anchor="middle" font-size="9" fill="#94A3B8">${t.label}</text>`;
      }
    });
    svg += `<path d="${stockPath}" fill="none" stroke="#16A34A" stroke-width="2" opacity="0.7"/>`;
    svg += `<path d="${salesPath}" fill="none" stroke="#2563EB" stroke-width="2.5"/>`;
    svg += `</svg>`;
    document.getElementById("trendChart").innerHTML = svg +
      `<div class="legend-row"><span class="legend-chip"><span class="legend-dot" style="background:#2563EB"></span>Doanh số</span><span class="legend-chip"><span class="legend-dot" style="background:#16A34A"></span>Tồn kho</span></div>`;
  }

  function renderOperationChart(filtered) {
    const subjects = window.AppAnalysis.buildSubjectAverages(filtered);
    const labels = { Demand: "Nhu cầu", Stock: "Tồn kho", Supplier: "NCC", Margin: "Biên lợi nhuận" };
    const colors = { Demand: "#2563EB", Stock: "#16A34A", Supplier: "#F59E0B", Margin: "#8B5CF6" };
    let html = '<div class="progress-stack">';
    subjects.forEach(s => {
      html += `<div class="progress-row">
        <div class="progress-label"><span>${labels[s.subject]||s.subject}</span><span>${s.score}%</span></div>
        <div class="progress-bar"><div class="progress-fill" style="width:${s.score}%;background:${colors[s.subject]||'#2563EB'}"></div></div>
      </div>`;
    });
    html += '</div>';
    document.getElementById("operationChart").innerHTML = html;
  }

  function renderScatterChart(filtered) {
    const pts = window.AppAnalysis.buildScatterPoints(filtered);
    if (!pts.length) { document.getElementById("scatterChart").innerHTML = '<p class="empty-state">Không có dữ liệu</p>'; return; }
    const w = 400, h = 220, pad = 40;
    const maxX = Math.max(1, ...pts.map(p => p.x));
    const maxY = Math.max(1, ...pts.map(p => p.y));
    const colors = { high: "#DC2626", medium: "#F59E0B", low: "#16A34A" };
    let svg = `<svg viewBox="0 0 ${w} ${h}">`;
    svg += `<line x1="${pad}" y1="${h-pad}" x2="${w-10}" y2="${h-pad}" stroke="#E2E8F0"/>`;
    svg += `<line x1="${pad}" y1="10" x2="${pad}" y2="${h-pad}" stroke="#E2E8F0"/>`;
    svg += `<text x="${w/2}" y="${h-5}" text-anchor="middle" font-size="10" fill="#94A3B8">Tồn kho</text>`;
    svg += `<text x="12" y="${h/2}" text-anchor="middle" font-size="10" fill="#94A3B8" transform="rotate(-90,12,${h/2})">Doanh số</text>`;
    pts.forEach(p => {
      const cx = pad + (p.x / maxX) * (w - pad - 10);
      const cy = (h - pad) - (p.y / maxY) * (h - pad - 10);
      svg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6" fill="${colors[p.tier]}" opacity="0.75"><title>${p.name}</title></circle>`;
    });
    svg += `</svg>`;
    document.getElementById("scatterChart").innerHTML = svg;
  }

  /* ── Products Table ─────────────────────────────────── */
  function renderProducts(filtered) {
    const tbody = document.getElementById("productTableBody");
    document.getElementById("productCount").textContent = `${filtered.length} sản phẩm`;
    const tierLabel = { high: "Cao", medium: "Vừa", low: "Thấp" };
    tbody.innerHTML = filtered.map(a => `
      <tr data-id="${a.product.id}" class="${state.selectedProduct === a.product.id ? 'active' : ''}">
        <td><strong>${a.product.name}</strong><br><span style="color:var(--muted);font-size:11px">${a.product.config}</span></td>
        <td>${a.product.brand}</td>
        <td>${a.agg.totalSales}</td>
        <td>${a.agg.lastStock}</td>
        <td>${a.agg.safetyStock}</td>
        <td>${a.agg.totalPreOrder}</td>
        <td><strong style="color:${a.tier==='high'?'var(--danger)':a.tier==='medium'?'var(--warning)':'var(--success)'}">${a.riskScore}</strong></td>
        <td><span class="badge badge-${a.tier}">${tierLabel[a.tier]}</span></td>
      </tr>
    `).join("");

    tbody.querySelectorAll("tr").forEach(tr => {
      tr.addEventListener("click", () => {
        state.selectedProduct = tr.dataset.id;
        renderProducts(filtered);
        renderProductDetail();
      });
    });

    if (state.selectedProduct) renderProductDetail();
  }

  function renderProductDetail() {
    const a = state.analysis.find(x => x.product.id === state.selectedProduct);
    if (!a) return;
    document.getElementById("detailProductName").textContent = a.product.name;
    const isAdmin = state.role === "admin";
    const subjects = Object.entries(a.subjectScores);
    const labels = { Demand: "Nhu cầu", Stock: "Tồn kho", Supplier: "NCC", Margin: "Biên LN" };
    const colors = { Demand: "#2563EB", Stock: "#16A34A", Supplier: "#F59E0B", Margin: "#8B5CF6" };

    let html = `
      <div class="detail-grid">
        <div class="detail-block"><span class="kicker">Mã SP</span><strong style="font-size:14px">${a.product.id}</strong></div>
        <div class="detail-block"><span class="kicker">Hãng</span><strong style="font-size:14px">${a.product.brand}</strong></div>
        <div class="detail-block"><span class="kicker">Giá nhập</span><strong style="font-size:14px">${(a.product.costPrice/1e6).toFixed(1)}M</strong></div>
        <div class="detail-block"><span class="kicker">Giá bán</span><strong style="font-size:14px">${(a.product.retailPrice/1e6).toFixed(1)}M</strong></div>
        <div class="detail-block"><span class="kicker">Tồn kho</span><strong style="font-size:14px">${a.agg.lastStock}</strong></div>
        <div class="detail-block"><span class="kicker">ROP</span><strong style="font-size:14px">${a.rop}</strong></div>
      </div>
      <div class="detail-section">
        <h4>Chỉ số vận hành</h4>
        <div class="progress-stack">
          ${subjects.map(([k,v]) => `<div class="progress-row"><div class="progress-label"><span>${labels[k]||k}</span><span>${v}%</span></div><div class="progress-bar"><div class="progress-fill" style="width:${v}%;background:${colors[k]||'#2563EB'}"></div></div></div>`).join("")}
        </div>
      </div>
      <div class="detail-section">
        <h4>Phân tích AI</h4>
        <p>${a.explanation}</p>
      </div>
      <div class="detail-section">
        <h4>Đề xuất hành động</h4>
        ${a.interventions.map(i => `<p>${i}</p>`).join("")}
      </div>
      <div class="detail-section">
        <h4>Email mẫu gửi NCC</h4>
        <pre style="white-space:pre-wrap;font-size:12px;color:var(--muted);background:var(--bg);padding:12px;border-radius:var(--radius-sm);border:1px solid var(--border)">${a.parentNote}</pre>
      </div>`;

    if (a.agg.lastNote) {
      html += `<div class="detail-section"><h4>Ghi chú quản lý</h4><p>${a.agg.lastNote}</p></div>`;
    }
    document.getElementById("detailContent").innerHTML = html;
  }

  /* ── Alerts ─────────────────────────────────────────── */
  function renderAlerts(filtered) {
    const queue = window.AppAnalysis.buildInterventionQueue(filtered);
    const container = document.getElementById("alertQueue");
    if (!queue.length) { container.innerHTML = '<div class="empty-state"><p>Không có sản phẩm nào cần xử lý khẩn cấp.</p></div>'; return; }
    const isAdmin = state.role === "admin";
    container.innerHTML = queue.map(q => `
      <div class="queue-card" data-id="${q.productId}">
        <div class="queue-card-header">
          <h4>${q.priority} ${q.productName}</h4>
          <span class="badge badge-${q.tier}">${q.riskScore}</span>
        </div>
        <p><strong>${q.brand}</strong> — ${q.action}</p>
        <div class="queue-meta">${q.note}</div>
        ${isAdmin ? `<button class="btn btn-secondary btn-sm mark-handled-btn" data-id="${q.productId}">✓ Đánh dấu đã xử lý</button>` : ""}
      </div>
    `).join("");

    container.querySelectorAll(".mark-handled-btn").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        btn.textContent = "✅ Đã xử lý";
        btn.disabled = true;
        btn.style.opacity = "0.5";
      });
    });
  }

  /* ── Reports ────────────────────────────────────────── */
  function setupReports() {
    document.getElementById("generateReportBtn").addEventListener("click", () => {
      const report = window.AppAnalysis.buildReport(getFiltered(), state.dateFrom, state.dateTo, state.role);
      document.getElementById("reportOutput").value = report;
      const fromD = state.dateFrom.split("-").reverse().join("/");
      const toD = state.dateTo.split("-").reverse().join("/");
      document.getElementById("reportDateRange").textContent = `Báo cáo từ ${fromD} đến ${toD}`;
    });
    document.getElementById("copyReportBtn").addEventListener("click", () => {
      const txt = document.getElementById("reportOutput").value;
      if (!txt) return;
      navigator.clipboard.writeText(txt).then(() => {
        const btn = document.getElementById("copyReportBtn");
        btn.textContent = "✅ Đã sao chép!";
        setTimeout(() => btn.textContent = "📋 Sao chép", 2000);
      });
    });
    document.getElementById("downloadReportBtn").addEventListener("click", () => {
      const txt = document.getElementById("reportOutput").value;
      if (!txt) return;
      const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `bao-cao-kho-hang-${state.dateFrom}-den-${state.dateTo}.txt`;
      a.click();
    });
  }

  /* ── Settings ───────────────────────────────────────── */
  function setupWeightsForm() {
    const form = document.getElementById("weightsForm");
    const labels = { stockLevel: "Mức tồn kho", overstock: "Tồn đọng / Lỗi thời", leadTime: "Trễ giao hàng NCC", trend: "Xu hướng bán hàng" };
    let html = "";
    Object.entries(state.weights).forEach(([key, val]) => {
      html += `<div class="weight-row"><header><span>${labels[key]||key}</span><output id="wo-${key}">${(val*100).toFixed(0)}%</output></header><input type="range" min="0" max="100" value="${val*100}" data-key="${key}" /></div>`;
    });
    form.innerHTML = html;
    form.querySelectorAll("input[type=range]").forEach(inp => {
      inp.addEventListener("input", () => {
        const key = inp.dataset.key;
        state.weights[key] = parseInt(inp.value) / 100;
        document.getElementById("wo-"+key).textContent = inp.value + "%";
      });
      inp.addEventListener("change", () => { runAnalysis(); renderCurrentPage(); save(); });
    });
  }

  function setupSettings() {
    setupReports();
    const csvZone = document.getElementById("csvDropZone");
    const csvInput = document.getElementById("csvInput");
    csvZone.addEventListener("click", () => csvInput.click());
    csvZone.addEventListener("dragover", (e) => { e.preventDefault(); csvZone.style.borderColor = "var(--accent)"; });
    csvZone.addEventListener("dragleave", () => { csvZone.style.borderColor = ""; });
    csvZone.addEventListener("drop", (e) => { e.preventDefault(); csvZone.style.borderColor = ""; handleCSV(e.dataTransfer.files[0]); });
    csvInput.addEventListener("change", () => { if (csvInput.files[0]) handleCSV(csvInput.files[0]); });

    document.getElementById("downloadTemplateBtn").addEventListener("click", () => {
      const blob = new Blob([window.AppData.csvTemplate()], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "inventory-template.csv";
      a.click();
    });

    document.getElementById("resetDataBtn").addEventListener("click", () => {
      if (confirm("Bạn có chắc chắn muốn reset về dữ liệu mẫu? Mọi thay đổi sẽ bị mất.")) {
        state.products = window.AppData.buildSampleData();
        state.weights = window.AppAnalysis.getDefaultWeights();
        setupWeightsForm();
        state.transactions = [];
        if (db) {
          syncProductsToFirestore(state.products);
          db.collection("transactions").get().then(snap => {
            const batch = db.batch();
            snap.forEach(doc => batch.delete(doc.ref));
            batch.commit();
          });
        }
        runAnalysis();
        renderCurrentPage();
        save();
      }
    });

    // Alert email config setup
    const alertEmailInput = document.getElementById("alertEmailInput");
    const saveAlertEmailBtn = document.getElementById("saveAlertEmailBtn");
    const autoEmailToggle = document.getElementById("autoEmailToggle");
    const deliveryEmailToggle = document.getElementById("deliveryEmailToggle");

    if (alertEmailInput) {
      alertEmailInput.value = state.alertEmail || "";
    }
    if (autoEmailToggle) {
      autoEmailToggle.checked = state.autoEmail;
    }
    if (deliveryEmailToggle) {
      deliveryEmailToggle.checked = state.deliveryEmail;
    }

    if (saveAlertEmailBtn) {
      saveAlertEmailBtn.addEventListener("click", () => {
        const email = alertEmailInput.value.trim();
        state.alertEmail = email;
        save();
        alert("Đã lưu email nhận cảnh báo thành công!");
      });
    }

    if (autoEmailToggle) {
      autoEmailToggle.addEventListener("change", () => {
        state.autoEmail = autoEmailToggle.checked;
        save();
      });
    }

    if (deliveryEmailToggle) {
      deliveryEmailToggle.addEventListener("change", () => {
        state.deliveryEmail = deliveryEmailToggle.checked;
        save();
      });
    }
  }

  function handleCSV(file) {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const rows = window.AppData.parseCsvSnapshot(e.target.result);
        const products = window.AppData.groupRowsToProducts(rows);
        state.products = products;
        if (db) {
          await syncProductsToFirestore(products);
        }
        alert(`Đã nhập thành công ${rows.length} bản ghi (${products.length} sản phẩm) từ tệp CSV.`);
        runAnalysis(); renderCurrentPage();
      } catch(err) { alert("Lỗi khi xử lý CSV: " + err.message); }
    };
    reader.readAsText(file);
  }

  /* ── Cloud Connection & Sync ────────────────────────── */
  const firebaseConfig = {
    apiKey: "AIzaSyCKDO3u4sntn6qYTki0mA4vOtUaEnIzXQc",
    authDomain: "ces--ai-bootcamp.firebaseapp.com",
    projectId: "ces--ai-bootcamp",
    storageBucket: "ces--ai-bootcamp.firebasestorage.app",
    messagingSenderId: "33693895817",
    appId: "1:33693895817:web:6b9f335b8e6f8c627e0a58",
    measurementId: "G-GX0Q7B394M"
  };

  let db = null;
  let unsubscribeFirestore = null;
  const SHEETS_URL_KEY = "google-sheets-apps-script-url";

  function initFirebase() {
    if (typeof firebase === "undefined") {
      console.warn("Firebase SDK not loaded. Using local fallback.");
      updateFirestoreUI(false, "Offline / Local Fallback");
      return;
    }

    try {
      let app;
      if (!firebase.apps.length) {
        app = firebase.initializeApp(firebaseConfig);
      } else {
        app = firebase.app();
      }
      db = firebase.firestore();

      updateFirestoreUI(true, "Đang đồng bộ...");
      setupFirestoreListener();
      setupFirestoreTransactionsListener();
    } catch (error) {
      console.error("Lỗi kết nối Firebase:", error);
      updateFirestoreUI(false, "Lỗi kết nối");
    }
  }

  function updateFirestoreUI(connected, text) {
    const firestoreDot = document.getElementById("firestoreDot");
    const firestoreText = document.getElementById("firestoreStatusText");
    const seedCloudBtn = document.getElementById("seedCloudDataBtn");

    if (firestoreDot && firestoreText) {
      if (connected) {
        firestoreDot.className = "status-dot connected";
        firestoreText.textContent = text || "Đã kết nối";
      } else {
        firestoreDot.className = "status-dot offline";
        firestoreText.textContent = text || "Chưa kết nối";
      }
    }
  }

  function setupFirestoreListener() {
    if (!db) return;

    if (unsubscribeFirestore) {
      unsubscribeFirestore();
    }

    const seedCloudBtn = document.getElementById("seedCloudDataBtn");

    unsubscribeFirestore = db.collection("products").onSnapshot((snapshot) => {
      if (snapshot.empty) {
        updateFirestoreUI(true, "DB Cloud trống");
        if (seedCloudBtn) seedCloudBtn.style.display = "block";
        
        if (state.products.length === 0) {
          state.products = window.AppData.buildSampleData();
          runAnalysis();
          renderCurrentPage();
        }
      } else {
        if (seedCloudBtn) seedCloudBtn.style.display = "none";
        updateFirestoreUI(true, "Đang đồng bộ");

        const products = [];
        snapshot.forEach((doc) => {
          products.push(doc.data());
        });
        
        products.sort((a, b) => a.id.localeCompare(b.id));

        state.products = products;
        runAnalysis();
        renderCurrentPage();
      }
    }, (error) => {
      console.error("Lỗi Firestore listener:", error);
      updateFirestoreUI(false, "Lỗi đồng bộ");
      if (state.products.length === 0) {
        state.products = window.AppData.buildSampleData();
        runAnalysis();
        renderCurrentPage();
      }
    });
  }

  async function syncProductsToFirestore(products) {
    if (!db) {
      console.warn("Firestore không kết nối. Không thể đồng bộ lên Cloud.");
      return;
    }
    
    updateFirestoreUI(true, "Đang đồng bộ...");
    const batch = db.batch();
    
    products.forEach((p) => {
      const docRef = db.collection("products").doc(p.id);
      const cleanProduct = {
        id: p.id,
        name: p.name,
        category: p.category,
        brand: p.brand,
        config: p.config || "",
        releaseYear: parseInt(p.releaseYear) || 2024,
        costPrice: parseInt(p.costPrice) || 0,
        retailPrice: parseInt(p.retailPrice) || 0,
        safetyStock: parseInt(p.safetyStock) || 5,
        defaultLeadTime: parseInt(p.defaultLeadTime) || 3,
        supplierName: p.supplierName || "",
        supplierRating: parseFloat(p.supplierRating) || 4.0,
        dailyRecords: p.dailyRecords || [],
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      batch.set(docRef, cleanProduct);
    });
    
    try {
      await batch.commit();
      updateFirestoreUI(true, "Đang đồng bộ");
    } catch (error) {
      console.error("Lỗi khi đồng bộ dữ liệu lên Firestore:", error);
      alert("Lỗi đồng bộ dữ liệu lên Cloud: " + error.message);
      updateFirestoreUI(false, "Lỗi đồng bộ");
    }
  }

  function handleSeedCloudData() {
    if (confirm("Khởi tạo dữ liệu 20 sản phẩm mẫu lên Cloud Firestore?")) {
      const sampleData = window.AppData.buildSampleData();
      syncProductsToFirestore(sampleData);
    }
  }

  function setupCloudConnection() {
    const urlInput = document.getElementById("googleSheetsUrlInput");
    const saveBtn = document.getElementById("saveSheetsUrlBtn");
    const exportBtn = document.getElementById("exportToSheetsBtn");
    const importBtn = document.getElementById("importFromSheetsBtn");
    const seedCloudBtn = document.getElementById("seedCloudDataBtn");

    const savedUrl = localStorage.getItem(SHEETS_URL_KEY);
    if (savedUrl && urlInput) {
      urlInput.value = savedUrl;
    }

    if (saveBtn) {
      saveBtn.addEventListener("click", () => {
        const url = urlInput.value.trim();
        if (url) {
          if (!url.startsWith("https://script.google.com/")) {
            alert("Đường dẫn Google Apps Script không hợp lệ. Phải bắt đầu bằng https://script.google.com/");
            return;
          }
          localStorage.setItem(SHEETS_URL_KEY, url);
          alert("Đã lưu đường dẫn Google Sheets Web App thành công!");
        } else {
          localStorage.removeItem(SHEETS_URL_KEY);
          alert("Đã xóa đường dẫn Google Sheets.");
        }
      });
    }

    if (exportBtn) {
      exportBtn.addEventListener("click", async () => {
        const url = localStorage.getItem(SHEETS_URL_KEY) || (urlInput ? urlInput.value.trim() : "");
        if (!url) {
          alert("Vui lòng cấu hình và lưu đường dẫn Apps Script Web App trước.");
          return;
        }

        exportBtn.disabled = true;
        exportBtn.textContent = "⏳ Đang xuất...";

        try {
          const flatRows = [];
          state.products.forEach(p => {
            p.dailyRecords.forEach(r => {
              flatRows.push({
                id: p.id,
                name: p.name,
                category: p.category,
                brand: p.brand,
                config: p.config || "",
                releaseYear: p.releaseYear || 2024,
                costPrice: p.costPrice || 0,
                retailPrice: p.retailPrice || 0,
                supplierName: p.supplierName || "",
                supplierRating: p.supplierRating || 4.0,
                date: r.date,
                currentStock: r.currentStock || 0,
                dailySales: r.dailySales || 0,
                safetyStock: r.safetyStock || 5,
                leadTime: r.leadTime || 3,
                preOrder: r.preOrder || 0,
                promoStatus: r.promoStatus || "none",
                seasonalityFactor: r.seasonalityFactor || 1.0,
                historicalDelay: r.historicalDelay || 0,
                managerNote: r.managerNote || ""
              });
            });
          });

          await fetch(url, {
            method: "POST",
            mode: "no-cors",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({ action: "export", data: flatRows })
          });

          alert("Xuất dữ liệu thành công! Hãy kiểm tra Google Sheet của bạn.");
        } catch (error) {
          console.error("Lỗi khi xuất dữ liệu sang Google Sheets:", error);
          alert("Lỗi xuất dữ liệu: " + error.message);
        } finally {
          exportBtn.disabled = false;
          exportBtn.textContent = "📤 Xuất sang Google Sheets";
        }
      });
    }

    if (importBtn) {
      importBtn.addEventListener("click", async () => {
        const url = localStorage.getItem(SHEETS_URL_KEY) || (urlInput ? urlInput.value.trim() : "");
        if (!url) {
          alert("Vui lòng cấu hình và lưu đường dẫn Apps Script Web App trước.");
          return;
        }

        importBtn.disabled = true;
        importBtn.textContent = "⏳ Đang nhập...";

        try {
          const response = await fetch(url + "?action=import");
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          const result = await response.json();
          if (result.status === "success" && Array.isArray(result.data)) {
            const products = window.AppData.groupRowsToProducts(result.data);
            if (products.length > 0) {
              state.products = products;
              if (db) {
                await syncProductsToFirestore(products);
              }
              runAnalysis();
              renderCurrentPage();
              alert(`Nhập thành công ${result.data.length} bản ghi từ Google Sheets.`);
            } else {
              alert("Không tìm thấy dữ liệu hợp lệ trong Google Sheet.");
            }
          } else {
            throw new Error(result.message || "Dữ liệu không đúng định dạng.");
          }
        } catch (error) {
          console.error("Lỗi khi nhập dữ liệu từ Google Sheets:", error);
          alert("Lỗi nhập dữ liệu: " + error.message + "\nLưu ý: Hãy chắc chắn Web App đã bật CORS và xuất bản chính xác.");
        } finally {
          importBtn.disabled = false;
          importBtn.textContent = "📥 Nhập từ Google Sheets";
        }
      });
    }

    if (seedCloudBtn) {
      seedCloudBtn.addEventListener("click", handleSeedCloudData);
    }

    initFirebase();
  }

  let unsubscribeTransactions = null;

  function setupFirestoreTransactionsListener() {
    if (!db) return;
    if (unsubscribeTransactions) unsubscribeTransactions();
    
    unsubscribeTransactions = db.collection("transactions").orderBy("timestamp", "desc").onSnapshot((snapshot) => {
      if (!snapshot.empty) {
        const txs = [];
        snapshot.forEach((doc) => {
          txs.push(doc.data());
        });
        state.transactions = txs;
        renderTransactions();
      } else {
        state.transactions = [];
        renderTransactions();
      }
    }, (error) => {
      console.error("Lỗi Firestore transactions listener:", error);
    });
  }

  function adjustStock(productId, qtyChange) {
    const product = state.products.find(p => p.id === productId);
    if (!product) return;
    if (!product.dailyRecords || product.dailyRecords.length === 0) {
      const todayStr = new Date().toISOString().split("T")[0];
      product.dailyRecords = [{
        date: todayStr,
        currentStock: 0,
        dailySales: 0,
        safetyStock: product.safetyStock || 5,
        leadTime: product.defaultLeadTime || 3,
        preOrder: 0,
        promoStatus: "none",
        seasonalityFactor: 1.0,
        historicalDelay: 0,
        managerNote: ""
      }];
    }
    const lastRecord = product.dailyRecords[product.dailyRecords.length - 1];
    lastRecord.currentStock = Math.max(0, lastRecord.currentStock + qtyChange);
  }

  async function saveTransaction(tx) {
    state.transactions.unshift(tx);
    save();
    
    if (db) {
      try {
        await db.collection("transactions").doc(tx.id).set(tx);
        await syncProductsToFirestore(state.products);
      } catch (error) {
        console.error("Lỗi khi lưu transaction lên Firestore:", error);
      }
    } else {
      runAnalysis();
      renderCurrentPage();
    }
  }

  async function sendEmailViaAppsScript(to, subject, body) {
    const url = localStorage.getItem(SHEETS_URL_KEY);
    if (!url) {
      console.warn("Chưa cấu hình Google Sheets Apps Script URL.");
      return false;
    }
    if (!to) {
      console.warn("Chưa cấu hình Email nhận cảnh báo.");
      return false;
    }
    try {
      await fetch(url, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          action: "send_email",
          to: to,
          subject: subject,
          body: body
        })
      });
      return true;
    } catch (error) {
      console.error("Lỗi khi gửi email qua Apps Script:", error);
      return false;
    }
  }

  async function handleExportEmails(tx, product, newStock) {
    if (!state.alertEmail) return;

    if (state.deliveryEmail) {
      const subject = `[THÔNG BÁO XUẤT KHO] Phiếu xuất kho ${tx.id} thành công`;
      const body = `Kính gửi Quản lý Kho,

Yêu cầu xuất kho đã được thực hiện thành công trên hệ thống AI Inventory Hub:

- Mã phiếu xuất: ${tx.id}
- Thời gian: ${new Date(tx.timestamp).toLocaleString("vi-VN")}
- Sản phẩm: ${tx.productName} (Mã SP: ${tx.productId})
- Số lượng xuất: ${tx.quantity} cái
- Đối tác / Người nhận: ${tx.partner}
- Ghi chú: ${tx.note}

Trạng thái tồn kho sau khi xuất:
- Tồn kho hiện tại: ${newStock} cái
- Trạng thái tồn: ${newStock < product.safetyStock ? "⚠️ DƯỚI MỨC AN TOÀN" : "✅ An toàn"}

Trân trọng,
AI Inventory Hub Transaction System`;
      
      await sendEmailViaAppsScript(state.alertEmail, subject, body);
    }

    if (state.autoEmail && newStock < product.safetyStock) {
      const salesCount = product.dailyRecords.reduce((s, r) => s + (r.dailySales || 0), 0);
      const avgSales = product.dailyRecords.length > 0 ? salesCount / product.dailyRecords.length : 0;
      const defaultLeadTime = product.defaultLeadTime || 3;
      const rop = Math.round(avgSales * defaultLeadTime + (product.safetyStock || 5));

      const subject = `[CẢNH BÁO TỒN KHO THẤP] Sản phẩm ${product.name} dưới mức an toàn!`;
      const body = `Kính gửi Quản lý Kho,

Hệ thống AI Inventory Hub phát hiện sản phẩm sau đã giảm xuống dưới mức tồn kho an toàn:

- Tên sản phẩm: ${product.name} (${product.config || ""})
- Mã sản phẩm: ${product.id}
- Thương hiệu: ${product.brand}
- Tồn kho hiện tại: ${newStock} cái
- Ngưỡng tồn an toàn: ${product.safetyStock} cái
- Doanh số bán hàng TB: ${avgSales.toFixed(1)} cái/ngày
- ROP (Điểm đặt hàng lại): ${rop} cái

Đề xuất hành động:
⚡ Cần đặt hàng bổ sung khẩn cấp từ nhà cung cấp ${product.supplierName} để tránh đứt gãy chuỗi cung ứng.

Trân trọng,
AI Inventory Hub Auto-Alert System`;

      await sendEmailViaAppsScript(state.alertEmail, subject, body);
    }
  }

  function setupTransactions() {
    const importModal = document.getElementById("importModal");
    const exportModal = document.getElementById("exportModal");
    
    const btnOpenImport = document.getElementById("btnOpenImportModal");
    const btnOpenExport = document.getElementById("btnOpenExportModal");
    
    const closeImport = document.getElementById("closeImportModalBtn");
    const closeExport = document.getElementById("closeExportModalBtn");
    const cancelImport = document.getElementById("cancelImportBtn");
    const cancelExport = document.getElementById("cancelExportBtn");
    
    const importForm = document.getElementById("importForm");
    const exportForm = document.getElementById("exportForm");
    
    const importProductSelect = document.getElementById("importProductSelect");
    const exportProductSelect = document.getElementById("exportProductSelect");

    function populateProductSelects() {
      const options = state.products.map(p => {
        const lastRecord = p.dailyRecords[p.dailyRecords.length - 1];
        const stock = lastRecord ? lastRecord.currentStock : 0;
        return `<option value="${p.id}">${p.name} (${p.id}) - Tồn: ${stock}</option>`;
      }).join("");
      
      if (importProductSelect) importProductSelect.innerHTML = options;
      if (exportProductSelect) exportProductSelect.innerHTML = options;
    }

    if (btnOpenImport) {
      btnOpenImport.addEventListener("click", () => {
        populateProductSelects();
        if (importModal) importModal.classList.add("active");
      });
    }

    if (btnOpenExport) {
      btnOpenExport.addEventListener("click", () => {
        populateProductSelects();
        if (exportModal) exportModal.classList.add("active");
      });
    }

    const closeModals = () => {
      if (importModal) importModal.classList.remove("active");
      if (exportModal) exportModal.classList.remove("active");
    };

    if (closeImport) closeImport.addEventListener("click", closeModals);
    if (closeExport) closeExport.addEventListener("click", closeModals);
    if (cancelImport) cancelImport.addEventListener("click", closeModals);
    if (cancelExport) cancelExport.addEventListener("click", closeModals);

    if (importForm) {
      importForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const productId = importProductSelect.value;
        const qty = parseInt(document.getElementById("importQtyInput").value);
        const supplier = document.getElementById("importSupplierInput").value.trim();
        const note = document.getElementById("importNoteInput").value.trim();

        if (!productId || isNaN(qty) || qty <= 0 || !supplier) {
          alert("Vui lòng nhập đầy đủ thông tin hợp lệ.");
          return;
        }

        const product = state.products.find(p => p.id === productId);
        if (!product) return;

        adjustStock(productId, qty);

        const tx = {
          id: `PN-${Date.now().toString().slice(-6)}`,
          timestamp: new Date().toISOString(),
          productId: productId,
          productName: product.name,
          type: "import",
          quantity: qty,
          partner: supplier,
          note: note || "Nhập bổ sung kho"
        };

        await saveTransaction(tx);
        closeModals();
        importForm.reset();
        alert(`Đã tạo phiếu nhập kho ${tx.id} và cập nhật tồn kho thành công!`);
      });
    }

    if (exportForm) {
      exportForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const productId = exportProductSelect.value;
        const qty = parseInt(document.getElementById("exportQtyInput").value);
        const recipient = document.getElementById("exportRecipientInput").value.trim();
        const note = document.getElementById("exportNoteInput").value.trim();

        if (!productId || isNaN(qty) || qty <= 0 || !recipient) {
          alert("Vui lòng nhập đầy đủ thông tin hợp lệ.");
          return;
        }

        const product = state.products.find(p => p.id === productId);
        if (!product) return;

        const lastRecord = product.dailyRecords[product.dailyRecords.length - 1];
        const currentStock = lastRecord ? lastRecord.currentStock : 0;

        if (qty > currentStock) {
          alert(`Không đủ tồn kho để xuất! Tồn thực tế: ${currentStock}, Yêu cầu xuất: ${qty}`);
          return;
        }

        adjustStock(productId, -qty);

        const tx = {
          id: `PX-${Date.now().toString().slice(-6)}`,
          timestamp: new Date().toISOString(),
          productId: productId,
          productName: product.name,
          type: "export",
          quantity: qty,
          partner: recipient,
          note: note || "Xuất kho"
        };

        const newStock = currentStock - qty;

        await saveTransaction(tx);
        closeModals();
        exportForm.reset();
        alert(`Đã tạo phiếu xuất kho ${tx.id} và cập nhật tồn kho thành công!`);

        handleExportEmails(tx, product, newStock);
      });
    }

    const btnSendAggregateAlert = document.getElementById("btnSendAggregateAlert");
    if (btnSendAggregateAlert) {
      btnSendAggregateAlert.addEventListener("click", async () => {
        if (!state.alertEmail) {
          alert("Vui lòng cấu hình email nhận cảnh báo trong Cài đặt trước.");
          navigateTo("settings");
          return;
        }
        
        btnSendAggregateAlert.disabled = true;
        btnSendAggregateAlert.textContent = "⏳ Đang gửi...";
        
        const lowStockProducts = state.products.map(p => {
          const lastRecord = p.dailyRecords[p.dailyRecords.length - 1];
          const lastStock = lastRecord ? lastRecord.currentStock : 0;
          return {
            id: p.id,
            name: p.name,
            lastStock: lastStock,
            safetyStock: p.safetyStock || 5,
            supplierName: p.supplierName
          };
        }).filter(p => p.lastStock < p.safetyStock);

        let subject = `[BÁO CÁO TỒN KHO TỔNG HỢP] Cập nhật ngày ${new Date().toLocaleDateString("vi-VN")}`;
        let body = `Kính gửi Quản lý Kho,\n\nDưới đây là báo cáo tổng hợp các sản phẩm đang có lượng tồn kho thực tế thấp hơn ngưỡng an toàn tính đến ngày ${new Date().toLocaleDateString("vi-VN")}:\n\n`;
        
        if (lowStockProducts.length > 0) {
          body += lowStockProducts.map(p => `- ${p.name} (Mã: ${p.id}): Tồn ${p.lastStock} / An toàn ${p.safetyStock} (NCC: ${p.supplierName})`).join("\n");
        } else {
          body += "Tất cả sản phẩm hiện đang ở mức tồn kho an toàn.";
        }
        
        body += "\n\nXin vui lòng truy cập AI Inventory Hub để xem chi tiết và tạo phiếu đặt hàng NCC phù hợp.\n\nTrân trọng,\nAI Inventory Hub Analysis Engine";

        const ok = await sendEmailViaAppsScript(state.alertEmail, subject, body);
        btnSendAggregateAlert.disabled = false;
        btnSendAggregateAlert.textContent = "📧 Gửi báo cáo tồn kho tổng hợp";
        
        if (ok) {
          alert("Đã gửi báo cáo tồn kho tổng hợp đến email của bạn thành công!");
        } else {
          alert("Gửi email thất bại. Hãy kiểm tra lại cấu hình Apps Script URL và email nhận cảnh báo trong tab Cài đặt.");
        }
      });
    }
  }

  function renderTransactions() {
    const tbody = document.getElementById("transactionsTableBody");
    if (!tbody) return;

    const totalTx = state.transactions.length;
    const totalImport = state.transactions
      .filter(t => t.type === "import")
      .reduce((sum, t) => sum + t.quantity, 0);
    const totalExport = state.transactions
      .filter(t => t.type === "export")
      .reduce((sum, t) => sum + t.quantity, 0);

    const lowStockCount = state.products.filter(p => {
      const lastRecord = p.dailyRecords[p.dailyRecords.length - 1];
      const stock = lastRecord ? lastRecord.currentStock : 0;
      const safety = p.safetyStock || 5;
      return stock < safety;
    }).length;

    const valTotalTx = document.getElementById("valTotalTx");
    const valTotalImport = document.getElementById("valTotalImport");
    const valTotalExport = document.getElementById("valTotalExport");
    const valLowStockCount = document.getElementById("valLowStockCount");

    if (valTotalTx) valTotalTx.textContent = totalTx.toLocaleString();
    if (valTotalImport) valTotalImport.textContent = totalImport.toLocaleString();
    if (valTotalExport) valTotalExport.textContent = totalExport.toLocaleString();
    if (valLowStockCount) valLowStockCount.textContent = lowStockCount.toLocaleString();

    if (state.transactions.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-state" style="text-align:center; padding: 20px; color: var(--muted);">Chưa có giao dịch xuất nhập kho nào được thực hiện.</td></tr>`;
      return;
    }

    const typeBadge = {
      import: '<span class="badge badge-success" style="background:#DCFCE7; color:#15803D;">Nhập kho</span>',
      export: '<span class="badge badge-danger" style="background:#FEE2E2; color:#B91C1C;">Xuất kho</span>'
    };

    tbody.innerHTML = state.transactions.map(t => {
      const dateStr = new Date(t.timestamp).toLocaleString("vi-VN");
      return `
        <tr>
          <td><strong>${t.id}</strong></td>
          <td style="font-size: 12px; color: var(--muted);">${dateStr}</td>
          <td><strong>${t.productName}</strong><br><span style="font-size:11px; color:var(--muted);">${t.productId}</span></td>
          <td>${typeBadge[t.type] || t.type}</td>
          <td><strong>${t.quantity}</strong></td>
          <td>${t.partner}</td>
          <td style="font-size: 12px; color: var(--muted);">${t.note || ""}</td>
        </tr>
      `;
    }).join("");
  }

  /* ── Chat Form ──────────────────────────────────────── */
  function setupChatForm() {
    /* ── API Key Management ─────────────────────────── */
    const apiKeyInput = document.getElementById("apiKeyInput");
    const saveBtn = document.getElementById("saveApiKeyBtn");
    const clearBtn = document.getElementById("clearApiKeyBtn");
    const toggleVis = document.getElementById("toggleKeyVisibility");
    const statusDot = document.getElementById("statusDot");
    const statusText = document.getElementById("statusText");
    const geminiToggle = document.getElementById("geminiToggle");

    function setStatus(type, text) {
      statusDot.className = "status-dot " + type;
      statusText.textContent = text;
    }

    /* Load saved key on init */
    if (window.GeminiClient.hasApiKey()) {
      const masked = window.GeminiClient.getApiKey().slice(0, 10) + "••••••••••";
      apiKeyInput.value = masked;
      apiKeyInput.dataset.masked = "true";
      setStatus("connected", "Đã kết nối");
      geminiToggle.checked = true;
    } else {
      setStatus("", "Chưa kết nối");
      geminiToggle.checked = false;
    }

    /* Toggle key visibility */
    toggleVis.addEventListener("click", () => {
      if (apiKeyInput.type === "password") {
        apiKeyInput.type = "text";
        toggleVis.textContent = "🙈";
        /* If masked, show real key */
        if (apiKeyInput.dataset.masked === "true" && window.GeminiClient.hasApiKey()) {
          apiKeyInput.value = window.GeminiClient.getApiKey();
          apiKeyInput.dataset.masked = "false";
        }
      } else {
        apiKeyInput.type = "password";
        toggleVis.textContent = "👁️";
      }
    });

    /* Clear input when user focuses on masked field */
    apiKeyInput.addEventListener("focus", () => {
      if (apiKeyInput.dataset.masked === "true") {
        apiKeyInput.value = "";
        apiKeyInput.dataset.masked = "false";
      }
    });

    /* Save API Key */
    saveBtn.addEventListener("click", async () => {
      const key = apiKeyInput.value.trim();
      if (!key || key.includes("••")) {
        if (window.GeminiClient.hasApiKey()) {
          setStatus("connected", "Đã kết nối (key cũ)");
          document.getElementById("apiKeyModal").classList.remove("active");
          return;
        }
        alert("Vui lòng nhập API Key hợp lệ.");
        return;
      }
      if (!key.startsWith("AIza") || key.length < 20) {
        setStatus("error", "Key không hợp lệ");
        alert("API Key phải bắt đầu bằng 'AIza' và có ít nhất 20 ký tự.\nVui lòng kiểm tra lại.");
        return;
      }

      /* Save key */
      window.GeminiClient.saveApiKey(key);
      setStatus("testing", "Đang kiểm tra...");
      saveBtn.disabled = true;
      saveBtn.textContent = "⏳ Đang kiểm tra...";

      /* Test connection */
      const ok = await window.GeminiClient.testConnection();
      saveBtn.disabled = false;

      if (ok) {
        setStatus("connected", "Đã kết nối ✓");
        saveBtn.textContent = "✅ Đã lưu!";
        geminiToggle.checked = true;
        const masked = key.slice(0, 10) + "••••••••••";
        apiKeyInput.value = masked;
        apiKeyInput.type = "password";
        apiKeyInput.dataset.masked = "true";
        toggleVis.textContent = "👁️";
        setTimeout(() => {
          document.getElementById("apiKeyModal").classList.remove("active");
        }, 800);
        addChatMessage("🟢 Gemini API đã kết nối thành công! Bạn có thể bắt đầu hỏi trợ lý AI.", "assistant");
      } else {
        setStatus("error", "Kết nối thất bại");
        saveBtn.textContent = "❌ Thử lại";
        geminiToggle.checked = false;
        window.GeminiClient.clearApiKey();
        addChatMessage("🔴 API Key không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra lại.", "assistant");
      }
      setTimeout(() => { saveBtn.textContent = "💾 Lưu & Kết nối"; }, 3000);
    });

    /* Clear API Key */
    clearBtn.addEventListener("click", () => {
      if (confirm("Bạn có chắc muốn xóa API Key?")) {
        window.GeminiClient.clearApiKey();
        apiKeyInput.value = "";
        apiKeyInput.dataset.masked = "false";
        geminiToggle.checked = false;
        setStatus("", "Chưa kết nối");
      }
    });

    /* Guard: prevent enabling toggle without key */
    geminiToggle.addEventListener("change", () => {
      if (geminiToggle.checked && !window.GeminiClient.hasApiKey()) {
        geminiToggle.checked = false;
        alert("Bạn cần nhập API Key trước khi bật Gemini API.\nVui lòng cấu hình API Key.");
        document.getElementById("apiKeyModal").classList.add("active");
        apiKeyInput.focus();
      }
    });

    /* ── Chat Submission ───────────────────────────── */
    document.getElementById("chatForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("chatInput");
      const q = input.value.trim();
      if (!q) return;

      /* Check API Key if Gemini is enabled */
      if (geminiToggle.checked && !window.GeminiClient.hasApiKey()) {
        addChatMessage("⚠️ Bạn cần nhập API Key trước khi sử dụng Gemini. Vui lòng cấu hình API Key.", "assistant");
        geminiToggle.checked = false;
        document.getElementById("apiKeyModal").classList.add("active");
        return;
      }

      input.value = "";
      addChatMessage(q, "user");
      const contextSummary = buildContextSummary();
      window.AppChat.processMessage(q, contextSummary, state.analysis, geminiToggle.checked)
        .then(resp => addChatMessage(resp, "assistant"))
        .catch(err => addChatMessage("Lỗi: " + err.message, "assistant"));
    });
    document.querySelectorAll(".chip-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.getElementById("chatInput").value = btn.dataset.prompt;
        document.getElementById("chatForm").dispatchEvent(new Event("submit"));
      });
    });
  }

  /* ── Modal Dialogs Management ───────────────────────── */
  function setupModals() {
    const configModal = document.getElementById("apiKeyModal");
    const guideModal = document.getElementById("apiGuideModal");
    const openConfigBtn = document.getElementById("btnOpenConfigModal");
    const openGuideBtn = document.getElementById("btnOpenGuideModal");
    const closeConfigBtn = document.getElementById("closeConfigModalBtn");
    const closeGuideBtn = document.getElementById("closeGuideModalBtn");

    if (openConfigBtn && configModal) {
      openConfigBtn.addEventListener("click", () => {
        configModal.classList.add("active");
      });
    }

    if (openGuideBtn && guideModal) {
      openGuideBtn.addEventListener("click", () => {
        guideModal.classList.add("active");
      });
    }

    const closeAllModals = () => {
      if (configModal) configModal.classList.remove("active");
      if (guideModal) guideModal.classList.remove("active");
    };

    if (closeConfigBtn) closeConfigBtn.addEventListener("click", closeAllModals);
    if (closeGuideBtn) closeGuideBtn.addEventListener("click", closeAllModals);

    window.addEventListener("click", (e) => {
      if (e.target === configModal || e.target === guideModal) {
        closeAllModals();
      }
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAllModals();
      }
    });
  }



  function addChatMessage(text, role) {
    const container = document.getElementById("chatMessages");
    const div = document.createElement("div");
    div.className = "message " + role;
    div.textContent = text;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
  }

  function buildContextSummary() {
    const ov = window.AppAnalysis.buildOverview(state.analysis);
    return `Tổng quan kho: Rủi ro TB ${ov.averageRisk}, doanh số ${ov.totalSales}, rủi ro cao ${ov.highRiskCount} SP. Khoảng ngày: ${state.dateFrom} đến ${state.dateTo}. Thương hiệu: Apple, Samsung, Dell, Asus. Danh mục: Điện thoại & Laptop.`;
  }

  /* ── Start ──────────────────────────────────────────── */
  document.addEventListener("DOMContentLoaded", init);
})();
