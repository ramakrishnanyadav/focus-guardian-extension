// popup.js - FIXED VERSION - 100% Working
// NO EXTERNAL SCRIPTS - All Firebase calls via REST API

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCOD3WN_6kJZpObcEdp_3zxBqX7JqrviCs",
  projectId: "focus-flame"
};

let focusState = null;
let activeSession = null;
let updateInterval = null;
let currentUser = null;

// ============================================
// INITIALIZE
// ============================================
document.addEventListener('DOMContentLoaded', async () => {
  console.log('🔵 DOM Content Loaded');
  
  // Ensure elements exist
  const loginOverlay = document.getElementById('loginOverlay');
  const mainPopup = document.getElementById('mainPopup');
  
  console.log('🔵 Login overlay exists:', !!loginOverlay);
  console.log('🔵 Main popup exists:', !!mainPopup);
  
  // Setup login listeners first
  setupLoginListeners();
  
  // Then check auth state
  await checkAuthState();
});

// Cleanup on unload
window.addEventListener('unload', () => {
  if (updateInterval) {
    clearInterval(updateInterval);
  }
});

// ============================================
// AUTH STATE CHECK - FIXED
// ============================================
async function checkAuthState() {
  console.log('🔵 Checking auth state...');
  
  try {
    const response = await chrome.runtime.sendMessage({ type: 'GET_AUTH_STATE' });
    
    console.log('🔵 Auth response received:', response);
    console.log('🔵 Is authenticated:', response?.authenticated);
    
    if (response && response.authenticated === true && response.userId) {
      currentUser = {
        uid: response.userId,
        email: response.email
      };
      console.log('✅ User authenticated:', currentUser.email);
      showMainScreen();
      await init();
    } else {
      console.log('❌ User not authenticated');
      showLoginScreen();
    }
  } catch (error) {
    console.error('❌ Error checking auth:', error);
    showLoginScreen();
  }
}

// ============================================
// SCREEN MANAGEMENT
// ============================================
function showLoginScreen() {
  console.log('🔵 Showing login screen');
  const loginOverlay = document.getElementById('loginOverlay');
  const mainPopup = document.getElementById('mainPopup');
  
  if (loginOverlay) {
    loginOverlay.style.display = 'flex';
    console.log('✅ Login overlay displayed');
  } else {
    console.error('❌ Login overlay element not found');
  }
  
  if (mainPopup) {
    mainPopup.style.display = 'none';
  }
}

function showMainScreen() {
  console.log('🔵 Showing main screen');
  const loginOverlay = document.getElementById('loginOverlay');
  const mainPopup = document.getElementById('mainPopup');
  
  if (loginOverlay) {
    loginOverlay.style.display = 'none';
  }
  
  if (mainPopup) {
    mainPopup.style.display = 'block';
    console.log('✅ Main popup displayed');
  } else {
    console.error('❌ Main popup element not found');
  }
}

// ============================================
// LOGIN FLOW - Chrome Identity API
// ============================================
function setupLoginListeners() {
  console.log('🔵 Setting up login listeners...');
  const googleSignInBtn = document.getElementById('googleSignInBtn');
  
  if (!googleSignInBtn) {
    console.error('❌ googleSignInBtn not found in DOM');
    return;
  }
  
  console.log('✅ Login button found, attaching listener');
  
  googleSignInBtn.onclick = async () => {
    console.log('🔵 Sign in button clicked');
    googleSignInBtn.disabled = true;
    const originalHTML = googleSignInBtn.innerHTML;
    googleSignInBtn.innerHTML = '<span class="google-icon">⏳</span> Signing in...';
    
    try {
      console.log('🔵 Requesting Google OAuth token...');
      
      // Use Chrome Identity API to get OAuth token
      const token = await new Promise((resolve, reject) => {
        chrome.identity.getAuthToken({ interactive: true }, (token) => {
          if (chrome.runtime.lastError) {
            console.error('❌ Chrome Identity error:', chrome.runtime.lastError);
            reject(chrome.runtime.lastError);
          } else {
            console.log('✅ Got token:', token ? 'YES' : 'NO');
            resolve(token);
          }
        });
      });
      
      console.log('✅ Got Google OAuth token');
      
      // Send token to background script to authenticate with Firebase
      console.log('🔵 Sending token to background script...');
      const response = await chrome.runtime.sendMessage({
        type: 'SIGN_IN_WITH_GOOGLE',
        token: token
      });
      
      console.log('🔵 Response from background:', response);
      
      if (response && response.success) {
        currentUser = {
          uid: response.userId,
          email: response.email
        };
        console.log('✅ Signed in:', currentUser.email);
        showMainScreen();
        await init();
      } else {
        throw new Error(response?.error || 'Authentication failed');
      }
    } catch (error) {
      console.error('❌ Sign in error:', error);
      showError(error.message || 'Failed to sign in with Google');
      googleSignInBtn.disabled = false;
      googleSignInBtn.innerHTML = originalHTML;
    }
  };
}

// ============================================
// MAIN APP INITIALIZATION
// ============================================
async function init() {
  console.log('🔵 Initializing main app...');
  await loadFocusState();
  await loadActiveSession();
  setupMainListeners();
  updateUI();
  startAutoUpdate();
  console.log('✅ Main app initialized');
}

// Check if extension context is valid
function isExtensionValid() {
  try {
    return chrome.runtime?.id !== undefined;
  } catch {
    return false;
  }
}

// Show error message
function showError(message) {
  const errorDiv = document.createElement('div');
  errorDiv.className = 'error-toast';
  errorDiv.textContent = message;
  errorDiv.style.cssText = 'background: #f44336; color: white; padding: 12px 20px; border-radius: 8px; position: fixed; top: 20px; left: 50%; transform: translateX(-50%); z-index: 10000; box-shadow: 0 4px 12px rgba(0,0,0,0.3); font-family: system-ui, -apple-system, sans-serif; font-size: 14px;';
  document.body.appendChild(errorDiv);
  setTimeout(() => errorDiv.remove(), 3000);
}

// Show success message
function showSuccess(message) {
  const successDiv = document.createElement('div');
  successDiv.className = 'success-toast';
  successDiv.textContent = message;
  successDiv.style.cssText = 'background: #4caf50; color: white; padding: 12px 20px; border-radius: 8px; position: fixed; top: 20px; left: 50%; transform: translateX(-50%); z-index: 10000; box-shadow: 0 4px 12px rgba(0,0,0,0.3); font-family: system-ui, -apple-system, sans-serif; font-size: 14px;';
  document.body.appendChild(successDiv);
  setTimeout(() => successDiv.remove(), 3000);
}

// Load focus state from background script
async function loadFocusState() {
  try {
    const response = await chrome.runtime.sendMessage({ type: 'GET_FOCUS_STATE' });
    if (response) {
      focusState = response;
      console.log('✅ Focus state loaded:', focusState);
    } else {
      focusState = {
        active: false,
        strictMode: false,
        startTime: null,
        authenticated: false
      };
    }
  } catch (error) {
    console.error('Failed to load focus state:', error);
    focusState = {
      active: false,
      strictMode: false,
      startTime: null,
      authenticated: false
    };
  }
}

// Load active session stats
async function loadActiveSession() {
  try {
    const response = await chrome.runtime.sendMessage({ type: 'GET_ACTIVE_SESSION' });
    if (response && response.activeSession) {
      activeSession = response.activeSession;
      console.log('✅ Active session loaded:', activeSession);
    } else {
      activeSession = null;
    }
  } catch (error) {
    console.error('Failed to load active session:', error);
    activeSession = null;
  }
}

// ============================================
// MAIN APP EVENT LISTENERS
// ============================================
function setupMainListeners() {
  // User info
  const userEmail = document.getElementById('userEmail');
  if (userEmail && currentUser) {
    userEmail.textContent = currentUser.email;
  }

  // Logout
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.onclick = async () => {
      if (focusState?.active) {
        if (!confirm('You have an active focus session. Logging out will end it. Continue?')) {
          return;
        }
        await chrome.runtime.sendMessage({ type: 'END_FOCUS' });
      }
      
      await chrome.runtime.sendMessage({ type: 'SIGN_OUT' });
      
      // Clear Chrome identity cache
      chrome.identity.clearAllCachedAuthTokens(() => {
        console.log('✅ Logged out');
        showLoginScreen();
        currentUser = null;
        focusState = null;
        activeSession = null;
      });
    };
  }

  // Focus mode toggle
  const startBtn = document.getElementById('startBtn');
  const stopBtn = document.getElementById('stopBtn');
  
  if (startBtn) {
    startBtn.onclick = async () => {
      const strictModeCheckbox = document.getElementById('strictModeCheckbox');
      const strictMode = strictModeCheckbox?.checked || false;
      
      startBtn.disabled = true;
      startBtn.textContent = 'Starting...';
      
      const response = await chrome.runtime.sendMessage({ 
        type: 'START_FOCUS',
        strictMode: strictMode
      });
      
      if (response && response.success) {
        showSuccess('Focus session started! 🔥');
        await loadFocusState();
        await loadActiveSession();
        updateUI();
      } else if (response && response.error === 'not_authenticated') {
        showError('Please log in to start a focus session');
        showLoginScreen();
      } else {
        showError('Failed to start focus session');
        startBtn.disabled = false;
        startBtn.textContent = '▶️ Start Focus Session';
      }
    };
  }

  if (stopBtn) {
    stopBtn.onclick = async () => {
      stopBtn.disabled = true;
      stopBtn.textContent = 'Ending...';
      
      const response = await chrome.runtime.sendMessage({ type: 'END_FOCUS' });
      
      if (response && response.success) {
        focusState.active = false;
        focusState.startTime = null;
        activeSession = null;
        
        // Show summary
        if (response.session) {
          showSessionSummary(response.session);
        }
        
        updateUI();
      } else {
        showError('Failed to end focus session');
        stopBtn.disabled = false;
        stopBtn.textContent = '⏹️ End Session';
      }
    };
  }

  // Open dashboard
  const viewDashboardLink = document.getElementById('viewDashboardLink');
  if (viewDashboardLink) {
    viewDashboardLink.onclick = (e) => {
      e.preventDefault();
      chrome.tabs.create({ url: 'http://localhost:8080/' });
    };
  }

  // Edit blocked sites
  const editBlockedBtn = document.getElementById('edit-blocked');
  const editModal = document.getElementById('edit-modal');
  const closeModal = document.getElementById('close-modal');
  const saveBlockedBtn = document.getElementById('save-blocked');

  if (editBlockedBtn && editModal) {
    editBlockedBtn.onclick = () => {
      editModal.style.display = 'flex';
      loadBlockedSitesList();
    };
  }

  if (closeModal && editModal) {
    closeModal.onclick = () => {
      editModal.style.display = 'none';
    };
  }

  if (saveBlockedBtn) {
    saveBlockedBtn.onclick = async () => {
      await saveBlockedSites();
      if (editModal) editModal.style.display = 'none';
    };
  }

  // Add new site
  const addSiteBtn = document.getElementById('add-site-btn');
  const newSiteInput = document.getElementById('new-site-input');

  if (addSiteBtn && newSiteInput) {
    addSiteBtn.onclick = () => {
      const site = newSiteInput.value.trim();
      if (site) {
        addBlockedSite(site);
        newSiteInput.value = '';
      }
    };

    newSiteInput.onkeypress = (e) => {
      if (e.key === 'Enter') {
        addSiteBtn.click();
      }
    };
  }
}

// Load blocked sites list in modal
async function loadBlockedSitesList() {
  const editableList = document.getElementById('editable-list');
  if (!editableList) return;

  const response = await chrome.runtime.sendMessage({ type: 'GET_BLOCKED_SITES' });
  const sites = response?.sites || ['facebook.com', 'twitter.com', 'youtube.com'];

  editableList.innerHTML = sites.map(site => `
    <li>
      <span>${site}</span>
      <button class="remove-btn" data-site="${site}">Remove</button>
    </li>
  `).join('');

  // Add remove listeners
  editableList.querySelectorAll('.remove-btn').forEach(btn => {
    btn.onclick = () => {
      const site = btn.getAttribute('data-site');
      btn.parentElement.remove();
    };
  });
}

function addBlockedSite(site) {
  const editableList = document.getElementById('editable-list');
  if (!editableList) return;

  const li = document.createElement('li');
  li.innerHTML = `
    <span>${site}</span>
    <button class="remove-btn" data-site="${site}">Remove</button>
  `;

  editableList.appendChild(li);

  li.querySelector('.remove-btn').onclick = () => {
    li.remove();
  };
}

async function saveBlockedSites() {
  const editableList = document.getElementById('editable-list');
  if (!editableList) return;

  const sites = Array.from(editableList.querySelectorAll('li span'))
    .map(span => span.textContent.trim());

  await chrome.runtime.sendMessage({
    type: 'UPDATE_BLOCKED_SITES',
    sites: sites
  });

  // Update UI
  const blockedList = document.getElementById('blocked-list');
  if (blockedList) {
    blockedList.innerHTML = sites.slice(0, 3).map(site => 
      `<span class="blocked-chip">${site}</span>`
    ).join('') + (sites.length > 3 ? `<span class="blocked-chip">+${sites.length - 3} more</span>` : '');
  }

  showSuccess('Blocked sites updated!');
}

// Show session summary
function showSessionSummary(session) {
  const minutes = Math.floor(session.duration / 60);
  const seconds = session.duration % 60;
  
  const message = 
    `🎉 Focus Session Complete!\n\n` +
    `⏱️ Duration: ${minutes}m ${seconds}s\n` +
    `🎯 Focus Score: ${session.focusScore}%\n` +
    `🚫 Distractions Blocked: ${session.distractionCount}\n` +
    `👀 Tab Switches: ${session.tabSwitches}\n\n` +
    `Session saved! Check the dashboard for detailed analytics.`;
  
  alert(message);
  showSuccess('Session completed! 🎉');
}

// ============================================
// UPDATE UI
// ============================================
function updateUI() {
  if (!focusState) return;
  
  const startBtn = document.getElementById('startBtn');
  const stopBtn = document.getElementById('stopBtn');
  const timerDisplay = document.getElementById('timerDisplay');
  const strictModeCheckbox = document.getElementById('strictModeCheckbox');
  
  if (focusState.active) {
    // Show stop button
    if (startBtn) startBtn.style.display = 'none';
    if (stopBtn) {
      stopBtn.style.display = 'block';
      stopBtn.disabled = false;
      stopBtn.textContent = '⏹️ End Session';
    }
    if (strictModeCheckbox) strictModeCheckbox.disabled = true;
    
    // Update timer
    updateTimerDisplay();
  } else {
    // Show start button
    if (startBtn) {
      startBtn.style.display = 'block';
      startBtn.disabled = false;
      startBtn.textContent = '▶️ Start Focus Session';
    }
    if (stopBtn) stopBtn.style.display = 'none';
    if (strictModeCheckbox) strictModeCheckbox.disabled = false;
    if (timerDisplay) timerDisplay.textContent = '00:00';
  }
  
  // Update stats
  const resistedCount = document.getElementById('resisted-count');
  const timeSaved = document.getElementById('time-saved');
  
  if (resistedCount) {
    resistedCount.textContent = activeSession?.distractionCount || 0;
  }
  
  if (timeSaved) {
    timeSaved.textContent = activeSession?.tabSwitches || 0;
  }
}

// Update timer display
function updateTimerDisplay() {
  const timerDisplay = document.getElementById('timerDisplay');
  if (!timerDisplay || !focusState.startTime) return;
  
  const elapsed = Math.floor((Date.now() - focusState.startTime) / 1000);
  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;
  
  timerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

// Start auto-update interval
function startAutoUpdate() {
  if (updateInterval) {
    clearInterval(updateInterval);
  }
  
  updateInterval = setInterval(async () => {
    if (focusState?.active && isExtensionValid()) {
      await loadActiveSession();
      updateUI();
    }
  }, 2000); // Update every 2 seconds
}

// Session controls check
const sessionControls = document.querySelector('.session-controls');
if (sessionControls) {
  console.log('✅ Session controls found');
} else {
  console.log('❌ Session controls not found');
}