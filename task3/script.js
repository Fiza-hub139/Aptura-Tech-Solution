const ROLES = {
  ADMIN: { permissions: ["READ", "WRITE", "DELETE"] },
  SALES_LEAD: { permissions: ["READ", "WRITE"] },
  ACCOUNT_MANAGER: { permissions: ["READ"] },
};

class Store {
  constructor() {
    this.state = {
      theme: "dark",
      currentUserRole: "ADMIN",
      searchQuery: "",
      customers: [
        {
          id: "1",
          name: "Acme International",
          company: "Acme Corp",
          value: 45000,
          status: "active",
        },
        {
          id: "2",
          name: "Global Tech Systems",
          company: "GlobalTech",
          value: 120000,
          status: "pending",
        },
        {
          id: "3",
          name: "Apex Logistics",
          company: "Apex",
          value: 28000,
          status: "active",
        },
      ],
    };
    this.listeners = [];
  }

  subscribe(fn) {
    this.listeners.push(fn);
  }
  notify() {
    this.listeners.forEach((fn) => fn(this.state));
  }
  toggleTheme() {
    this.state.theme = this.state.theme === "dark" ? "light" : "dark";
    this.notify();
  }
  setRole(role) {
    this.state.currentUserRole = role;
    this.notify();
  }
  setSearchQuery(q) {
    this.state.searchQuery = q.toLowerCase();
    this.notify();
  }
  addCustomer(c) {
    this.state.customers.push(c);
    this.notify();
  }
  deleteCustomer(id) {
    this.state.customers = this.state.customers.filter((c) => c.id !== id);
    this.notify();
  }
}

const appStore = new Store();

function showToast(msg, type = "info") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = `<i class="fa-solid fa-circle-info" style="color: var(--accent-primary);"></i> ${msg}`;
  if (type === "error")
    toast.innerHTML = `<i class="fa-solid fa-triangle-exclamation" style="color: var(--danger);"></i> ${msg}`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function renderTheme() {
  document.documentElement.setAttribute("data-theme", appStore.state.theme);
  const icon = document.getElementById("theme-icon");
  icon.className =
    appStore.state.theme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
}

function applyRBAC() {
  const role = appStore.state.currentUserRole;
  const permissions = ROLES[role].permissions;
  document.getElementById("user-role-label").textContent = role.replace(
    "_",
    " ",
  );

  document.querySelectorAll("[data-permission]").forEach((el) => {
    const req = el.getAttribute("data-permission");
    el.style.display = !permissions.includes(req) ? "none" : "";
  });
}

function renderMetrics() {
  const total = appStore.state.customers.reduce(
    (acc, curr) => acc + curr.value,
    0,
  );
  document.getElementById("metric-mrr").textContent =
    `$${total.toLocaleString()}`;
  document.getElementById("metric-count").textContent =
    appStore.state.customers.length;
}

function renderTable() {
  const tbody = document.getElementById("customer-table-body");
  tbody.innerHTML = "";

  const filtered = appStore.state.customers.filter(
    (c) =>
      c.name.toLowerCase().includes(appStore.state.searchQuery) ||
      c.company.toLowerCase().includes(appStore.state.searchQuery),
  );

  const permissions = ROLES[appStore.state.currentUserRole].permissions;

  filtered.forEach((c) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
        <td><strong style="color: var(--text-main);">${c.name}</strong></td>
        <td>${c.company}</td>
        <td><strong>$${c.value.toLocaleString()}</strong></td>
        <td><span class="status-pill ${c.status}">${c.status}</span></td>
        <td>
          ${
            permissions.includes("DELETE")
              ? `<button class="btn btn-danger" style="padding: 4px 10px; font-size: 0.75rem;" data-id="${c.id}"><i class="fa-solid fa-trash"></i></button>`
              : ""
          }
        </td>
      `;

    const delBtn = tr.querySelector(".btn-danger");
    if (delBtn) {
      delBtn.addEventListener("click", () => {
        appStore.deleteCustomer(c.id);
        showToast(`Account "${c.name}" deleted`);
      });
    }
    tbody.appendChild(tr);
  });
}

/* Sidebar Toggle Logic */
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebar-overlay");

function toggleSidebar() {
  sidebar.classList.toggle("open");
  sidebarOverlay.classList.toggle("open");
}

function closeSidebar() {
  sidebar.classList.remove("open");
  sidebarOverlay.classList.remove("open");
}

/* Modal Handlers */
const modal = document.getElementById("customer-modal");
function openModal() {
  modal.classList.add("open");
}
function closeModal() {
  modal.classList.remove("open");
  document.getElementById("customer-form").reset();
}

document.addEventListener("DOMContentLoaded", () => {
  document
    .getElementById("menu-toggle-btn")
    .addEventListener("click", toggleSidebar);
  sidebarOverlay.addEventListener("click", closeSidebar);

  // Navigation Switches
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      document
        .querySelectorAll(".nav-item")
        .forEach((i) => i.classList.remove("active"));
      document
        .querySelectorAll(".view")
        .forEach((v) => v.classList.remove("active"));
      const nav = e.currentTarget;
      nav.classList.add("active");
      document
        .getElementById(`view-${nav.getAttribute("data-view")}`)
        .classList.add("active");
      closeSidebar();
    });
  });

  // Theme Switch
  document.getElementById("theme-toggle-btn").addEventListener("click", () => {
    appStore.toggleTheme();
    showToast(`Switched to ${appStore.state.theme} mode`);
  });

  // Role Switcher
  document.getElementById("role-switcher").addEventListener("change", (e) => {
    appStore.setRole(e.target.value);
    showToast(`Context switched to ${e.target.value}`);
  });

  // Search Filter
  document.getElementById("global-search").addEventListener("input", (e) => {
    appStore.setSearchQuery(e.target.value);
  });

  // Modal Events
  document
    .getElementById("open-add-modal-btn")
    .addEventListener("click", openModal);
  document
    .getElementById("close-modal-btn")
    .addEventListener("click", closeModal);
  document
    .getElementById("cancel-modal-btn")
    .addEventListener("click", closeModal);

  document.getElementById("customer-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("modal-name").value;
    const company = document.getElementById("modal-company").value;
    const value = parseFloat(document.getElementById("modal-value").value) || 0;
    const status = document.getElementById("modal-status").value;

    appStore.addCustomer({
      id: String(Date.now()),
      name,
      company,
      value,
      status,
    });
    showToast(`Account "${name}" added successfully`);
    closeModal();
  });

  // Subscriptions
  appStore.subscribe(() => {
    renderTheme();
    applyRBAC();
    renderMetrics();
    renderTable();
  });

  renderTheme();
  applyRBAC();
  renderMetrics();
  renderTable();
});
