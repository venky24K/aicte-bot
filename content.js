// AICTE Reject Bot Content Script

(function() {
  console.log("AICTE Bot: Content Script Initialized.");

  console.log("AICTE Bot: Content Script Initialized.");

  // 2. Helper to wait with random jitter
  const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms + Math.random() * 500));

  // 3. Main execution loop
  async function runBot() {
    console.log("AICTE Bot: Checking running state...");
    const state = await chrome.storage.local.get([
      'aicte_bot_running', 'aicte_bot_mode', 'aicte_interview_count',
      'aicte_interview_date', 'aicte_interview_time', 'aicte_interview_docs', 'aicte_interview_contact'
    ]);
    
    if (!state.aicte_bot_running) {
      console.log("AICTE Bot: Bot is NOT running.");
      return;
    }

    const mode = state.aicte_bot_mode || 'reject';
    const interviewCount = state.aicte_interview_count || 0;

    console.log(`AICTE Bot: Bot is ACTIVE. Mode: ${mode}. Interview Count: ${interviewCount}`);

    // HUMAN SPEED: Initial wait
    await wait(2000);

    if (mode === 'reject') {
      console.log("AICTE Bot: Entering Rejection flow...");
      await handleRejection();
    } else if (mode === 'interview') {
      console.log("AICTE Bot: Entering Interview flow...");
      await handleInterview(interviewCount, state);
    } else if (mode === 'shortlist') {
      console.log("AICTE Bot: Entering Shortlist flow...");
      await handleShortlist();
    }
  }

  async function goToNextPageOrStop() {
    const nextBtn = Array.from(document.querySelectorAll('a, button, li, span, .btn, div, i'))
        .find(el => {
           if (el.offsetParent === null) return false;
           
           const text = el.textContent.trim().toLowerCase();
           const title = (el.getAttribute('title') || '').trim().toLowerCase();
           const ariaLabel = (el.getAttribute('aria-label') || '').trim().toLowerCase();
           
           const isMatch = (text === '>' || text === '›' || text === 'next' || text === 'next page') ||
                           (title === 'next page' || title === 'next') ||
                           (ariaLabel === 'next page' || ariaLabel === 'next') ||
                           (el.classList && el.classList.contains('next'));
                           
           return isMatch;
        });
    
    if (nextBtn && !nextBtn.closest('.disabled') && !nextBtn.hasAttribute('disabled') && !nextBtn.classList.contains('disabled')) {
        console.log("AICTE Bot: Clicking next page...");
        nextBtn.click();
        await wait(3000);
        runBot();
    } else {
        console.log("AICTE Bot: Reached the last page or next button not found. Stopping bot.");
        chrome.storage.local.set({ aicte_bot_running: false });
    }
  }

  async function handleRejection() {
    const rejectButtons = Array.from(document.querySelectorAll('button, a, .btn, span, input'))
      .filter(el => {
        const text = (el.textContent || el.value || "").replace(/\s+/g, ' ').trim().toLowerCase();
        return text === 'reject' && el.offsetParent !== null;
      });

    if (rejectButtons.length === 0) {
      console.log("AICTE Bot: No more profiles to reject. Looking for next page...");
      await goToNextPageOrStop();
      return;
    }

    console.log("AICTE Bot: Clicking 'Reject'...");
    rejectButtons[0].click();
    await wait(3000);

    // Look for a confirmation button in case a modal opens
    const submitBtn = Array.from(document.querySelectorAll('button, a, input[type="submit"], input[type="button"], .btn-success, .btn-primary'))
      .find(btn => {
        if (btn.offsetParent === null) return false;
        const text = (btn.textContent || btn.value || "").trim().toLowerCase();
        return text === 'submit' || text === 'confirm' || text === 'yes' || text === 'ok';
      });

    if (submitBtn) {
      console.log("AICTE Bot: Clicking confirmation button...");
      submitBtn.click();
      await wait(3000);
    }
    
    // Continue processing (next profile or next page)
    runBot();
  }

  async function handleInterview(count, state) {
    const interviewButtons = Array.from(document.querySelectorAll('button, a, .btn, span'))
      .filter(el => el.textContent.trim().toLowerCase() === 'call for interview' && el.offsetParent !== null);

    if (interviewButtons.length === 0) {
      console.log("AICTE Bot: No more profiles for interview. Looking for next page...");
      await goToNextPageOrStop();
      return;
    }

    console.log("AICTE Bot: Clicking 'Call for Interview'...");
    interviewButtons[0].click();
    await wait(2000);

    // Fill the form
    try {
      // Helper to find input by label text
      const findFieldByLabel = (text) => {
        const labels = Array.from(document.querySelectorAll('label, b, strong, span'));
        const targetLabel = labels.find(l => l.textContent.toLowerCase().includes(text.toLowerCase()) && l.offsetParent !== null);
        if (targetLabel) {
          // Try to find the closest input/select/textarea
          let container = targetLabel.parentElement;
          for (let i = 0; i < 3; i++) {
            const field = container.querySelector('input, select, textarea');
            if (field) return field;
            container = container.parentElement;
          }
        }
        return null;
      };

      // 1. Date
      const dateInput = findFieldByLabel('date of interview') || document.querySelector('input[type="date"]');
      if (dateInput) {
        dateInput.value = state.aicte_interview_date || '2026-05-17';
        dateInput.dispatchEvent(new Event('input', { bubbles: true }));
        dateInput.dispatchEvent(new Event('change', { bubbles: true }));
      }

      // 2. Time (+3 mins for each)
      const startTimeStr = state.aicte_interview_time || '10:05';
      const [startHourStr, startMinStr] = startTimeStr.split(':');
      const startTime = new Date();
      startTime.setHours(parseInt(startHourStr, 10), parseInt(startMinStr, 10) + (count * 3), 0);
      const hoursStr = startTime.getHours().toString().padStart(2, '0');
      const minsStr = startTime.getMinutes().toString().padStart(2, '0');
      
      const timeInput = findFieldByLabel('time') || document.querySelector('input[type="time"]');
      if (timeInput) {
        // Try multiple formats as different browsers/sites handle this differently
        timeInput.value = `${hoursStr}:${minsStr}`;
        timeInput.dispatchEvent(new Event('input', { bubbles: true }));
        timeInput.dispatchEvent(new Event('change', { bubbles: true }));
        
        // Also try setting the AM/PM string if it's a text input
        const ampm = startTime.getHours() >= 12 ? 'PM' : 'AM';
        const displayHours = (startTime.getHours() % 12 || 12).toString().padStart(2, '0');
        const timeValue = `${displayHours}:${minsStr} ${ampm}`;
        if (timeInput.type === 'text') {
            timeInput.value = timeValue;
        }
      }

      // 3. Interview Type -> Telephonic
      console.log("AICTE Bot: Searching for Interview Type dropdown...");
      const typeSelect = findFieldByLabel('interview type') || document.querySelector('select[name*="type"]');
      
      if (typeSelect) {
        const option = Array.from(typeSelect.options || []).find(o => o.text.toLowerCase().includes('telephonic'));
        if (option) {
          typeSelect.value = option.value;
          typeSelect.dispatchEvent(new Event('input', { bubbles: true }));
          typeSelect.dispatchEvent(new Event('change', { bubbles: true }));
          console.log("AICTE Bot: Successfully selected 'Telephonic' via value.");
        } else {
          // If option not found in standard select, maybe it's a custom dropdown
          console.log("AICTE Bot: 'Telephonic' option not found in select. Checking for custom items...");
          const items = Array.from(document.querySelectorAll('li, div, a')).filter(el => el.textContent.trim().toLowerCase() === 'telephonic');
          if (items.length > 0) {
            items[0].click();
            console.log("AICTE Bot: Selected 'Telephonic' via custom element click.");
          }
        }
      } else {
        console.warn("AICTE Bot: Could not find Interview Type field.");
      }

      // 4. Documents Required -> Resume
      const docInput = findFieldByLabel('documents required');
      if (docInput) {
        docInput.value = state.aicte_interview_docs || 'Resume';
        docInput.dispatchEvent(new Event('input', { bubbles: true }));
        docInput.dispatchEvent(new Event('change', { bubbles: true }));
      }

      // 5. Contact Info
      const contactTextarea = findFieldByLabel('contact person info') || document.querySelector('textarea');
      if (contactTextarea) {
        contactTextarea.value = state.aicte_interview_contact || 'Venkatesh Konnipati, +91 81255 12073';
        contactTextarea.dispatchEvent(new Event('input', { bubbles: true }));
        contactTextarea.dispatchEvent(new Event('change', { bubbles: true }));
      }

      await wait(2000);

      // 6. Save Changes
      const saveBtn = Array.from(document.querySelectorAll('button, .btn'))
        .find(btn => btn.textContent.trim().toLowerCase().includes('save changes') && btn.offsetParent !== null);

      if (saveBtn) {
        const ampm = startTime.getHours() >= 12 ? 'PM' : 'AM';
        const displayHours = (startTime.getHours() % 12 || 12).toString().padStart(2, '0');
        const timeLog = `${displayHours}:${minsStr} ${ampm}`;
        console.log(`AICTE Bot: Saving interview #${count + 1} at ${timeLog}...`);
        
        // Save count BEFORE clicking save to prevent race condition if page navigates
        await new Promise(resolve => chrome.storage.local.set({ aicte_interview_count: count + 1 }, resolve));
        
        saveBtn.click();
        await wait(3000);
        
        runBot();
      }
    } catch (e) {
      console.error("AICTE Bot: Error filling interview form:", e);
      chrome.storage.local.set({ aicte_bot_running: false });
    }
  }

  async function handleShortlist() {
    const shortlistButtons = Array.from(document.querySelectorAll('button, a, .btn, span, input'))
      .filter(el => {
          const text = (el.textContent || el.value || "").replace(/\s+/g, ' ').trim().toLowerCase();
          return text.includes('shortlist applicant') && el.offsetParent !== null;
      });

    if (shortlistButtons.length === 0) {
      console.log("AICTE Bot: No more profiles to shortlist on this page. Looking for next page...");
      await goToNextPageOrStop();
      return;
    }

    console.log("AICTE Bot: Clicking 'Shortlist Applicant'...");
    shortlistButtons[0].click();
    await wait(3000);
    
    // Re-run the bot to process the next button on the same page
    runBot();
  }

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "startBot") {
      console.log("AICTE Bot: Received startBot message from popup.");
      runBot();
      sendResponse({ status: "started" });
    }
  });

  // Start the bot logic
  runBot();
})();
