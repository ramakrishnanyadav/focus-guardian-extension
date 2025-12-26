// background.js - UNIFIED Firebase Google Auth

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCOD3WN_6kJZpObcEdp_3zxBqX7JqrviCs",
  authDomain: "focus-flame.firebaseapp.com",
  projectId: "focus-flame"
};

console.log('🔥 Focus Guardian started');

// ============================================
// STATE
// ============================================
let currentUserId = null;
let currentUserEmail = null;
let idToken = null;
let focusMode = {
  active: false,
  startTime: null,
  strictMode: false
};

let activeSessionData = null;
let tabTracking = {
  currentTab: null,
  lastSwitchTime: null
};

const DEFAULT_BLOCKED_SITES = [
  'facebook.com',
  'twitter.com',
  'x.com',
  'instagram.com',
  'tiktok.com',
  'reddit.com',
  'youtube.com',
  'netflix.com',
  'twitch.tv'
];

let blockedSites = [...DEFAULT_BLOCKED_SITES];
const activeInterventions = new Set();

let userSettings = {
  strictMode: false,
  interventionDelay: 5,
  showBreathingExercise: true,
  notificationsEnabled: true
};

// ============================================
// FIREBASE REST API HELPERS
// ============================================
async function callFirestoreREST(path, method = 'GET', data = null, options = {}) {
  if (!idToken) {
    throw new Error('Not authenticated');
  }

  const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents/${path}`;
  
  const fetchOptions = {
    method,
    headers: {
      'Authorization': `Bearer ${idToken}`,
      'Content-Type': 'application/json'
    }
  };

  if (data && (method === 'POST' || method === 'PATCH')) {
    fetchOptions.body = JSON.stringify(data);
  }

  const response = await fetch(url, fetchOptions);
  
  if (!response.ok) {
    // 404 is expected for non-existent documents - don't log as error
    if (response.status === 404) {
      if (!options.silent404) {
        console.log(`ℹ️ Document not found: ${path.split('/').slice(-2).join('/')}`);
      }
      return null;
    }
    
    // Other errors are actually problems
    const error = await response.text();
    console.error('❌ Firestore error:', error);
    throw new Error(`Firestore error: ${response.status}`);
  }

  if (method === 'DELETE') {
    return { success: true };
  }

  return response.json();
}

function firestoreDocToObject(doc) {
  if (!doc || !doc.fields) return null;
  
  const obj = {};
  for (const [key, value] of Object.entries(doc.fields)) {
    if (value.stringValue !== undefined) obj[key] = value.stringValue;
    else if (value.integerValue !== undefined) obj[key] = parseInt(value.integerValue);
    else if (value.doubleValue !== undefined) obj[key] = value.doubleValue;
    else if (value.booleanValue !== undefined) obj[key] = value.booleanValue;
    else if (value.timestampValue) obj[key] = new Date(value.timestampValue).getTime();
    else if (value.arrayValue && value.arrayValue.values) {
      obj[key] = value.arrayValue.values.map(v => v.stringValue || v.integerValue || v.doubleValue || v.booleanValue);
    }
  }
  return obj;
}

function objectToFirestoreDoc(obj) {
  const fields = {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') fields[key] = { stringValue: value };
    else if (typeof value === 'number') {
      if (Number.isInteger(value)) fields[key] = { integerValue: value.toString() };
      else fields[key] = { doubleValue: value };
    }
    else if (typeof value === 'boolean') fields[key] = { booleanValue: value };
    else if (value instanceof Date || typeof value === 'number') {
      fields[key] = { timestampValue: new Date(value).toISOString() };
    }
    else if (Array.isArray(value)) {
      fields[key] = { 
        arrayValue: { 
          values: value.map(v => {
            if (typeof v === 'string') return { stringValue: v };
            if (typeof v === 'number') return { integerValue: v.toString() };
            if (typeof v === 'boolean') return { booleanValue: v };
            return { stringValue: String(v) };
          })
        } 
      };
    }
  }
  return { fields };
}

// ============================================
// AUTHENTICATION - Unified Firebase Google Auth
// ============================================
async function signInWithGoogle(accessToken) {
  try {
    console.log('🔐 Signing in with Google (Unified Auth)...');
    
    // Exchange Chrome identity token for Firebase ID token
    // This uses Firebase's signInWithCredential equivalent via REST API
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${FIREBASE_CONFIG.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postBody: `access_token=${accessToken}&providerId=google.com`,
          requestUri: 'http://localhost',
          returnIdpCredential: true,
          returnSecureToken: true
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Firebase auth error:', data);
      throw new Error(data.error?.message || 'Failed to sign in with Google');
    }

    console.log('✅ Firebase Google Auth successful');

    // These IDs will now match between extension and website!
    currentUserId = data.localId;
    currentUserEmail = data.email;
    idToken = data.idToken;

    // Store auth session
    await chrome.storage.local.set({
      firebaseUserId: currentUserId,
      userEmail: currentUserEmail,
      userName: data.displayName || data.fullName,
      userPicture: data.photoUrl,
      idToken: idToken,
      refreshToken: data.refreshToken,
      tokenExpiry: Date.now() + (parseInt(data.expiresIn) * 1000)
    });

    // Update user profile in Firestore
    try {
      const userProfilePath = `users/${currentUserId}`;
      const profileData = objectToFirestoreDoc({
        email: currentUserEmail,
        name: data.displayName || data.fullName,
        photoURL: data.photoUrl,
        lastLoginAt: Date.now(),
        lastLoginSource: 'extension'
      });
      
      await callFirestoreREST(userProfilePath, 'PATCH', profileData);
      console.log('✅ User profile synced');
    } catch (error) {
      console.log('ℹ️ Profile sync skipped:', error.message);
    }

    chrome.action.setBadgeText({ text: '✓' });
    chrome.action.setBadgeBackgroundColor({ color: '#22c55e' });

    await loadSettings();
    startSessionListener();

    return { success: true, userId: currentUserId, email: currentUserEmail };
  } catch (error) {
    console.error('❌ Sign in error:', error);
    return { success: false, error: error.message };
  }
}

async function refreshAuthToken() {
  try {
    const stored = await chrome.storage.local.get(['refreshToken']);
    
    if (!stored.refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await fetch(
      `https://securetoken.googleapis.com/v1/token?key=${FIREBASE_CONFIG.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grant_type: 'refresh_token',
          refresh_token: stored.refreshToken
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error('Token refresh failed');
    }

    idToken = data.id_token;
    currentUserId = data.user_id;

    await chrome.storage.local.set({
      idToken: idToken,
      tokenExpiry: Date.now() + (parseInt(data.expires_in) * 1000)
    });

    console.log('✅ Auth token refreshed');
    return true;
  } catch (error) {
    console.error('❌ Token refresh failed:', error);
    await signOut();
    return false;
  }
}

async function signOut() {
  currentUserId = null;
  currentUserEmail = null;
  idToken = null;
  
  await chrome.storage.local.remove([
    'firebaseUserId',
    'userEmail',
    'userName',
    'userPicture',
    'idToken',
    'refreshToken',
    'tokenExpiry'
  ]);
  
  if (sessionListenerInterval) {
    clearInterval(sessionListenerInterval);
    sessionListenerInterval = null;
  }
  
  chrome.action.setBadgeText({ text: '!' });
  chrome.action.setBadgeBackgroundColor({ color: '#ef4444' });
  
  console.log('✅ Signed out');
}

// Restore session on startup
chrome.runtime.onStartup.addListener(async () => {
  await restoreSession();
});

chrome.runtime.onInstalled.addListener(async () => {
  await restoreSession();
});

restoreSession();

async function restoreSession() {
  try {
    const stored = await chrome.storage.local.get([
      'firebaseUserId',
      'userEmail',
      'idToken',
      'tokenExpiry'
    ]);
    
    console.log('🔍 Checking stored session...');
    
    if (stored.firebaseUserId && stored.idToken) {
      // Check if token is expired
      if (stored.tokenExpiry && stored.tokenExpiry < Date.now()) {
        console.log('🔄 Token expired, refreshing...');
        const refreshed = await refreshAuthToken();
        if (!refreshed) {
          console.log('❌ Could not refresh token');
          return;
        }
      }

      currentUserId = stored.firebaseUserId;
      currentUserEmail = stored.userEmail;
      idToken = stored.idToken;
      
      console.log('✅ Session restored:', currentUserEmail);
      chrome.action.setBadgeText({ text: '✓' });
      chrome.action.setBadgeBackgroundColor({ color: '#22c55e' });
      
      await loadSettings();
      startSessionListener();
    } else {
      console.log('❌ No valid session');
      chrome.action.setBadgeText({ text: '!' });
      chrome.action.setBadgeBackgroundColor({ color: '#ef4444' });
    }
  } catch (error) {
    console.error('❌ Error restoring session:', error);
  }
}

// ============================================
// SESSION LISTENER
// ============================================
let sessionListenerInterval = null;

function startSessionListener() {
  if (sessionListenerInterval) {
    clearInterval(sessionListenerInterval);
  }

  sessionListenerInterval = setInterval(async () => {
    if (!currentUserId || !idToken) {
      clearInterval(sessionListenerInterval);
      sessionListenerInterval = null;
      return;
    }

    try {
      const path = `users/${currentUserId}/activeSession/current`;
      const doc = await callFirestoreREST(path, 'GET', null, { silent404: true });
      
      if (doc && doc.fields) {
        activeSessionData = firestoreDocToObject(doc);
        
        // Sync session started from website OR extension
        if (!focusMode.active) {
          focusMode.active = true;
          focusMode.startTime = activeSessionData.startedAt;
          focusMode.strictMode = activeSessionData.strictMode || false;
          
          chrome.action.setBadgeText({ text: '🔥' });
          chrome.action.setBadgeBackgroundColor({ color: '#f59e0b' });
          
          if (focusMode.strictMode) {
            startStrictModeTracking();
          }
          
          console.log('✅ Session synced from', activeSessionData.source || 'unknown');
        }
      } else {
        // No active session found
        if (focusMode.active) {
          console.log('⚠️ Session ended remotely');
          focusMode = { active: false, startTime: null, strictMode: false };
          chrome.action.setBadgeText({ text: '✓' });
          chrome.action.setBadgeBackgroundColor({ color: '#22c55e' });
        }
        activeSessionData = null;
      }
    } catch (error) {
      console.error('❌ Error polling session:', error);
    }
  }, 3000);
}

// ============================================
// LOAD SETTINGS
// ============================================
async function loadSettings() {
  if (!currentUserId) return;

  try {
    const path = `users/${currentUserId}/settings/preferences`;
    const doc = await callFirestoreREST(path, 'GET', null, { silent404: true });
    
    if (doc && doc.fields) {
      const settings = firestoreDocToObject(doc);
      if (settings.blockedSites && Array.isArray(settings.blockedSites)) {
        blockedSites = settings.blockedSites;
      }
      userSettings = { ...userSettings, ...settings };
      console.log('✅ Settings loaded from Firestore');
    } else {
      console.log('ℹ️ No saved settings found - using defaults');
    }
  } catch (error) {
    console.log('⚠️ Could not load settings:', error.message);
  }
}

// ============================================
// FOCUS SESSION
// ============================================
async function startFocusSession(strictMode = false) {
  if (!currentUserId) {
    return { success: false, error: 'not_authenticated' };
  }

  try {
    const now = Date.now();
    const path = `users/${currentUserId}/activeSession/current`;
    
    const sessionData = objectToFirestoreDoc({
      startedAt: now,
      mode: 'focus',
      source: 'extension',
      status: 'active',
      strictMode: strictMode,
      distractionCount: 0,
      tabSwitches: 0,
      totalDistractionTime: 0
    });

    await callFirestoreREST(path, 'PATCH', sessionData);

    focusMode = {
      active: true,
      startTime: now,
      strictMode: strictMode
    };
    
    activeSessionData = {
      startedAt: now,
      mode: 'focus',
      source: 'extension',
      status: 'active',
      strictMode: strictMode,
      distractionCount: 0,
      tabSwitches: 0,
      totalDistractionTime: 0
    };

    chrome.action.setBadgeText({ text: '🔥' });
    chrome.action.setBadgeBackgroundColor({ color: '#f59e0b' });

    if (strictMode) {
      startStrictModeTracking();
    }

    console.log('✅ Focus session started');
    return { success: true };
  } catch (error) {
    console.error('❌ Error starting session:', error);
    return { success: false, error: error.message };
  }
}

async function endFocusSession() {
  if (!currentUserId || !focusMode.active) {
    return { success: false, session: null };
  }

  try {
    const now = Date.now();
    const duration = Math.floor((now - focusMode.startTime) / 1000);

    const path = `users/${currentUserId}/activeSession/current`;
    let sessionData = activeSessionData;
    
    // Try to get latest session data from Firestore
    try {
      const doc = await callFirestoreREST(path, 'GET', null, { silent404: true });
      if (doc && doc.fields) {
        sessionData = firestoreDocToObject(doc);
        console.log('📊 Latest session data from Firestore:', {
          distractionCount: sessionData.distractionCount,
          tabSwitches: sessionData.tabSwitches,
          totalDistractionTime: sessionData.totalDistractionTime
        });
      } else {
        console.log('📊 Using local session data:', {
          distractionCount: activeSessionData?.distractionCount || 0,
          tabSwitches: activeSessionData?.tabSwitches || 0,
          totalDistractionTime: activeSessionData?.totalDistractionTime || 0
        });
      }
    } catch (error) {
      console.log('ℹ️ Using local session data');
    }

    const totalDistractionMs = sessionData?.totalDistractionTime || 0;
    const focusedTime = duration - (totalDistractionMs / 1000);
    const baseScore = focusedTime > 0 ? (focusedTime / duration) * 100 : 0;
    const distractionCount = sessionData?.distractionCount || 0;
    const tabSwitches = sessionData?.tabSwitches || 0;
    const penalty = (distractionCount + tabSwitches) * 5;
    const focusScore = Math.max(0, Math.min(100, Math.round(baseScore - penalty)));

    console.log('📊 Final session stats:', {
      duration: `${duration}s`,
      distractionCount,
      tabSwitches,
      focusScore
    });

    const completedSession = objectToFirestoreDoc({
      startedAt: focusMode.startTime,
      endedAt: now,
      duration,
      mode: 'focus',
      source: 'extension',
      strictMode: focusMode.strictMode,
      distractionCount,
      tabSwitches,
      totalDistractionTime: totalDistractionMs,
      focusScore,
      completed: true
    });

    const sessionsPath = `users/${currentUserId}/focusSessions`;
    await callFirestoreREST(sessionsPath, 'POST', completedSession);

    // Clean up active session
    try {
      await callFirestoreREST(path, 'DELETE');
    } catch (error) {
      console.log('ℹ️ Active session already deleted');
    }

    const returnSession = {
      startTime: focusMode.startTime,
      endTime: now,
      duration,
      focusScore,
      distractionCount,
      tabSwitches,
      strictMode: focusMode.strictMode
    };

    focusMode = { active: false, startTime: null, strictMode: false };
    activeSessionData = null;
    tabTracking = { currentTab: null, lastSwitchTime: null };

    chrome.action.setBadgeText({ text: '✓' });
    chrome.action.setBadgeBackgroundColor({ color: '#22c55e' });

    console.log('✅ Session completed and saved');
    return { success: true, session: returnSession };
  } catch (error) {
    console.error('❌ Error ending session:', error);
    return { success: false, session: null, error: error.message };
  }
}

// ============================================
// STRICT MODE TRACKING
// ============================================
function startStrictModeTracking() {
  console.log('🔒 Strict mode enabled');
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]) {
      tabTracking.currentTab = tabs[0].id;
      tabTracking.lastSwitchTime = Date.now();
    }
  });
}

chrome.tabs.onActivated.addListener(async (activeInfo) => {
  if (!focusMode.active || !focusMode.strictMode || !currentUserId) return;

  const now = Date.now();

  if (tabTracking.currentTab !== null && tabTracking.currentTab !== activeInfo.tabId) {
    const timeAway = now - tabTracking.lastSwitchTime;

    try {
      const path = `users/${currentUserId}/activeSession/current`;
      const currentCount = activeSessionData?.tabSwitches || 0;
      const currentTime = activeSessionData?.totalDistractionTime || 0;
      
      const update = objectToFirestoreDoc({
        tabSwitches: currentCount + 1,
        totalDistractionTime: currentTime + timeAway
      });
      
      await callFirestoreREST(path, 'PATCH', update);
      
      if (activeSessionData) {
        activeSessionData.tabSwitches = currentCount + 1;
        activeSessionData.totalDistractionTime = currentTime + timeAway;
      }
      
      console.log(`⚠️ Tab switch: +${Math.round(timeAway/1000)}s`);
    } catch (error) {
      console.error('Failed to update tab switch:', error);
    }
  }

  tabTracking.currentTab = activeInfo.tabId;
  tabTracking.lastSwitchTime = now;
});

// ============================================
// SITE BLOCKING
// ============================================
function isBlockedSite(url) {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return blockedSites.some(site => hostname.includes(site.toLowerCase()));
  } catch {
    return false;
  }
}

chrome.webNavigation.onCommitted.addListener(async (details) => {
  if (details.frameId !== 0) return;
  if (!details.url.startsWith('http')) return;

  const url = details.url;
  if (!isBlockedSite(url)) return;

  const hostname = new URL(url).hostname;
  const tabId = details.tabId;

  if (activeInterventions.has(tabId)) return;

  console.log('🚫 Blocked site detected:', hostname);
  activeInterventions.add(tabId);

  // Update distraction count IMMEDIATELY if in focus mode
  let distractionCount = 0;
  if (focusMode.active && currentUserId) {
    try {
      const path = `users/${currentUserId}/activeSession/current`;
      
      // Get current count first
      const doc = await callFirestoreREST(path, 'GET', null, { silent404: true });
      const currentData = doc && doc.fields ? firestoreDocToObject(doc) : activeSessionData;
      const currentCount = currentData?.distractionCount || 0;
      distractionCount = currentCount + 1;
      
      // Update Firestore
      const update = objectToFirestoreDoc({
        distractionCount: distractionCount
      });
      
      await callFirestoreREST(path, 'PATCH', update);
      
      // Update local cache
      if (activeSessionData) {
        activeSessionData.distractionCount = distractionCount;
      }
      
      console.log(`📊 Distraction count updated: ${distractionCount}`);
    } catch (error) {
      console.error('❌ Failed to update distraction count:', error);
    }
  }

  await new Promise(resolve => setTimeout(resolve, 100));

  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content.js']
    });

    await chrome.scripting.insertCSS({
      target: { tabId },
      files: ['content.css']
    });

    await new Promise(resolve => setTimeout(resolve, 300));

    await chrome.tabs.sendMessage(tabId, {
      type: 'SHOW_INTERVENTION',
      data: {
        url,
        hostname,
        focusModeActive: focusMode.active,
        currentStreak: 0,
        distractionCount: distractionCount, // Pass the actual count
        strategy: {
          delay: userSettings.interventionDelay || 5,
          message: focusMode.active
            ? 'You\'re in Focus Mode. Stay on track!'
            : 'Take a moment to consider your intentions.',
          showBreathingExercise: userSettings.showBreathingExercise !== false
        },
        stats: {
          todayVisits: 0,
          todayTime: 0,
          last24hInterventions: 0
        }
      }
    });

    console.log('✅ Intervention shown');
  } catch (error) {
    console.error('❌ Failed to show intervention:', error);
    activeInterventions.delete(tabId);
  }
}, {
  url: [{ schemes: ['http', 'https'] }]
});

// ============================================
// MESSAGE HANDLERS
// ============================================
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('📩 Message received:', message.type);
  
  (async () => {
    try {
      switch (message.type) {
        case 'SIGN_IN_WITH_GOOGLE':
          console.log('🔐 Processing Google sign in...');
          const result = await signInWithGoogle(message.token);
          console.log('📤 Sign in result:', result);
          sendResponse(result);
          break;

        case 'SIGN_OUT':
          console.log('🚪 Processing sign out...');
          await signOut();
          sendResponse({ success: true });
          break;

        case 'GET_AUTH_STATE':
          const authState = {
            authenticated: !!currentUserId,
            userId: currentUserId,
            email: currentUserEmail
          };
          console.log('📤 Auth state:', authState);
          sendResponse(authState);
          break;

        case 'GET_FOCUS_STATE':
          const focusStateResponse = {
            active: focusMode.active,
            strictMode: focusMode.strictMode,
            startTime: focusMode.startTime,
            authenticated: !!currentUserId
          };
          console.log('📤 Focus state:', focusStateResponse);
          sendResponse(focusStateResponse);
          break;

        case 'GET_ACTIVE_SESSION':
          console.log('📤 Active session:', activeSessionData);
          sendResponse({ activeSession: activeSessionData });
          break;

        case 'START_FOCUS':
          console.log('▶️ Starting focus session...');
          const startResult = await startFocusSession(message.strictMode || false);
          console.log('📤 Start result:', startResult);
          sendResponse(startResult);
          break;

        case 'END_FOCUS':
          console.log('⏹️ Ending focus session...');
          const endResult = await endFocusSession();
          console.log('📤 End result:', endResult);
          sendResponse(endResult);
          break;

        case 'GET_BLOCKED_SITES':
          console.log('📤 Blocked sites:', blockedSites);
          sendResponse({ sites: blockedSites });
          break;

        case 'UPDATE_BLOCKED_SITES':
          blockedSites = message.sites;
          if (currentUserId) {
            try {
              const settingsRef = `users/${currentUserId}/settings/preferences`;
              const data = objectToFirestoreDoc({ blockedSites });
              await callFirestoreREST(settingsRef, 'PATCH', data);
              sendResponse({ success: true });
            } catch (error) {
              sendResponse({ success: false, error: error.message });
            }
          } else {
            await chrome.storage.local.set({ blockedSites });
            sendResponse({ success: true });
          }
          break;

        case 'GET_STATE':
          sendResponse({
            blockedSites,
            settings: userSettings,
            focusMode,
            authenticated: !!currentUserId
          });
          break;

        case 'UPDATE_SETTINGS':
          userSettings = { ...userSettings, ...message.settings };
          if (currentUserId) {
            try {
              const settingsRef = `users/${currentUserId}/settings/preferences`;
              const data = objectToFirestoreDoc(userSettings);
              await callFirestoreREST(settingsRef, 'PATCH', data);
              sendResponse({ success: true });
            } catch (error) {
              sendResponse({ success: false, error: error.message });
            }
          } else {
            await chrome.storage.local.set({ userSettings });
            sendResponse({ success: true });
          }
          break;

        case 'INTERVENTION_RESULT':
          console.log('Intervention result:', message.data.outcome);
          sendResponse({ success: true });
          break;

        case 'INTERVENTION_CLOSED':
          if (sender.tab) {
            activeInterventions.delete(sender.tab.id);
          }
          sendResponse({ success: true });
          break;

        default:
          console.warn('⚠️ Unknown message type:', message.type);
          sendResponse({ error: 'Unknown message type: ' + message.type });
      }
    } catch (error) {
      console.error('❌ Error handling message:', error);
      sendResponse({ error: error.message });
    }
  })();

  return true;
});

// ============================================
// CLEANUP
// ============================================
chrome.tabs.onRemoved.addListener((tabId) => {
  activeInterventions.delete(tabId);
});

console.log('✅ Background script fully loaded - Unified Auth Mode');