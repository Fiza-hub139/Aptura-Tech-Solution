(function () {
  "use strict";

  // --- STATE MANAGEMENT ---
  const state = {
    isAuthenticated: false,
    user: null,
    timeRange: "7d",
    auditLogs: [],
    charts: {},
    isStreaming: true,
    streamInterval: null,
  };

  // --- MOCK INITIAL DATA ---
  const mockAuditLogs = [
    {
      id: "LOG-9081",
      timestamp: "2026-08-08 21:45:12",
      actor: "admin@enterprise.io",
      action: "ROLE_PERMISSION_UPDATE",
      ip: "192.168.1.104",
      status: "SUCCESS",
    },
    {
      id: "LOG-9082",
      timestamp: "2026-08-08 21:30:00",
      actor: "service-mesh-worker",
      action: "CLUSTER_AUTO_SCALE",
      ip: "10.0.42.12",
      status: "SUCCESS",
    },
    {
      id: "LOG-9083",
      timestamp: "2026-08-08 21:12:44",
      actor: "sec-ops-bot",
      action: "FIREWALL_RULE_MUTATION",
      ip: "172.16.0.5",
      status: "SUCCESS",
    },
    {
      id: "LOG-9084",
      timestamp: "2026-08-08 20:55:01",
      actor: "unknown_actor",
      action: "UNAUTHORIZED_TOKEN_REFRESH",
      ip: "45.132.1.88",
      status: "BLOCKED",
    },
    {
      id: "LOG-9085",
      timestamp: "2026-08-08 20:10:19",
      actor: "ops-lead@enterprise.io",
      action: "DEPLOYMENT_TRIGGER_V2.4",
      ip: "192.168.1.110",
      status: "SUCCESS",
    },
  ];

  const availableActions = [
    "API_KEY_ROTATED",
    "DATABASE_INDEX_REBUILD",
    "CACHE_FLUSH_TRIGGERED",
    "IAM_USER_PROVISIONED",
    "RATE_LIMIT_EXCEEDED",
    "SSL_CERT_RENEWED",
  ];
  const availableActors = [
    "admin@enterprise.io",
    "sec-ops-bot",
    "cron-worker-node-1",
    "lead-dev@enterprise.io",
  ];

  // --- INITIALIZATION ---
  document.addEventListener("DOMContentLoaded", () => {
    initIcons();
    attachEventListeners();
    checkExistingSession();
  });

  function initIcons() {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  // --- EVENT LISTENERS ---
  function attachEventListeners() {
    document
      .getElementById("auth-form")
      .addEventListener("submit", handleLogin);
    document
      .getElementById("btn-logout")
      .addEventListener("click", handleLogout);

    document.getElementById("btn-refresh").addEventListener("click", () => {
      refreshMetrics();
      showToast("Dashboard metrics refreshed manually.", "info");
    });

    document
      .getElementById("btn-toggle-stream")
      .addEventListener("click", toggleDataStream);

    document
      .getElementById("time-range-select")
      .addEventListener("change", (e) => {
        state.timeRange = e.target.value;
        refreshMetrics();
        showToast(`Telemetry scope adjusted to ${e.target.value}.`, "info");
      });

    document
      .getElementById("btn-export-csv")
      .addEventListener("click", exportAuditLogsCSV);

    document.getElementById("table-search").addEventListener("input", (e) => {
      filterAuditLogs(e.target.value);
    });

    // Add Record Modal Controls
    document
      .getElementById("btn-open-add-modal")
      .addEventListener("click", openAddLogModal);
    document
      .getElementById("btn-close-log-modal")
      .addEventListener("click", closeAddLogModal);
    document
      .getElementById("btn-cancel-log-modal")
      .addEventListener("click", closeAddLogModal);
    document
      .getElementById("add-log-form")
      .addEventListener("submit", handleAddLogSubmit);
  }

  // --- AUTHENTICATION MODULE ---
  function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById("auth-email").value;
    const password = document.getElementById("auth-password").value;
    const errorBanner = document.getElementById("auth-error-banner");

    if (email === "admin@enterprise.io" && password === "Enterprise123!") {
      const mockSession = {
        email: email,
        name: "Enterprise System Admin",
        role: "Global Security Operator",
        token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mockTokenEnterprise2026",
      };

      localStorage.setItem("enterprise_session", JSON.stringify(mockSession));
      errorBanner.classList.add("hidden");
      authenticateUser(mockSession);
      showToast("Session authenticated successfully.", "success");
    } else {
      errorBanner.textContent = "Invalid security credentials. Access denied.";
      errorBanner.classList.remove("hidden");
      showToast("Authentication failed.", "error");
    }
  }

  function checkExistingSession() {
    const sessionData = localStorage.getItem("enterprise_session");
    if (sessionData) {
      try {
        const session = JSON.parse(sessionData);
        authenticateUser(session);
      } catch (err) {
        localStorage.removeItem("enterprise_session");
      }
    }
  }

  function authenticateUser(userSession) {
    state.isAuthenticated = true;
    state.user = userSession;

    document.getElementById("auth-modal").classList.add("hidden");
    document.getElementById("app-shell").classList.remove("hidden");

    document.getElementById("user-display-name").textContent = userSession.name;
    document.getElementById("user-display-role").textContent = userSession.role;

    state.auditLogs = [...mockAuditLogs];
    renderAuditLogs(state.auditLogs);
    initCharts();
    startDataStream();
  }

  function handleLogout() {
    localStorage.removeItem("enterprise_session");
    state.isAuthenticated = false;
    state.user = null;

    stopDataStream();

    if (state.charts.revenueTrend) state.charts.revenueTrend.destroy();
    if (state.charts.regionDistribution)
      state.charts.regionDistribution.destroy();

    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("auth-modal").classList.remove("hidden");
    showToast("Session terminated.", "info");
  }

  // --- CHARTS ENGINE ---
  function initCharts() {
    initRevenueTrendChart();
    initRegionDistributionChart();
  }

  function initRevenueTrendChart() {
    const ctx = document.getElementById("revenueTrendChart").getContext("2d");
    if (state.charts.revenueTrend) state.charts.revenueTrend.destroy();

    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, "rgba(59, 130, 246, 0.4)");
    gradient.addColorStop(1, "rgba(59, 130, 246, 0.0)");

    state.charts.revenueTrend = new Chart(ctx, {
      type: "line",
      data: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        datasets: [
          {
            label: "Ingestion Volume (GB)",
            data: [65, 78, 90, 81, 112, 105, 128],
            borderColor: "#3b82f6",
            borderWidth: 2,
            backgroundColor: gradient,
            fill: true,
            tension: 0.35,
            pointRadius: 4,
            pointBackgroundColor: "#3b82f6",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: {
            grid: { color: "rgba(255, 255, 255, 0.05)" },
            ticks: { color: "#94a3b8" },
          },
          y: {
            grid: { color: "rgba(255, 255, 255, 0.05)" },
            ticks: { color: "#94a3b8" },
          },
        },
      },
    });
  }

  function initRegionDistributionChart() {
    const ctx = document
      .getElementById("regionDistributionChart")
      .getContext("2d");
    if (state.charts.regionDistribution)
      state.charts.regionDistribution.destroy();

    state.charts.regionDistribution = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: ["US-East", "EU-Central", "AP-South", "US-West"],
        datasets: [
          {
            data: [45, 28, 18, 9],
            backgroundColor: ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6"],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: { color: "#94a3b8", font: { size: 11 } },
          },
        },
        cutout: "70%",
      },
    });
  }

  function refreshMetrics() {
    const newRevenue = (120000 + Math.random() * 15000).toLocaleString(
      "en-US",
      { style: "currency", currency: "USD" },
    );
    const newSessions = Math.floor(
      13000 + Math.random() * 2000,
    ).toLocaleString();
    const newLatency = Math.floor(35 + Math.random() * 15) + " ms";

    document.getElementById("kpi-revenue").textContent = newRevenue;
    document.getElementById("kpi-sessions").textContent = newSessions;
    document.getElementById("kpi-latency").textContent = newLatency;

    if (state.charts.revenueTrend) {
      const updatedData = Array.from({ length: 7 }, () =>
        Math.floor(60 + Math.random() * 70),
      );
      state.charts.revenueTrend.data.datasets[0].data = updatedData;
      state.charts.revenueTrend.update();
    }
  }

  // --- REAL-TIME TELEMETRY SIMULATOR ---
  function startDataStream() {
    state.isStreaming = true;
    updateStreamUI();
    state.streamInterval = setInterval(() => {
      refreshMetrics();
      injectMockLog();
    }, 5000);
  }

  function stopDataStream() {
    state.isStreaming = false;
    updateStreamUI();
    if (state.streamInterval) clearInterval(state.streamInterval);
  }

  function toggleDataStream() {
    if (state.isStreaming) {
      stopDataStream();
      showToast("Live telemetry stream paused.", "info");
    } else {
      startDataStream();
      showToast("Live telemetry stream resumed.", "info");
    }
  }

  function updateStreamUI() {
    const indicator = document.getElementById("stream-indicator");
    const text = document.getElementById("stream-status-text");

    if (state.isStreaming) {
      indicator.className = "w-2 h-2 rounded-full bg-emerald-400 animate-pulse";
      text.textContent = "Live Sync: ON";
    } else {
      indicator.className = "w-2 h-2 rounded-full bg-amber-400";
      text.textContent = "Live Sync: PAUSED";
    }
  }

  function injectMockLog() {
    const now = new Date();
    const timeStr = now.toISOString().replace("T", " ").substring(0, 19);
    const randomId = "LOG-" + Math.floor(9000 + Math.random() * 1000);
    const randomAction =
      availableActions[Math.floor(Math.random() * availableActions.length)];
    const randomActor =
      availableActors[Math.floor(Math.random() * availableActors.length)];
    const isSuccess = Math.random() > 0.15;

    const newLog = {
      id: randomId,
      timestamp: timeStr,
      actor: randomActor,
      action: randomAction,
      ip: `192.168.1.${Math.floor(Math.random() * 254)}`,
      status: isSuccess ? "SUCCESS" : "BLOCKED",
    };

    state.auditLogs.unshift(newLog);
    if (state.auditLogs.length > 20) state.auditLogs.pop();

    const currentSearch = document.getElementById("table-search").value;
    filterAuditLogs(currentSearch);
  }

  // --- ADD & REMOVE RECORD FUNCTIONS ---
  function openAddLogModal() {
    document.getElementById("add-log-modal").classList.remove("hidden");
  }

  function closeAddLogModal() {
    document.getElementById("add-log-modal").classList.add("hidden");
    document.getElementById("add-log-form").reset();
  }

  function handleAddLogSubmit(e) {
    e.preventDefault();
    const actor = document.getElementById("log-actor").value;
    const action = document.getElementById("log-action").value;
    const ip = document.getElementById("log-ip").value;
    const status = document.getElementById("log-status").value;

    const now = new Date();
    const timeStr = now.toISOString().replace("T", " ").substring(0, 19);
    const newId = "LOG-" + Math.floor(9000 + Math.random() * 1000);

    const newLog = {
      id: newId,
      timestamp: timeStr,
      actor: actor,
      action: action,
      ip: ip,
      status: status,
    };

    state.auditLogs.unshift(newLog);
    filterAuditLogs(document.getElementById("table-search").value);
    closeAddLogModal();
    showToast(`Record ${newId} created successfully.`, "success");
  }

  window.deleteLogRecord = function (id) {
    state.auditLogs = state.auditLogs.filter((log) => log.id !== id);
    filterAuditLogs(document.getElementById("table-search").value);
    showToast(`Record ${id} removed.`, "error");
  };

  // --- AUDIT LOG TABLE & SEARCH ENGINE ---
  function renderAuditLogs(logs) {
    const tbody = document.getElementById("audit-table-body");
    tbody.innerHTML = "";

    if (logs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center py-6 text-slate-500 font-sans">No matching security events found.</td></tr>`;
      return;
    }

    logs.forEach((log) => {
      const tr = document.createElement("tr");
      tr.className = "hover:bg-slate-800/40 transition";

      const statusBadge =
        log.status === "SUCCESS"
          ? `<span class="px-2 py-0.5 rounded text-[10px] font-sans font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">SUCCESS</span>`
          : `<span class="px-2 py-0.5 rounded text-[10px] font-sans font-medium bg-red-500/10 text-red-400 border border-red-500/20">BLOCKED</span>`;

      tr.innerHTML = `
            <td class="py-3 px-4 font-semibold text-slate-300">${log.id}</td>
            <td class="py-3 px-4 text-slate-400">${log.timestamp}</td>
            <td class="py-3 px-4 text-slate-200 font-sans">${log.actor}</td>
            <td class="py-3 px-4 text-brand-400">${log.action}</td>
            <td class="py-3 px-4 text-slate-400">${log.ip}</td>
            <td class="py-3 px-4">${statusBadge}</td>
            <td class="py-3 px-4 text-right">
              <button onclick="deleteLogRecord('${log.id}')" title="Delete Record" class="p-1 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded transition">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            </td>
          `;
      tbody.appendChild(tr);
    });

    initIcons();
  }

  function filterAuditLogs(query) {
    const q = query.toLowerCase();
    const filtered = state.auditLogs.filter(
      (log) =>
        log.id.toLowerCase().includes(q) ||
        log.actor.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.ip.includes(q) ||
        log.status.toLowerCase().includes(q),
    );
    renderAuditLogs(filtered);
  }

  function exportAuditLogsCSV() {
    const headers = [
      "Event ID",
      "Timestamp",
      "Actor",
      "Action",
      "IP Address",
      "Status",
    ];
    const rows = state.auditLogs.map((l) => [
      l.id,
      l.timestamp,
      l.actor,
      l.action,
      l.ip,
      l.status,
    ]);

    let csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `enterprise_audit_logs_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast("Audit log export successfully generated.", "success");
  }

  // --- TOAST ENGINE ---
  function showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");

    const typeStyles = {
      success: "bg-slate-900 border-emerald-500/50 text-emerald-400",
      error: "bg-slate-900 border-red-500/50 text-red-400",
      info: "bg-slate-900 border-brand-500/50 text-brand-400",
    };

    toast.className = `p-4 rounded-xl border shadow-xl text-xs font-sans flex items-center justify-between gap-3 animate-slide-in ${typeStyles[type] || typeStyles.info}`;
    toast.innerHTML = `
          <span>${message}</span>
          <button onclick="this.parentElement.remove()" class="text-slate-500 hover:text-slate-300">&times;</button>
        `;

    container.appendChild(toast);

    setTimeout(() => {
      if (toast.parentElement) {
        toast.remove();
      }
    }, 4000);
  }
})();
