// API Base URL - points to the Express HRMS backend
const API_BASE_URL = 'http://localhost:5000';

let employeesData = [];

// DOM Elements
const serverStatusEl = document.getElementById('serverStatus');
const statusTextEl = serverStatusEl.querySelector('.status-text');
const employeeForm = document.getElementById('employeeForm');
const employeeTableBody = document.getElementById('employeeTableBody');
const searchInput = document.getElementById('searchInput');
const refreshBtn = document.getElementById('refreshBtn');
const alertBanner = document.getElementById('alertBanner');

const totalEmployeesEl = document.getElementById('totalEmployees');
const totalDepartmentsEl = document.getElementById('totalDepartments');
const avgSalaryEl = document.getElementById('avgSalary');
const submitBtn = document.getElementById('submitBtn');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  // Set default Date of Joining to today
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('dateOfJoining').value = today;

  checkServerHealth();
  fetchEmployees();

  // Polling server health every 15s
  setInterval(checkServerHealth, 15000);
});

// Check if Backend Server is responding
async function checkServerHealth() {
  try {
    const res = await fetch(`${API_BASE_URL}/`, { method: 'GET' });
    if (res.ok) {
      serverStatusEl.classList.remove('offline');
      serverStatusEl.classList.add('online');
      statusTextEl.textContent = 'Backend Online (Port 5000)';
    } else {
      throw new Error(`Server returned status ${res.status}`);
    }
  } catch (err) {
    serverStatusEl.classList.remove('online');
    serverStatusEl.classList.add('offline');
    statusTextEl.textContent = 'Backend Offline';
  }
}

// Fetch all employees from GET /employees
async function fetchEmployees() {
  employeeTableBody.innerHTML = `
    <tr class="placeholder-row">
      <td colspan="5">Loading employee records...</td>
    </tr>
  `;

  try {
    const res = await fetch(`${API_BASE_URL}/employees`);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'Failed to fetch employees');
    }

    employeesData = Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []);
    renderEmployees(employeesData);
    updateMetrics(employeesData);
  } catch (err) {
    employeeTableBody.innerHTML = `
      <tr class="placeholder-row">
        <td colspan="5" style="color: #f87171;">
          Error connecting to backend: ${err.message}. Make sure server is running on ${API_BASE_URL}.
        </td>
      </tr>
    `;
    updateMetrics([]);
  }
}

// Render employees list into table
function renderEmployees(list) {
  if (!list || list.length === 0) {
    employeeTableBody.innerHTML = `
      <tr class="placeholder-row">
        <td colspan="5">No employees found. Use the form on the left to add an employee.</td>
      </tr>
    `;
    return;
  }

  employeeTableBody.innerHTML = list.map(emp => {
    const dateFormatted = emp.dateOfJoining 
      ? new Date(emp.dateOfJoining).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
      : 'N/A';

    const salaryFormatted = Number(emp.salary || 0).toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    });

    return `
      <tr>
        <td class="emp-id">${escapeHtml(emp.employeeId || emp.id || '')}</td>
        <td><strong>${escapeHtml(emp.name || '')}</strong></td>
        <td><span class="emp-dept">${escapeHtml(emp.dept || 'General')}</span></td>
        <td>${dateFormatted}</td>
        <td class="emp-salary">${salaryFormatted}</td>
      </tr>
    `;
  }).join('');
}

// Update Quick Stats
function updateMetrics(list) {
  totalEmployeesEl.textContent = list.length;

  const depts = new Set(list.map(e => (e.dept || '').trim().toLowerCase()).filter(Boolean));
  totalDepartmentsEl.textContent = depts.size;

  if (list.length > 0) {
    const totalSalary = list.reduce((acc, curr) => acc + Number(curr.salary || 0), 0);
    const avg = Math.round(totalSalary / list.length);
    avgSalaryEl.textContent = avg.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  } else {
    avgSalaryEl.textContent = '$0';
  }
}

// Handle Form Submission -> POST /employees
employeeForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  showAlert('', false);

  const payload = {
    employeeId: document.getElementById('employeeId').value.trim(),
    name: document.getElementById('name').value.trim(),
    dept: document.getElementById('dept').value.trim(),
    dateOfJoining: document.getElementById('dateOfJoining').value,
    salary: Number(document.getElementById('salary').value)
  };

  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving...';

  try {
    const res = await fetch(`${API_BASE_URL}/employees`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'Failed to add employee');
    }

    showAlert(`Employee "${payload.name}" (${payload.employeeId}) added successfully!`, true);
    
    // Reset form fields except date
    document.getElementById('employeeId').value = '';
    document.getElementById('name').value = '';
    document.getElementById('dept').value = '';
    document.getElementById('salary').value = '';
    
    // Refresh table
    fetchEmployees();
  } catch (err) {
    showAlert(err.message, false);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Save Employee';
  }
});

// Search filter
searchInput.addEventListener('input', (e) => {
  const query = e.target.value.toLowerCase().trim();
  if (!query) {
    renderEmployees(employeesData);
    return;
  }

  const filtered = employeesData.filter(emp => {
    const id = String(emp.employeeId || '').toLowerCase();
    const name = String(emp.name || '').toLowerCase();
    const dept = String(emp.dept || '').toLowerCase();
    return id.includes(query) || name.includes(query) || dept.includes(query);
  });

  renderEmployees(filtered);
});

// Refresh button
refreshBtn.addEventListener('click', () => {
  checkServerHealth();
  fetchEmployees();
});

// Helper: Show Alert Banner
function showAlert(message, isSuccess) {
  if (!message) {
    alertBanner.className = 'alert hidden';
    alertBanner.textContent = '';
    return;
  }

  alertBanner.className = `alert ${isSuccess ? 'success' : 'error'}`;
  alertBanner.textContent = message;

  if (isSuccess) {
    setTimeout(() => {
      alertBanner.className = 'alert hidden';
    }, 4000);
  }
}

// Helper: Escape HTML
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
