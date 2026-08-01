/* ================= STATE MANAGEMENT ================= */
const AppState = {
  theme: 'light',
  isAuthenticated: false,
  activeTab: 'overview-section',
  users: [
    { id: 1, name: 'Alice Johnson', role: 'Admin', status: 'Active' },
    { id: 2, name: 'Bob Smith', role: 'Editor', status: 'Inactive' },
    { id: 3, name: 'Charlie Brown', role: 'Viewer', status: 'Active' }
  ]
};

/* ================= DOM ELEMENTS ================= */
const authScreen = document.getElementById('auth-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const loginForm = document.getElementById('login-form');
const logoutBtn = document.getElementById('logout-btn');
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const navItems = document.querySelectorAll('.nav-item');
const tabContents = document.querySelectorAll('.tab-content');
const sectionTitle = document.getElementById('section-title');
const userTableBody = document.getElementById('user-table-body');
const addUserBtn = document.getElementById('add-user-btn');
const notifToggleBtn = document.getElementById('notif-toggle-btn');
const notifPanel = document.getElementById('notif-panel');

/* ================= INITIALIZATION ================= */
document.addEventListener('DOMContentLoaded', () => {
  setupCharts();
  renderUserTable();
  setupEventListeners();
});

/* ================= AUTHENTICATION CONTROLLER ================= */
loginForm.addEventListener('submit', (e) => {
  e.preventDefault();
  // Simple fake authentication logic
  AppState.isAuthenticated = true;
  authScreen.classList.add('hidden');
  dashboardScreen.classList.remove('hidden');
});

logoutBtn.addEventListener('click', () => {
  AppState.isAuthenticated = false;
  dashboardScreen.classList.add('hidden');
  authScreen.classList.remove('hidden');
});

/* ================= THEME SWITCHER ================= */
themeToggleBtn.addEventListener('click', () => {
  AppState.theme = AppState.theme === 'light' ? 'dark' : 'light';
  document.body.className = `${AppState.theme}-theme`;
  themeToggleBtn.textContent = AppState.theme === 'light' ? '🌙 Dark Mode' : '☀️ Light Mode';
});

/* ================= NAVIGATION CONTROLLER ================= */
navItems.forEach(button => {
  button.addEventListener('click', () => {
    const target = button.getAttribute('data-target');
    
    // Update active nav button UI
    navItems.forEach(btn => btn.classList.remove('active'));
    button.classList.add('active');

    // Toggle Content Sections
    tabContents.forEach(section => {
      if (section.id === target) {
        section.classList.remove('hidden');
        section.classList.add('active');
      } else {
        section.classList.add('hidden');
        section.classList.remove('active');
      }
    });

    // Update Header Title
    sectionTitle.textContent = button.textContent.replace(/[^\w\s]/gi, '').trim();
  });
});

/* ================= NOTIFICATION PANEL TOGGLE ================= */
notifToggleBtn.addEventListener('click', () => {
  notifPanel.classList.toggle('hidden');
});

/* ================= USER MANAGEMENT CONTROLLER ================= */
function renderUserTable() {
  userTableBody.innerHTML = '';
  AppState.users.forEach(user => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>#${user.id}</td>
      <td>${user.name}</td>
      <td>${user.role}</td>
      <td><span class="badge" style="background: ${user.status === 'Active' ? '#2e7d32' : '#757575'}">${user.status}</span></td>
      <td>
        <button class="btn icon-btn" onclick="deleteUser(${user.id})">🗑️</button>
      </td>
    `;
    userTableBody.appendChild(row);
  });
}

function deleteUser(userId) {
  AppState.users = AppState.users.filter(u => u.id !== userId);
  renderUserTable();
}

addUserBtn.addEventListener('click', () => {
  const name = prompt('Enter user name:');
  if (name) {
    const newUser = {
      id: AppState.users.length + 1,
      name: name,
      role: 'Viewer',
      status: 'Active'
    };
    AppState.users.push(newUser);
    renderUserTable();
  }
});

/* ================= INTERACTIVE CHARTS (NO ANIMATION) ================= */
function setupCharts() {
  // Sales Line Chart
  const ctxSales = document.getElementById('salesChart').getContext('2d');
  new Chart(ctxSales, {
    type: 'line',
    data: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
      datasets: [{
        label: 'Sales ($)',
        data: [12000, 19000, 15000, 25000, 22000, 30000],
        borderColor: '#4e73df',
        tension: 0,
        fill: false
      }]
    },
    options: { 
      responsive: true,
      animation: false // Disables chart render animation
    }
  });

  // Sales Analytics Bar Chart
  const ctxAnalytics = document.getElementById('analyticsChart').getContext('2d');
  new Chart(ctxAnalytics, {
    type: 'bar',
    data: {
      labels: ['Q1', 'Q2', 'Q3', 'Q4'],
      datasets: [{
        label: 'Revenue 2025',
        data: [45000, 59000, 80000, 81000],
        backgroundColor: '#4e73df'
      }]
    },
    options: { 
      responsive: true,
      animation: false // Disables chart render animation
    }
  });
}
/* ================= MOBILE MENU TOGGLE ================= */
function setupEventListeners() {
  const menuToggle = document.getElementById('menu-toggle');
  const sidebar = document.getElementById('sidebar');

  if(menuToggle) {
    menuToggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
    });
  }
}