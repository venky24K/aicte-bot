document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('settings-form');
  const dateInput = document.getElementById('date');
  const timeInput = document.getElementById('time');
  const docsInput = document.getElementById('docs');
  const contactInput = document.getElementById('contact');
  const statusEl = document.getElementById('status');

  // Load existing settings
  chrome.storage.local.get([
    'aicte_interview_date',
    'aicte_interview_time',
    'aicte_interview_docs',
    'aicte_interview_contact'
  ], (items) => {
    if (items.aicte_interview_date) dateInput.value = items.aicte_interview_date;
    if (items.aicte_interview_time) timeInput.value = items.aicte_interview_time;
    else timeInput.value = "10:05"; // Default

    if (items.aicte_interview_docs) docsInput.value = items.aicte_interview_docs;
    else docsInput.value = "Resume";

    if (items.aicte_interview_contact) contactInput.value = items.aicte_interview_contact;
  });

  // Save settings
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    
    chrome.storage.local.set({
      aicte_interview_date: dateInput.value,
      aicte_interview_time: timeInput.value,
      aicte_interview_docs: docsInput.value,
      aicte_interview_contact: contactInput.value
    }, () => {
      // Update status to let user know options were saved.
      statusEl.style.display = 'block';
      setTimeout(() => {
        statusEl.style.display = 'none';
      }, 3000);
    });
  });
});
