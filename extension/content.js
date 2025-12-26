// Focus Guardian Content Script - FIXED VERSION
// Injects intervention overlay and tracks user behavior

// Prevent duplicate initialization
if (window.focusGuardianInitialized) {
  console.log('Focus Guardian already initialized');
} else {
  window.focusGuardianInitialized = true;
  initFocusGuardian();
}

function initFocusGuardian() {
  let interventionOverlay = null;
  let timeOnPage = 0;
  let pageStartTime = Date.now();
  let timeTrackingInterval = null;
  let interventionActive = false; // Track if intervention is shown
  let countdownInterval = null; // Track countdown timer

  // Check if extension context is valid
  function isExtensionValid() {
    try {
      return chrome.runtime?.id !== undefined;
    } catch {
      return false;
    }
  }

  // Safe message sending with retry
  async function sendMessageSafely(message, maxRetries = 2) {
    if (!isExtensionValid()) {
      console.log('Extension context invalid, cannot send message');
      return null;
    }

    for (let i = 0; i < maxRetries; i++) {
      try {
        return await chrome.runtime.sendMessage(message);
      } catch (error) {
        if (error.message?.includes('Extension context invalidated')) {
          console.log('Extension was reloaded');
          cleanup();
          return null;
        }
        
        // Retry on connection errors
        if (i < maxRetries - 1 && error.message?.includes('Could not establish connection')) {
          await new Promise(resolve => setTimeout(resolve, 100));
          continue;
        }
        
        console.error('Message error:', error);
        return null;
      }
    }
    return null;
  }

  // Cleanup function
  function cleanup() {
    removeInterventionOverlay();
    if (timeTrackingInterval) {
      clearInterval(timeTrackingInterval);
      timeTrackingInterval = null;
    }
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
    interventionActive = false;
  }

  // Create intervention overlay - FIXED to prevent duplicates
  function createInterventionOverlay(data) {
    // CRITICAL: Prevent duplicate overlays
    if (interventionActive) {
      console.log('⚠️ Intervention already active, ignoring duplicate');
      return;
    }
    
    interventionActive = true;
    
    // Remove existing overlay if any
    removeInterventionOverlay();
    
    const { hostname, strategy, stats, focusModeActive, currentStreak } = data;
    
    interventionOverlay = document.createElement('div');
    interventionOverlay.id = 'focus-guardian-overlay';
    interventionOverlay.className = 'focus-guardian-overlay';
    
    interventionOverlay.innerHTML = `
      <div class="focus-guardian-modal">
        <div class="focus-guardian-header">
          <div class="focus-guardian-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <path d="M12 6v6l4 2"/>
            </svg>
          </div>
          <h1>Moment of Intention</h1>
          <p class="focus-guardian-site">${hostname}</p>
        </div>
        
        <div class="focus-guardian-content">
          <div class="focus-guardian-message">
            <p>${strategy.message}</p>
          </div>
          
          <div class="focus-guardian-stats">
            ${stats.todayVisits > 0 ? `
              <div class="focus-guardian-stat">
                <span class="stat-value">${stats.todayVisits}</span>
                <span class="stat-label">visits today</span>
              </div>
            ` : ''}
            ${stats.todayTime > 0 ? `
              <div class="focus-guardian-stat">
                <span class="stat-value">${Math.round(stats.todayTime / 60000)}m</span>
                <span class="stat-label">spent today</span>
              </div>
            ` : ''}
            ${currentStreak > 0 ? `
              <div class="focus-guardian-stat streak">
                <span class="stat-value">🔥 ${currentStreak}</span>
                <span class="stat-label">streak</span>
              </div>
            ` : ''}
          </div>
          
          ${strategy.showBreathingExercise ? `
            <div class="focus-guardian-breathing">
              <p>Take a breath while you decide</p>
              <div class="breathing-circle"></div>
            </div>
          ` : ''}
          
          <div class="focus-guardian-countdown">
            <div class="countdown-ring">
              <svg viewBox="0 0 100 100">
                <circle class="countdown-bg" cx="50" cy="50" r="45"/>
                <circle class="countdown-progress" cx="50" cy="50" r="45" 
                  style="stroke-dasharray: 283; stroke-dashoffset: 0"/>
              </svg>
              <span class="countdown-number">${strategy.delay}</span>
            </div>
          </div>
        </div>
        
        <div class="focus-guardian-actions">
          <button class="focus-guardian-btn primary" id="focus-guardian-resist" disabled>
            Continue Focus
          </button>
          <button class="focus-guardian-btn secondary" id="focus-guardian-proceed" disabled>
            Proceed Anyway
          </button>
          <button class="focus-guardian-btn ghost" id="focus-guardian-cancel">
            Go Back
          </button>
        </div>
        
        <div class="focus-guardian-footer">
          ${focusModeActive ? '<span class="focus-badge">Focus Mode Active</span>' : ''}
          <a href="#" class="focus-guardian-link" id="focus-guardian-why">Why am I seeing this?</a>
        </div>
      </div>
    `;
    
    // Inject at document end to ensure page is ready
    const appendOverlay = () => {
      if (document.body) {
        document.body.appendChild(interventionOverlay);
        setupInterventionHandlers(strategy, hostname, stats);
      } else {
        setTimeout(appendOverlay, 50);
      }
    };
    
    appendOverlay();
    
    console.log('✅ Intervention overlay created');
  }

  // Setup intervention handlers (separated for clarity)
  function setupInterventionHandlers(strategy, hostname, stats) {
    if (!interventionOverlay) return;
    
    // Prevent scrolling on the page
    if (document.body) {
      document.body.style.overflow = 'hidden';
    }
    
    // Get elements
    const countdownNumber = interventionOverlay.querySelector('.countdown-number');
    const countdownProgress = interventionOverlay.querySelector('.countdown-progress');
    const resistBtn = interventionOverlay.querySelector('#focus-guardian-resist');
    const proceedBtn = interventionOverlay.querySelector('#focus-guardian-proceed');
    const cancelBtn = interventionOverlay.querySelector('#focus-guardian-cancel');
    const whyLink = interventionOverlay.querySelector('#focus-guardian-why');
    
    if (!countdownNumber || !countdownProgress) {
      console.error('Countdown elements not found');
      return;
    }
    
    const circumference = 2 * Math.PI * 45;
    let startTime = Date.now();
    
    // Clear any existing countdown
    if (countdownInterval) {
      clearInterval(countdownInterval);
    }
    
    // Setup countdown
    countdownInterval = setInterval(() => {
      const elapsed = (Date.now() - startTime) / 1000;
      const remaining = Math.max(0, strategy.delay - elapsed);
      
      countdownNumber.textContent = Math.ceil(remaining);
      const progress = (elapsed / strategy.delay) * circumference;
      countdownProgress.style.strokeDashoffset = progress;
      
      if (remaining <= 0) {
        clearInterval(countdownInterval);
        countdownInterval = null;
        
        if (resistBtn) {
          resistBtn.disabled = false;
          resistBtn.classList.add('enabled');
        }
        if (proceedBtn) {
          proceedBtn.disabled = false;
          proceedBtn.classList.add('enabled');
        }
      }
    }, 50);
    
    // Button handlers
    if (resistBtn) {
      resistBtn.addEventListener('click', () => {
        if (countdownInterval) {
          clearInterval(countdownInterval);
          countdownInterval = null;
        }
        sendInterventionResult('resisted', strategy.delay);
        removeInterventionOverlay();
        window.history.back();
      });
    }
    
    if (proceedBtn) {
      proceedBtn.addEventListener('click', () => {
        if (countdownInterval) {
          clearInterval(countdownInterval);
          countdownInterval = null;
        }
        sendInterventionResult('proceeded', strategy.delay);
        removeInterventionOverlay();
        // Allow page to load
      });
    }
    
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        if (countdownInterval) {
          clearInterval(countdownInterval);
          countdownInterval = null;
        }
        sendInterventionResult('cancelled', 0);
        removeInterventionOverlay();
        window.history.back();
      });
    }
    
    if (whyLink) {
      whyLink.addEventListener('click', (e) => {
        e.preventDefault();
        showWhyModal(hostname, stats);
      });
    }
    
    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeydown);
  }

  function handleKeydown(e) {
    if (!interventionOverlay) return;
    
    if (e.key === 'Escape') {
      if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
      }
      sendInterventionResult('cancelled', 0);
      removeInterventionOverlay();
      window.history.back();
    }
  }

  function removeInterventionOverlay() {
    // Clear countdown timer
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
    
    // Remove overlay
    if (interventionOverlay && interventionOverlay.parentNode) {
      interventionOverlay.remove();
    }
    interventionOverlay = null;
    interventionActive = false;
    
    // Restore scrolling
    if (document.body) {
      document.body.style.overflow = '';
    }
    
    // Remove event listener
    document.removeEventListener('keydown', handleKeydown);
    
    // Notify background that intervention is closed
    sendMessageSafely({ type: 'INTERVENTION_CLOSED' });
    
    console.log('✅ Intervention overlay removed');
  }

  function sendInterventionResult(outcome, duration) {
    const hostname = window.location.hostname;
    
    console.log(`📊 Intervention result: ${outcome}`);
    
    sendMessageSafely({
      type: 'INTERVENTION_RESULT',
      data: {
        hostname,
        outcome,
        duration,
        url: window.location.href,
        timestamp: Date.now()
      }
    });
  }

  function showWhyModal(hostname, stats) {
    if (!interventionOverlay) return;
    
    const modal = document.createElement('div');
    modal.className = 'focus-guardian-why-modal';
    modal.innerHTML = `
      <div class="why-modal-content">
        <h3>Why This Intervention?</h3>
        <p>Focus Guardian detected that <strong>${hostname}</strong> is on your list of distracting sites.</p>
        
        <div class="why-stats">
          <h4>Your Pattern Today</h4>
          <ul>
            <li>Visits: ${stats.todayVisits}</li>
            <li>Time spent: ${Math.round(stats.todayTime / 60000)} minutes</li>
            <li>Interventions: ${stats.last24hInterventions}</li>
          </ul>
        </div>
        
        <p class="why-tip">This brief pause helps you make intentional choices about your attention.</p>
        
        <button class="focus-guardian-btn secondary" id="close-why-modal">Got it</button>
      </div>
    `;
    
    interventionOverlay.appendChild(modal);
    
    const closeBtn = modal.querySelector('#close-why-modal');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        modal.remove();
      });
    }
  }

  // Track time on page
  function trackTimeOnPage() {
    if (timeTrackingInterval) {
      clearInterval(timeTrackingInterval);
    }
    
    timeTrackingInterval = setInterval(() => {
      if (!isExtensionValid()) {
        clearInterval(timeTrackingInterval);
        timeTrackingInterval = null;
        return;
      }

      if (document.visibilityState === 'visible' && !interventionActive) {
        timeOnPage += 1000;
        
        // Report time every 30 seconds
        if (timeOnPage % 30000 === 0) {
          sendMessageSafely({
            type: 'TRACK_TIME',
            hostname: window.location.hostname,
            duration: 30000
          });
        }
      }
    }, 1000);
  }

  // Listen for messages from background script
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!isExtensionValid()) {
      return false;
    }

    try {
      switch (message.type) {
        case 'PING':
          // Respond to ping to confirm script is injected
          sendResponse({ pong: true });
          break;
          
        case 'SHOW_INTERVENTION':
          createInterventionOverlay(message.data);
          sendResponse({ success: true });
          break;
          
        case 'REMOVE_INTERVENTION':
          removeInterventionOverlay();
          sendResponse({ success: true });
          break;
          
        case 'GET_PAGE_TIME':
          sendResponse({ timeOnPage });
          break;
          
        default:
          sendResponse({ success: false, error: 'Unknown message type' });
      }
    } catch (error) {
      console.error('Error handling message:', error);
      sendResponse({ success: false, error: error.message });
    }
    
    return true; // Keep channel open for async
  });

  // Initialize time tracking when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      if (!interventionActive) {
        trackTimeOnPage();
      }
    });
  } else {
    if (!interventionActive) {
      trackTimeOnPage();
    }
  }

  console.log('✅ Focus Guardian content script initialized');
}