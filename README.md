# 💰 FinTrack Pro — Personal Finance Tracker

FinTrack Pro is a premium, client-side personal finance manager built using **HTML5, CSS3, and Vanilla ES6+ JavaScript**. It runs entirely in the browser, using **Chart.js** for visual analytics and the **Local Storage API** to persist user data, settings, and authentication sessions.

---

## ✨ Features

- **🔐 Multi-User Authentication**: Secure registration and login flow managed entirely client-side. Sessions persist on page refreshes.
- **📊 Weekly Cash Flow Chart**: Clean bar chart illustrating weekly income vs. expense using Chart.js.
- **📅 Smart Date Ranges**: Chart automatically aggregates dates belonging to the current calendar week.
- **💡 Animated Stat Counters**: Interactive counting transitions when updating Balance, Income, Expense, and Transaction metrics.
- **📁 CSV Data Export**: Downloads your filtered transactions table directly to a local spreadsheet file.
- **🔍 Quick Ledger Search**: Instantly filter transactions by description text or category tag.
- **🏷️ Dynamic Category Selection**: Options update automatically inside the modal based on transaction type (Income vs Expense).
- **🌗 Custom Dark Theme**: Variable-based high-contrast theme, matching system preferences (`prefers-color-scheme`) or manual settings toggle.
- **✨ Toast Notifications**: Visual slide-in alerts with countdown progress bars indicating operation statuses.
- **⚠️ Custom Modal Dialogs**: Integrated, styled confirmation overlays replacing standard browser confirm prompts.

---

## 🛠️ Tech Stack

- **Structure**: Semantic HTML5 markup
- **Styling**: Modern CSS3 (Variables, Flexbox, Grid, custom keyframe animations)
- **Scripting**: Vanilla JavaScript (ES6+ Modules, state management)
- **Charting**: Chart.js (Loaded via CDN with offline fallbacks)
- **Storage**: Local Storage API

---

## 📂 Project Structure

```text
FinTrack-Pro/
├── index.html            # Main SPA layout shell
├── README.md             # Project documentation
├── css/
│   └── style.css         # Visual styling, variables, and dark mode rules
├── js/
│   ├── app.js            # Main coordinator and event handlers
│   ├── chart.js          # Chart.js rendering and weekly parsing logic
│   ├── storage.js        # Local storage CRUD operations and session helpers
│   └── ui.js             # UI renders, counters, toast and confirm elements
└── assets/               # Visual graphics and image directory
```

---

## 🚀 Getting Started

### Prerequisites
- Any modern web browser (Google Chrome, Mozilla Firefox, Microsoft Edge, Safari).

### Running the App
1. **Direct Launch**: Double-click `index.html` to run the project. Our script includes fallback methods (like mathematical UUID generation) to ensure full functionality under local `file://` protocols.
2. **Local Dev Server**: Launch a lightweight local server from your project root folder:
   ```bash
   # Option A: Python (standard on most systems)
   python -m http.server 8000
   
   # Option B: Node.js (run if node is installed)
   npx serve .
   ```
   Open `http://localhost:8000` or `http://localhost:3000` in your web browser.

---

## 🔑 Data Schema

User data is stored under the following keys:
- `fintrack_users`: Array containing registration profiles (`id`, `name`, `email`, `password`).
- `current_user`: Active login ID session indicator.
- `transactions_<userId>`: Transactions list for that user.
- `settings_<userId>`: Preferences object containing `username`, `currency`, and `theme`.

---

## 📄 License

This project is licensed under the MIT License.
