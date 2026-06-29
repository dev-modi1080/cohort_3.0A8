/**
 * FinTrack Pro - Main Application Controller
 * Coordinates events, session state, calculations, filtering, CSV exports,
 * and calls storage, UI, and chart modules.
 */

// Application state variables
let currentTransactions = [];
let activeFilter = "all";
let searchQuery = "";
const INCOME_CATEGORIES = ["Salary", "Business", "Investments", "Gifts", "Other"];
const EXPENSE_CATEGORIES = [
  "Food & Dining",
  "Shopping",
  "Recharge & Bills",
  "Petrol & Auto",
  "Utilities",
  "Entertainment",
  "Travel",
  "Medical & Healthcare",
  "Rent",
  "Other"
];

// Active Currency Symbol Mapping
const CURRENCIES = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  INR: "₹",
  JPY: "¥"
};

/**
 * Main application entry point
 */
function initializeApp() {
  const user = getCurrentUser();
  
  if (!user) {
    showPage("auth-page");
  } else {
    // Logged in: populate details
    const settings = loadSettings();
    toggleDarkMode(settings.theme === "dark");
    
    // Set username badge and inputs
    const profileNameInput = document.getElementById("profile-name");
    const currencySelect = document.getElementById("currency");
    const darkModeToggle = document.getElementById("dark-mode");
    const navUsername = document.querySelector(".nav-username");

    if (profileNameInput) profileNameInput.value = settings.username || user.name;
    if (currencySelect) currencySelect.value = settings.currency;
    if (darkModeToggle) darkModeToggle.checked = settings.theme === "dark";
    if (navUsername) navUsername.textContent = settings.username || user.name;

    currentTransactions = loadTransactions();
    showPage("dashboard-page");
    refreshUI();
  }

  // Register all global event listeners
  setupEventListeners();
}

/**
 * Triggers re-renders of the stats, lists, and charts
 */
function refreshUI() {
  const settings = loadSettings();
  const symbol = CURRENCIES[settings.currency] || "$";
  const totals = calculateTotals();

  // Calculate monthly summary statistics (this month)
  const monthlySummary = calculateMonthlySummary();
  updateMonthlyUI(monthlySummary, symbol);

  // Filter and search transactions
  const filtered = getFilteredAndSearchedTransactions();
  
  // Render views
  updateDashboard(totals, symbol);
  renderTransactions(filtered, symbol);

  // Render chart
  const canvas = document.getElementById("cash-flow-chart-canvas");
  if (canvas) {
    renderChart(canvas, currentTransactions, symbol);
  }
}

/**
 * Calculates current balance, income, expense, and transaction count
 */
function calculateTotals() {
  let income = 0;
  let expense = 0;

  currentTransactions.forEach(tx => {
    const amt = parseFloat(tx.amount) || 0;
    if (tx.type.toLowerCase() === "income") {
      income += amt;
    } else {
      expense += amt;
    }
  });

  return {
    balance: income - expense,
    income,
    expense,
    count: currentTransactions.length
  };
}

/**
 * Filters transactions based on active filter state and search query
 */
function getFilteredAndSearchedTransactions() {
  return currentTransactions.filter(tx => {
    // Type filter
    const matchesFilter = activeFilter === "all" || tx.type.toLowerCase() === activeFilter;
    
    // Text search query (on description or category)
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || 
      tx.description.toLowerCase().includes(q) || 
      tx.category.toLowerCase().includes(q);

    return matchesFilter && matchesSearch;
  });
}

/**
 * Calculate financial totals specifically for the current calendar month
 */
function calculateMonthlySummary() {
  let income = 0;
  let expense = 0;
  
  const now = new Date();
  const currentMonth = now.getMonth(); // 0-11
  const currentYear = now.getFullYear();

  currentTransactions.forEach(tx => {
    const txDate = new Date(tx.date + "T00:00:00");
    if (txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear) {
      const amt = parseFloat(tx.amount) || 0;
      if (tx.type.toLowerCase() === "income") {
        income += amt;
      } else {
        expense += amt;
      }
    }
  });

  return {
    income,
    expense,
    net: income - expense
  };
}

/**
 * Updates UI labels for the monthly summary section
 */
function updateMonthlyUI(monthlySummary, symbol) {
  const netEl = document.querySelector(".monthly-net-amount");
  const incomeEl = document.querySelector(".monthly-income-amount");
  const expenseEl = document.querySelector(".monthly-expense-amount");

  // Get name of the current month
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const currentMonthName = monthNames[new Date().getMonth()];

  const monthLabel = document.querySelector(".monthly-summary-label");
  if (monthLabel) {
    monthLabel.textContent = `Monthly Summary (${currentMonthName})`;
  }

  if (netEl) {
    const isNegative = monthlySummary.net < 0;
    netEl.textContent = (isNegative ? "-" : "") + symbol + Math.abs(monthlySummary.net).toLocaleString("en-US", { minimumFractionDigits: 2 });
    netEl.className = `monthly-value monthly-net-amount ${isNegative ? 'expense-text' : 'income-text'}`;
  }
  if (incomeEl) {
    incomeEl.textContent = symbol + monthlySummary.income.toLocaleString("en-US", { minimumFractionDigits: 2 });
  }
  if (expenseEl) {
    expenseEl.textContent = symbol + monthlySummary.expense.toLocaleString("en-US", { minimumFractionDigits: 2 });
  }
}

/**
 * Updates transaction modal category choices based on Type selected
 */
function updateCategoryOptions() {
  const typeSelect = document.querySelector(".transaction-type");
  const catSelect = document.querySelector(".transaction-category");
  
  if (!typeSelect || !catSelect) return;
  
  const type = typeSelect.value.toLowerCase();
  const list = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  
  catSelect.innerHTML = "";
  list.forEach(cat => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    catSelect.appendChild(opt);
  });
}

/**
 * Adds a new transaction to the user account
 */
function addTransaction(event) {
  event.preventDefault();

  const type = document.querySelector(".transaction-type").value;
  const desc = document.querySelector(".transaction-description").value.trim();
  const amt = parseFloat(document.querySelector(".transaction-amount").value);
  const date = document.querySelector(".transaction-date").value;
  const category = document.querySelector(".transaction-category").value;

  // Validation
  if (!desc) {
    showToast("Please enter a transaction description.", "error");
    return;
  }
  if (!amt || amt <= 0 || isNaN(amt)) {
    showToast("Please enter a valid positive number amount.", "error");
    return;
  }
  if (!date) {
    showToast("Please select a date for the transaction.", "error");
    return;
  }
  if (!category) {
    showToast("Please select a transaction category.", "error");
    return;
  }

  const newTx = {
    id: generateUUID(),
    type,
    description: desc,
    amount: amt,
    category,
    date
  };

  currentTransactions.push(newTx);
  saveTransactions(currentTransactions);
  closeModal("transaction-modal-overlay");
  showToast("Transaction added successfully!", "success");
  
  refreshUI();
}

/**
 * Initiates deletion of a transaction with confirm check
 */
function deleteTransaction(id) {
  showConfirm("Are you sure you want to delete this transaction?", () => {
    currentTransactions = currentTransactions.filter(tx => tx.id !== id);
    saveTransactions(currentTransactions);
    showToast("Transaction deleted.", "success");
    refreshUI();
  });
}

/**
 * Filters the displayed list based on selection buttons
 */
function filterTransactions(filterType) {
  activeFilter = filterType.toLowerCase();
  
  // Highlight active filter button
  const btns = document.querySelectorAll(".filter-btn");
  btns.forEach(btn => {
    const type = btn.getAttribute("data-filter");
    if (type === filterType) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });

  refreshUI();
}

/**
 * Export table values to CSV format
 */
function exportCSV() {
  const filtered = getFilteredAndSearchedTransactions();
  if (filtered.length === 0) {
    showToast("No transactions found to export.", "error");
    return;
  }

  const csvRows = [
    ["Date", "Description", "Category", "Amount", "Type"]
  ];

  filtered.forEach(tx => {
    csvRows.push([
      tx.date,
      tx.description.replace(/"/g, '""'),
      tx.category,
      tx.amount,
      tx.type
    ]);
  });

  const csvString = csvRows.map(row => row.map(val => `"${val}"`).join(",")).join("\n");
  const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `fintrack_export_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  showToast("CSV file exported successfully!", "success");
}

/**
 * Binds DOM triggers to controller methods
 */
function setupEventListeners() {
  // Page Switch Nav Links
  const navLinks = document.querySelectorAll(".nav-link");
  navLinks.forEach(link => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const pageId = link.getAttribute("data-page");
      showPage(pageId);
    });
  });

  // Logo Click -> Go to Dashboard
  const logo = document.querySelector(".logo-container");
  if (logo) {
    logo.addEventListener("click", () => {
      if (getCurrentUser()) showPage("dashboard-page");
    });
  }

  // Modal Show/Hide
  const addTxBtn = document.querySelector(".add-transaction-btn");
  const cancelModalBtn = document.querySelector(".cancel-modal-btn");
  const closeModalBtn = document.querySelector(".close-modal-btn");
  const overlay = document.getElementById("transaction-modal-overlay");

  if (addTxBtn) {
    addTxBtn.addEventListener("click", () => {
      // Default date to today
      const today = new Date().toISOString().slice(0, 10);
      const dateInput = document.querySelector(".transaction-date");
      if (dateInput) dateInput.value = today;
      
      updateCategoryOptions();
      openModal("transaction-modal-overlay");
    });
  }

  if (cancelModalBtn) cancelModalBtn.addEventListener("click", () => closeModal("transaction-modal-overlay"));
  if (closeModalBtn) closeModalBtn.addEventListener("click", () => closeModal("transaction-modal-overlay"));
  
  // Outside modal click closure
  if (overlay) {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal("transaction-modal-overlay");
    });
  }

  // Esc key closure
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal("transaction-modal-overlay");
      closeConfirm();
    }
  });

  // Modal Type change -> update dynamic categories list
  const typeSelect = document.querySelector(".transaction-type");
  if (typeSelect) {
    typeSelect.addEventListener("change", updateCategoryOptions);
  }

  // Modal Submit form
  const txForm = document.querySelector(".transaction-form");
  if (txForm) {
    txForm.addEventListener("submit", addTransaction);
  }

  // Filter Buttons Click
  const filterBtns = document.querySelectorAll(".filter-btn");
  filterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      filterTransactions(btn.getAttribute("data-filter"));
    });
  });

  // Search Input Keyup
  const searchInput = document.getElementById("search-input");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      refreshUI();
    });
  }

  // Export CSV Button
  const exportBtn = document.querySelector(".export-btn");
  if (exportBtn) {
    exportBtn.addEventListener("click", exportCSV);
  }

  // Settings: Submit Settings
  const settingsForm = document.querySelector(".settings-form");
  if (settingsForm) {
    settingsForm.addEventListener("submit", (e) => {
      e.preventDefault();
      
      const newUsername = document.getElementById("profile-name").value.trim();
      const currency = document.getElementById("currency").value;
      const themeToggle = document.getElementById("dark-mode").checked;
      
      if (!newUsername) {
        showToast("Please enter a username.", "error");
        return;
      }
      
      const currentSettings = {
        username: newUsername,
        currency,
        theme: themeToggle ? "dark" : "light"
      };

      saveSettings(currentSettings);
      toggleDarkMode(themeToggle);
      
      // Update UI username labels
      const navUsername = document.querySelector(".nav-username");
      if (navUsername) navUsername.textContent = newUsername;

      showToast("Preferences saved successfully!", "success");
      refreshUI();
    });
  }

  // Settings: Reset All Data
  const resetBtn = document.querySelector(".reset-btn");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      showConfirm("Are you sure you want to reset all transactions and settings? This action is permanent.", () => {
        resetApplication();
        currentTransactions = [];
        
        // Log out user as their profile is wiped
        setCurrentUserId(null);
        showToast("Application data reset successfully.", "info");
        initializeApp();
      });
    });
  }

  // Settings: Dark Mode live switch (optional polish, lets them see the dark mode toggle live)
  const darkModeToggle = document.getElementById("dark-mode");
  if (darkModeToggle) {
    darkModeToggle.addEventListener("change", (e) => {
      toggleDarkMode(e.target.checked);
    });
  }

  // Auth: Login Form Submit
  const loginForm = document.getElementById("login-form-el");
  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = document.getElementById("login-email").value.trim();
      const pass = document.getElementById("login-password").value;

      if (!email || !pass) {
        showToast("Please fill all credentials.", "error");
        return;
      }

      const users = getUsers();
      const user = users.find(u => u.email === email && u.password === pass);

      if (!user) {
        showToast("Invalid email or password.", "error");
        return;
      }

      setCurrentUserId(user.id);
      showToast(`Welcome back, ${user.name}!`, "success");
      
      // Clear forms
      loginForm.reset();
      
      // Re-initialize for logged in state
      initializeApp();
    });
  }

  // Auth: Register Form Submit
  const registerForm = document.getElementById("register-form-el");
  if (registerForm) {
    registerForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("register-name").value.trim();
      const email = document.getElementById("register-email").value.trim();
      const pass = document.getElementById("register-password").value;
      const confirmPass = document.getElementById("register-confirm-password").value;

      if (!name || !email || !pass || !confirmPass) {
        showToast("Please complete all registration fields.", "error");
        return;
      }

      if (pass !== confirmPass) {
        showToast("Passwords do not match.", "error");
        return;
      }

      const users = getUsers();
      const exists = users.some(u => u.email === email);

      if (exists) {
        showToast("Email already registered.", "error");
        return;
      }

      const newUser = {
        id: generateUUID(),
        name,
        email,
        password: pass
      };

      users.push(newUser);
      saveUsers(users);
      showToast("Account registered successfully! Please login.", "success");
      
      // Switch view back to Login card
      const authContainer = document.querySelector(".auth-card-wrapper");
      if (authContainer) authContainer.classList.remove("show-register");
      
      registerForm.reset();
    });
  }

  // Auth Card Switching links
  const toRegisterLink = document.getElementById("to-register");
  const toLoginLink = document.getElementById("to-login");
  const authWrapper = document.querySelector(".auth-card-wrapper");

  if (toRegisterLink && authWrapper) {
    toRegisterLink.addEventListener("click", (e) => {
      e.preventDefault();
      authWrapper.classList.add("show-register");
    });
  }

  if (toLoginLink && authWrapper) {
    toLoginLink.addEventListener("click", (e) => {
      e.preventDefault();
      authWrapper.classList.remove("show-register");
    });
  }

  // Table Body Action Delegation for Deletions
  const tableBody = document.querySelector(".transaction-table-body");
  if (tableBody) {
    tableBody.addEventListener("click", (e) => {
      // Find closest delete button
      const btn = e.target.closest(".delete-tx-btn");
      if (btn) {
        const id = btn.getAttribute("data-id");
        deleteTransaction(id);
      }
    });
  }

  // Logout Button click
  const logoutBtn = document.querySelector(".logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      showConfirm("Are you sure you want to log out?", () => {
        setCurrentUserId(null);
        showToast("Logged out successfully.", "info");
        initializeApp();
      });
    });
  }
}

// Fire initialization when page components are ready
document.addEventListener("DOMContentLoaded", initializeApp);
