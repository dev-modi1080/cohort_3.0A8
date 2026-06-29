/**
 * FinTrack Pro - UI Module
 * Handles all DOM manipulations, page transitions, custom modals, toast notifications,
 * custom confirmation dialogs, and animations.
 */

// Global reference for the confirmation callback
let confirmCallback = null;

/**
 * Switch between application pages/sections
 * @param {String} pageId ID of the section to show
 */
function showPage(pageId) {
  const pages = ["auth-page", "dashboard-page", "settings-page"];
  const navbar = document.querySelector(".app-navbar");
  
  pages.forEach(p => {
    const el = document.getElementById(p);
    if (el) {
      if (p === pageId) {
        el.style.display = "block";
        el.classList.add("fade-in");
      } else {
        el.style.display = "none";
        el.classList.remove("fade-in");
      }
    }
  });

  // Control navbar visibility: hide on auth-page, show elsewhere
  if (navbar) {
    if (pageId === "auth-page") {
      navbar.style.display = "none";
    } else {
      navbar.style.display = "flex";
    }
  }

  // Update navbar link active states
  const navLinks = document.querySelectorAll(".nav-link");
  navLinks.forEach(link => {
    const pageTarget = link.getAttribute("data-page");
    if (pageTarget === pageId) {
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }
  });
}

/**
 * Opens a modal window
 * @param {String} modalId ID of the modal overlay element
 */
function openModal(modalId) {
  const modalOverlay = document.getElementById(modalId);
  if (modalOverlay) {
    modalOverlay.style.display = "flex";
    modalOverlay.classList.add("fade-in");
    
    // Auto-focus the first text input inside the modal
    const firstInput = modalOverlay.querySelector("input, select");
    if (firstInput) {
      setTimeout(() => firstInput.focus(), 150);
    }
  }
}

/**
 * Closes a modal window
 * @param {String} modalId ID of the modal overlay element
 */
function closeModal(modalId) {
  const modalOverlay = document.getElementById(modalId);
  if (modalOverlay) {
    modalOverlay.classList.add("fade-out");
    setTimeout(() => {
      modalOverlay.style.display = "none";
      modalOverlay.classList.remove("fade-out");
      
      // Reset form if present
      const form = modalOverlay.querySelector("form");
      if (form) form.reset();
    }, 250);
  }
}

/**
 * Displays a beautiful floating toast notification
 * @param {String} message Notification text
 * @param {String} type 'success' | 'error' | 'info'
 */
function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  
  let icon = "💡";
  if (type === "success") icon = "✨";
  if (type === "error") icon = "💥";

  toast.innerHTML = `
    <div class="toast-content">
      <span class="toast-icon">${icon}</span>
      <span class="toast-msg">${message}</span>
    </div>
    <div class="toast-progress"></div>
  `;

  container.appendChild(toast);

  // Trigger entering animation
  setTimeout(() => {
    toast.classList.add("show");
  }, 10);

  // Automatically remove toast after 3.5 seconds
  setTimeout(() => {
    toast.classList.add("hide");
    toast.addEventListener("transitionend", () => {
      toast.remove();
    });
  }, 3500);
}

/**
 * Custom Confirmation Dialog
 * @param {String} message Description of what is being confirmed
 * @param {Function} callback Method to run if user hits Confirm
 */
function showConfirm(message, callback) {
  const overlay = document.getElementById("confirm-overlay");
  const messageEl = document.getElementById("confirm-message");
  
  if (overlay && messageEl) {
    messageEl.textContent = message;
    confirmCallback = callback;
    overlay.style.display = "flex";
    overlay.classList.add("fade-in");
  }
}

/**
 * Close Custom Confirmation Dialog
 */
function closeConfirm() {
  const overlay = document.getElementById("confirm-overlay");
  if (overlay) {
    overlay.classList.add("fade-out");
    setTimeout(() => {
      overlay.style.display = "none";
      overlay.classList.remove("fade-out");
      confirmCallback = null;
    }, 250);
  }
}

// Hook up custom confirm button event listeners
document.addEventListener("DOMContentLoaded", () => {
  const confirmBtn = document.getElementById("confirm-yes-btn");
  const cancelBtn = document.getElementById("confirm-no-btn");
  
  if (confirmBtn) {
    confirmBtn.addEventListener("click", () => {
      if (confirmCallback) confirmCallback();
      closeConfirm();
    });
  }
  
  if (cancelBtn) {
    cancelBtn.addEventListener("click", closeConfirm);
  }
});

/**
 * Smoothly animates a numeric text counter
 * @param {HTMLElement} element DOM node to update
 * @param {Number} targetValue The end numeric value
 */
function animateCounter(element, targetValue) {
  const isNegative = targetValue < 0;
  const absValue = Math.abs(targetValue);
  
  const currentText = element.textContent.replace(/[^\d.-]/g, '');
  let startValue = Math.abs(parseFloat(currentText)) || 0;
  if (element.textContent.includes('-')) {
    startValue = -startValue;
  }
  
  const duration = 600; // 600ms transition
  const startTime = performance.now();

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    
    // Easing: easeOutCubic
    const easeProgress = 1 - Math.pow(1 - progress, 3);
    
    const currentVal = startValue + (targetValue - startValue) * easeProgress;
    
    element.textContent = (isNegative ? "-" : "") + Math.round(Math.abs(currentVal)).toLocaleString("en-US");
    
    if (progress < 1) {
      requestAnimationFrame(update);
    } else {
      element.textContent = (isNegative ? "-" : "") + Math.round(absValue).toLocaleString("en-US");
    }
  }

  requestAnimationFrame(update);
}

/**
 * Updates Dashboard Summary Cards with animation
 * @param {Object} totals Calculated metrics ({ balance, income, expense, count })
 * @param {String} currencySymbol Selected currency symbol
 */
function updateDashboard(totals, currencySymbol = "$") {
  const balanceEl = document.querySelector(".current-balance-amount");
  const incomeEl = document.querySelector(".total-income-amount");
  const expenseEl = document.querySelector(".total-expense-amount");
  const countEl = document.querySelector(".total-transaction-amount");

  // Update Currency Symbols
  document.querySelectorAll(".info-card-currency").forEach(el => {
    el.textContent = currencySymbol + " ";
  });

  // Animate values
  if (balanceEl) animateCounter(balanceEl, totals.balance);
  if (incomeEl) animateCounter(incomeEl, totals.income);
  if (expenseEl) animateCounter(expenseEl, totals.expense);
  if (countEl) animateCounter(countEl, totals.count);
}

/**
 * Renders transactions into the table body
 * @param {Array} transactionList Transctions list
 * @param {String} currencySymbol Currency indicator
 */
function renderTransactions(transactionList, currencySymbol = "$") {
  const tableBody = document.querySelector(".transaction-table-body");
  if (!tableBody) return;

  tableBody.innerHTML = "";

  if (transactionList.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-state-cell">
          <div class="empty-state-container">
            <span class="empty-state-icon">💸</span>
            <p class="empty-state-title">No transactions found</p>
            <p class="empty-state-subtitle">Start adding your expenses and incomes to see them listed here.</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  transactionList.forEach(tx => {
    const row = document.createElement("tr");
    row.className = `transaction-row row-${tx.type.toLowerCase()}`;

    // Formatting date
    let formattedDate = tx.date;
    try {
      formattedDate = new Date(tx.date + "T00:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric"
      });
    } catch (e) {
      console.error("Date formatting failed:", e);
    }

    const typeBadgeClass = tx.type.toLowerCase() === "income" ? "badge-income" : "badge-expense";
    const amountClass = tx.type.toLowerCase() === "income" ? "income-text" : "expense-text";
    const amountPrefix = tx.type.toLowerCase() === "income" ? "+" : "-";

    row.innerHTML = `
      <td>${formattedDate}</td>
      <td class="tx-desc">${escapeHTML(tx.description)}</td>
      <td>
        <span class="category-badge cat-${getCategorySlug(tx.category)}">
          ${escapeHTML(tx.category)}
        </span>
      </td>
      <td class="${amountClass} font-semibold">
        ${amountPrefix}${currencySymbol}${parseFloat(tx.amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </td>
      <td>
        <span class="type-badge ${typeBadgeClass}">${tx.type}</span>
      </td>
      <td>
        <button class="action-btn delete-tx-btn" data-id="${tx.id}" aria-label="Delete transaction">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </td>
    `;
    tableBody.appendChild(row);
  });
}

/**
 * Helper to escape HTML characters
 */
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

/**
 * Creates CSS-friendly slug for badges
 */
function getCategorySlug(category) {
  return category.toLowerCase().replace(/[^a-z0-9]/g, "-");
}

/**
 * Toggles dark mode class on document body
 * @param {Boolean} enabled Checkbox state
 */
function toggleDarkMode(enabled) {
  if (enabled) {
    document.body.classList.add("dark-theme");
  } else {
    document.body.classList.remove("dark-theme");
  }
}
