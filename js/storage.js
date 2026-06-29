/**
 * FinTrack Pro - Local Storage Module
 * Manages user accounts, sessions, transactions, and settings using the Local Storage API.
 */

const USERS_KEY = "fintrack_users";
const CURRENT_USER_KEY = "current_user";

/**
 * Safely parses JSON from Local Storage
 */
function safeGetItem(key, defaultValue = null) {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : defaultValue;
  } catch (error) {
    console.error(`Error reading key "${key}" from localStorage:`, error);
    return defaultValue;
  }
}

/**
 * Safely writes JSON to Local Storage
 */
function safeSetItem(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Error writing key "${key}" to localStorage:`, error);
    return false;
  }
}

/**
 * Gets all registered users
 */
function getUsers() {
  return safeGetItem(USERS_KEY, []);
}

/**
 * Saves users list
 */
function saveUsers(users) {
  return safeSetItem(USERS_KEY, users);
}

/**
 * Gets the current logged in user ID
 */
function getCurrentUserId() {
  return localStorage.getItem(CURRENT_USER_KEY);
}

/**
 * Sets the current logged in user ID
 */
function setCurrentUserId(userId) {
  if (userId) {
    localStorage.setItem(CURRENT_USER_KEY, userId);
  } else {
    localStorage.removeItem(CURRENT_USER_KEY);
  }
}

/**
 * Gets the active user's details
 */
function getCurrentUser() {
  const currentId = getCurrentUserId();
  if (!currentId) return null;
  const users = getUsers();
  return users.find(u => u.id === currentId) || null;
}

/**
 * Gets the storage key for a user's transactions
 */
function getTransactionsKey() {
  const currentId = getCurrentUserId();
  return currentId ? `transactions_${currentId}` : null;
}

/**
 * Gets the storage key for a user's settings
 */
function getSettingsKey() {
  const currentId = getCurrentUserId();
  return currentId ? `settings_${currentId}` : null;
}

/**
 * Loads transactions for the current user
 */
function loadTransactions() {
  const key = getTransactionsKey();
  return key ? safeGetItem(key, []) : [];
}

/**
 * Saves transactions for the current user
 */
function saveTransactions(transactions) {
  const key = getTransactionsKey();
  if (!key) return false;
  return safeSetItem(key, transactions);
}

/**
 * Loads settings for the current user
 */
function loadSettings() {
  const key = getSettingsKey();
  const defaultSettings = {
    username: "",
    currency: "USD",
    theme: "light"
  };
  
  if (!key) return defaultSettings;
  
  const saved = safeGetItem(key, null);
  if (!saved) {
    // Initialize defaults from the user record
    const currentUser = getCurrentUser();
    if (currentUser) {
      defaultSettings.username = currentUser.name;
    }
    return defaultSettings;
  }
  
  // Ensure username is populated if empty in settings
  if (!saved.username) {
    const currentUser = getCurrentUser();
    if (currentUser) {
      saved.username = currentUser.name;
    }
  }
  
  return saved;
}

/**
 * Saves settings for the current user
 */
function saveSettings(settings) {
  const key = getSettingsKey();
  if (!key) return false;
  
  // Also update the display name in the user registration list
  const currentId = getCurrentUserId();
  if (currentId && settings.username) {
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === currentId);
    if (userIndex !== -1) {
      users[userIndex].name = settings.username;
      saveUsers(users);
    }
  }
  
  return safeSetItem(key, settings);
}

/**
 * Generates a standard UUID version 4 fallback
 */
function generateUUID() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Resets user settings and transaction history
 */
function resetApplication() {
  const keyTx = getTransactionsKey();
  const keySettings = getSettingsKey();
  
  if (keyTx) localStorage.removeItem(keyTx);
  if (keySettings) localStorage.removeItem(keySettings);
  
  // Reset active user's details to defaults in registry
  const currentId = getCurrentUserId();
  const currentUser = getCurrentUser();
  if (currentId && currentUser) {
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === currentId);
    if (userIndex !== -1) {
      // Revert name in registry
      users[userIndex].name = currentUser.email.split('@')[0];
      saveUsers(users);
    }
  }
}
