/**
 * FinTrack Pro - Chart Module
 * Handles data aggregation and rendering for the weekly cash flow bar chart using Chart.js.
 */

let weeklyChartInstance = null;

/**
 * Calculates start (Monday 00:00:00) and end (Sunday 23:59:59) of the current week
 */
function getStartAndEndOfWeek() {
  const now = new Date();
  const day = now.getDay();
  // Distance to Monday: Sunday (0) is -6, others are 1 - day
  const diffToMonday = day === 0 ? -6 : 1 - day;
  
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  return { start: monday, end: sunday };
}

/**
 * Destroys the existing chart instance
 */
function destroyChart() {
  if (weeklyChartInstance) {
    weeklyChartInstance.destroy();
    weeklyChartInstance = null;
  }
}

/**
 * Renders the Chart.js cash flow chart
 * @param {HTMLCanvasElement} canvasElement The canvas DOM element
 * @param {Array} transactions Array of transaction objects
 * @param {String} currencySymbol The active currency symbol (e.g. "$", "₹")
 */
function renderChart(canvasElement, transactions, currencySymbol = "$") {
  destroyChart();

  if (typeof Chart === "undefined") {
    console.warn("Chart.js is not loaded. Cannot render weekly chart.");
    const container = canvasElement.parentElement;
    let fallback = container.querySelector(".chart-fallback");
    if (!fallback) {
      fallback = document.createElement("div");
      fallback.className = "chart-fallback";
      fallback.style.display = "flex";
      fallback.style.alignItems = "center";
      fallback.style.justifyContent = "center";
      fallback.style.height = "250px";
      fallback.style.color = "var(--ink-muted)";
      fallback.style.border = "1px dashed var(--line)";
      fallback.style.borderRadius = "var(--round)";
      fallback.style.marginTop = "16px";
      fallback.textContent = "Chart visualization unavailable (offline or CDN blocked)";
      container.appendChild(fallback);
    }
    canvasElement.style.display = "none";
    return;
  }

  // Ensure canvas is visible if Chart is available
  canvasElement.style.display = "block";
  const container = canvasElement.parentElement;
  const fallback = container.querySelector(".chart-fallback");
  if (fallback) fallback.remove();

  const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const incomeData = [0, 0, 0, 0, 0, 0, 0];
  const expenseData = [0, 0, 0, 0, 0, 0, 0];

  const { start, end } = getStartAndEndOfWeek();

  transactions.forEach((tx) => {
    const txDate = new Date(tx.date + "T00:00:00");
    if (txDate >= start && txDate <= end) {
      const day = txDate.getDay();
      // Map Sunday (0) -> 6, Monday (1) -> 0, Tuesday (2) -> 1 ...
      const index = day === 0 ? 6 : day - 1;

      if (tx.type.toLowerCase() === "income") {
        incomeData[index] += tx.amount;
      } else {
        expenseData[index] += tx.amount;
      }
    }
  });

  const ctx = canvasElement.getContext("2d");
  
  // Detect if dark mode is active to adjust grid and label colors
  const isDarkMode = document.body.classList.contains("dark-theme");
  const gridColor = isDarkMode ? "#334155" : "#E2E8F0";
  const labelColor = isDarkMode ? "#94A3B8" : "#64748B";

  weeklyChartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Income",
          data: incomeData,
          backgroundColor: "#22C55E", // Success color
          borderRadius: 6,
          borderSkipped: false,
          maxBarThickness: 32
        },
        {
          label: "Expense",
          data: expenseData,
          backgroundColor: "#EF4444", // Danger color
          borderRadius: 6,
          borderSkipped: false,
          maxBarThickness: 32
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 800,
        easing: "easeOutQuart"
      },
      plugins: {
        legend: {
          position: "top",
          align: "end",
          labels: {
            color: labelColor,
            boxWidth: 12,
            usePointStyle: true,
            pointStyle: "circle",
            font: {
              family: "Inter, sans-serif",
              size: 12,
              weight: "500"
            }
          }
        },
        tooltip: {
          backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
          titleColor: isDarkMode ? "#F8FAFC" : "#0F172A",
          bodyColor: isDarkMode ? "#94A3B8" : "#475569",
          borderColor: isDarkMode ? "#334155" : "#E2E8F0",
          borderWidth: 1,
          padding: 12,
          boxPadding: 6,
          usePointStyle: true,
          callbacks: {
            label: function (context) {
              let label = context.dataset.label || "";
              if (label) {
                label += ": ";
              }
              if (context.parsed.y !== null) {
                label += currencySymbol + context.parsed.y.toLocaleString();
              }
              return label;
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            display: false
          },
          ticks: {
            color: labelColor,
            font: {
              family: "Inter, sans-serif",
              size: 11
            }
          }
        },
        y: {
          grid: {
            color: gridColor
          },
          ticks: {
            color: labelColor,
            font: {
              family: "Inter, sans-serif",
              size: 11
            },
            callback: function (value) {
              return currencySymbol + value.toLocaleString();
            }
          },
          beginAtZero: true
        }
      }
    }
  });
}
