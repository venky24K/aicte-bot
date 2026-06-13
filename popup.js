document.addEventListener('DOMContentLoaded', () => {
  const startBtn = document.getElementById('start-btn');
  const stopBtn = document.getElementById('stop-btn');
  const resetBtn = document.getElementById('reset-btn');
  const settingsBtn = document.getElementById('settings-btn');
  const statusBadge = document.getElementById('status-badge');
  const modeInputs = document.getElementsByName('bot-mode');

  // Check initial state
  chrome.storage.local.get(['aicte_bot_running', 'aicte_bot_mode'], (result) => {
    console.log("Popup: Initial state", result);
    if (result.aicte_bot_running) {
      updateUI(true);
    }
    if (result.aicte_bot_mode) {
      const input = document.querySelector(`input[name="bot-mode"][value="${result.aicte_bot_mode}"]`);
      if (input) input.checked = true;
    }
  });

  // Save mode immediately when radio button changes
  modeInputs.forEach(input => {
    input.addEventListener('change', (e) => {
      const newMode = e.target.value;
      console.log("Popup: Mode changed to", newMode);
      chrome.storage.local.set({ aicte_bot_mode: newMode });
    });
  });

  startBtn.addEventListener('click', () => {
    const selectedMode = document.querySelector('input[name="bot-mode"]:checked').value;
    console.log("Popup: Starting bot in mode", selectedMode);
    chrome.storage.local.set({ 
      aicte_bot_running: true,
      aicte_bot_mode: selectedMode 
    }, () => {
      updateUI(true);
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        chrome.tabs.sendMessage(tabs[0].id, { action: "startBot" });
      });
    });
  });

  stopBtn.addEventListener('click', () => {
    chrome.storage.local.set({ aicte_bot_running: false }, () => {
      updateUI(false);
    });
  });

  resetBtn.addEventListener('click', () => {
    chrome.storage.local.set({ aicte_interview_count: 0 }, () => {
      alert('Interview time counter has been reset.');
    });
  });

  settingsBtn.addEventListener('click', () => {
    if (chrome.runtime.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.open(chrome.runtime.getURL('options.html'));
    }
  });

  function updateUI(running) {
    if (running) {
      startBtn.disabled = true;
      stopBtn.disabled = false;
      statusBadge.textContent = 'Running';
      statusBadge.classList.add('running');
    } else {
      startBtn.disabled = false;
      stopBtn.disabled = true;
      statusBadge.textContent = 'Idle';
      statusBadge.classList.remove('running');
    }
  }
});
