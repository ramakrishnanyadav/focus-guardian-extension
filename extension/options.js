// Focus Guardian Options Page Script

let state = null;

// Check if extension context is valid
function isExtensionValid() {
  try {
    return chrome.runtime?.id !== undefined;
  } catch {
    return false;
  }
}

// Safe message sending
async function sendMessageSafely(message) {
  if (!isExtensionValid()) {
    console.error('Extension context invalid');
    showError('Extension connection lost. Please reload the page.');
    return null;
  }

  try {
    return await chrome.runtime.sendMessage(message);
  } catch (error) {
    console.error('Message error:', error);
    if (error.message?.includes('Extension context invalidated')) {
      showError('Extension was reloaded. Please reload this page.');
    }
    return null;
  }
}

// Show error message
function showError(message) {
  const errorDiv = document.createElement('div');
  errorDiv.className = 'error-message';
  errorDiv.textContent = message;
  errorDiv.style.cssText = 'background: #f44336; color: white; padding: 12px; text-align: center; margin-bottom: 20px; border-radius: 4px;';
  const container = document.querySelector('.options-container');
  if (container && container.firstChild) {
    container.insertBefore(errorDiv, container.firstChild);
  }
}

// Show success message
function showSuccess(message) {
  const successDiv = document.createElement('div');
  successDiv.className = 'success-message';
  successDiv.textContent = message;
  successDiv.style.cssText = 'background: #4caf50; color: white; padding: 12px; text-align: center; margin-bottom: 20px; border-radius: 4px;';
  const container = document.querySelector('.options-container');
  if (container && container.firstChild) {
    container.insertBefore(successDiv, container.firstChild);
  }
  
  setTimeout(() => {
    successDiv.remove();
  }, 3000);
}

// Initialize options page
document.addEventListener('DOMContentLoaded', async () => {
  await loadState();
  setupEventListeners();
  updateUI();
});

// Load state from background script
async function loadState() {
  try {
    const response = await sendMessageSafely({ type: 'GET_STATE' });
    if (response) {
      state = response;
    } else {
      // Use default state
      state = {
        blockedSites: ['facebook.com', 'twitter.com', 'instagram.com', 'tiktok.com', 'reddit.com'],
        settings: {
          strictMode: false,
          interventionDelay: 5,
          showBreathingExercise: true,
          notificationsEnabled: true
        }
      };
    }
  } catch (error) {
    console.error('Failed to load state:', error);
    state = {
      blockedSites: ['facebook.com', 'twitter.com', 'instagram.com', 'tiktok.com', 'reddit.com'],
      settings: {
        strictMode: false,
        interventionDelay: 5,
        showBreathingExercise: true,
        notificationsEnabled: true
      }
    };
  }
}

// Setup event listeners
function setupEventListeners() {
  // Intervention delay slider
  const delaySlider = document.getElementById('intervention-delay');
  if (delaySlider) {
    delaySlider.addEventListener('input', (e) => {
      const delayValue = document.getElementById('delay-value');
      if (delayValue) {
        delayValue.textContent = `${e.target.value}s`;
      }
    });
    
    delaySlider.addEventListener('change', (e) => {
      updateSetting('interventionDelay', parseInt(e.target.value));
    });
  }
  
  // Toggle switches
  const strictModeToggle = document.getElementById('strict-mode-toggle');
  if (strictModeToggle) {
    strictModeToggle.addEventListener('click', function() {
      this.classList.toggle('active');
      updateSetting('strictMode', this.classList.contains('active'));
    });
  }
  
  const breathingToggle = document.getElementById('breathing-toggle');
  if (breathingToggle) {
    breathingToggle.addEventListener('click', function() {
      this.classList.toggle('active');
      updateSetting('showBreathingExercise', this.classList.contains('active'));
    });
  }
  
  const notificationsToggle = document.getElementById('notifications-toggle');
  if (notificationsToggle) {
    notificationsToggle.addEventListener('click', function() {
      this.classList.toggle('active');
      updateSetting('notificationsEnabled', this.classList.contains('active'));
    });
  }
  
  // Add site
  const addSiteBtn = document.getElementById('add-site-btn');
  if (addSiteBtn) {
    addSiteBtn.addEventListener('click', addSite);
  }
  
  const newSiteInput = document.getElementById('new-site-input');
  if (newSiteInput) {
    newSiteInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') addSite();
    });
  }
  
  // Data management
  const exportBtn = document.getElementById('export-data');
  if (exportBtn) {
    exportBtn.addEventListener('click', exportData);
  }
  
  const resetBtn = document.getElementById('reset-stats');
  if (resetBtn) {
    resetBtn.addEventListener('click', resetStats);
  }
  
  // Links
  const dashboardLink = document.getElementById('dashboard-link');
  if (dashboardLink) {
    dashboardLink.addEventListener('click', (e) => {
      e.preventDefault();
      chrome.tabs.create({ url: 'http://localhost:8080/' });
    });
  }
}

// Update UI with current state
function updateUI() {
  if (!state) return;
  
  // Settings
  const settings = state.settings || {};
  
  // Delay slider
  const delaySlider = document.getElementById('intervention-delay');
  const delayValue = document.getElementById('delay-value');
  if (delaySlider && delayValue) {
    delaySlider.value = settings.interventionDelay || 5;
    delayValue.textContent = `${delaySlider.value}s`;
  }
  
  // Toggles
  const strictModeToggle = document.getElementById('strict-mode-toggle');
  if (strictModeToggle) {
    strictModeToggle.classList.toggle('active', settings.strictMode);
  }
  
  const breathingToggle = document.getElementById('breathing-toggle');
  if (breathingToggle) {
    breathingToggle.classList.toggle('active', settings.showBreathingExercise !== false);
  }
  
  const notificationsToggle = document.getElementById('notifications-toggle');
  if (notificationsToggle) {
    notificationsToggle.classList.toggle('active', settings.notificationsEnabled !== false);
  }
  
  // Blocked sites
  renderSitesList();
}

// Render sites list
function renderSitesList() {
  const sitesList = document.getElementById('sites-list');
  if (!sitesList || !state.blockedSites) return;
  
  sitesList.innerHTML = state.blockedSites
    .map((site, index) => `
      <span class="site-chip">
        ${site}
        <button data-index="${index}" title="Remove">&times;</button>
      </span>
    `)
    .join('');
  
  // Add remove listeners
  sitesList.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const index = parseInt(e.target.dataset.index);
      removeSite(index);
    });
  });
}

// Update setting
async function updateSetting(key, value) {
  if (!state.settings) {
    state.settings = {};
  }
  
  state.settings[key] = value;
  
  const response = await sendMessageSafely({
    type: 'UPDATE_SETTINGS',
    settings: state.settings
  });
  
  if (response && response.success) {
    showSuccess('Settings updated successfully');
  } else {
    showError('Failed to update settings');
  }
}

// Add site
async function addSite() {
  const input = document.getElementById('new-site-input');
  if (!input) return;
  
  const site = input.value.trim().toLowerCase();
  
  if (!site) return;
  
  // Basic validation
  if (!site.includes('.')) {
    alert('Please enter a valid domain (e.g., facebook.com)');
    return;
  }
  
  // Remove protocol if present
  const cleanSite = site.replace(/^https?:\/\//, '').replace(/^www\./, '');
  
  if (state.blockedSites.includes(cleanSite)) {
    alert('This site is already blocked');
    return;
  }
  
  state.blockedSites.push(cleanSite);
  
  const response = await sendMessageSafely({
    type: 'UPDATE_BLOCKED_SITES',
    sites: state.blockedSites
  });
  
  if (response && response.success) {
    renderSitesList();
    input.value = '';
    showSuccess(`Added ${cleanSite} to blocked sites`);
  } else {
    state.blockedSites.pop();
    showError('Failed to add site');
  }
}

// Remove site
async function removeSite(index) {
  const removed = state.blockedSites.splice(index, 1);
  
  const response = await sendMessageSafely({
    type: 'UPDATE_BLOCKED_SITES',
    sites: state.blockedSites
  });
  
  if (response && response.success) {
    renderSitesList();
    showSuccess(`Removed ${removed[0]} from blocked sites`);
  } else {
    state.blockedSites.splice(index, 0, removed[0]);
    showError('Failed to remove site');
  }
}

// Export data
async function exportData() {
  const response = await sendMessageSafely({ type: 'EXPORT_DATA' });
  
  if (response) {
    try {
      const blob = new Blob([JSON.stringify(response, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `focus-guardian-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      
      URL.revokeObjectURL(url);
      showSuccess('Data exported successfully');
    } catch (error) {
      console.error('Failed to export data:', error);
      showError('Failed to export data');
    }
  } else {
    showError('Failed to export data');
  }
}

// Reset stats
async function resetStats() {
  if (!confirm('Are you sure you want to reset today\'s stats? This cannot be undone.')) {
    return;
  }
  
  const response = await sendMessageSafely({ type: 'RESET_DAILY_STATS' });
  
  if (response && response.success) {
    showSuccess('Daily stats have been reset');
  } else {
    showError('Failed to reset stats');
  }
}