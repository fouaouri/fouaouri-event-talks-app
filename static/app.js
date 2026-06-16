// static/app.js

document.addEventListener('DOMContentLoaded', () => {
  // Application State
  let allEntries = [];      // Raw entries from API
  let allUpdates = [];      // Parsed sub-updates (individual features/issues)
  let filteredUpdates = [];  // Current filtered list
  let selectedUpdateIds = new Set();
  
  let currentCategory = 'all';
  let searchQuery = '';

  // DOM Elements
  const refreshBtn = document.getElementById('refresh-btn');
  const refreshIcon = document.getElementById('refresh-icon');
  const statsBadgeCount = document.getElementById('update-count');
  const searchInput = document.getElementById('search-input');
  const filterTabs = document.querySelectorAll('.filter-tab');
  
  const loadingState = document.getElementById('loading-state');
  const emptyState = document.getElementById('empty-state');
  const cardsGrid = document.getElementById('cards-grid');
  
  const tweetDrawer = document.getElementById('tweet-drawer');
  const selectedCountSpan = document.getElementById('selected-count');
  const clearSelectionBtn = document.getElementById('clear-selection-btn');
  const tweetSelectedBtn = document.getElementById('tweet-selected-btn');
  
  // Modal Elements
  const tweetModal = document.getElementById('tweet-modal');
  const closeModalBtn = document.getElementById('close-modal-btn');
  const cancelTweetBtn = document.getElementById('cancel-tweet-btn');
  const confirmTweetBtn = document.getElementById('confirm-tweet-btn');
  const tweetTextarea = document.getElementById('tweet-textarea');
  const charCountSpan = document.getElementById('char-count');
  
  // Toast Elements
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toast-message');
  const toastIcon = document.getElementById('toast-icon');

  // Initialize Lucide icons
  lucide.createIcons();

  // Load Initial Data
  fetchReleaseNotes();

  // Event Listeners
  refreshBtn.addEventListener('click', fetchReleaseNotes);
  
  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value.toLowerCase();
    applyFilters();
  });

  filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      filterTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentCategory = tab.dataset.category;
      applyFilters();
    });
  });

  clearSelectionBtn.addEventListener('click', clearSelection);
  
  tweetSelectedBtn.addEventListener('click', openMultiTweetModal);

  // Modal close listeners
  closeModalBtn.addEventListener('click', closeTweetModal);
  cancelTweetBtn.addEventListener('click', closeTweetModal);
  tweetTextarea.addEventListener('input', updateCharCount);

  // Confirm Tweet opens Twitter Web Intent
  confirmTweetBtn.addEventListener('click', () => {
    const text = tweetTextarea.value;
    const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(tweetUrl, '_blank', 'noopener,noreferrer');
    closeTweetModal();
    showToast('Redirected to Twitter web intent!', 'info');
  });

  // Fetch Release Notes from Flask API
  async function fetchReleaseNotes() {
    // Start spinner
    refreshIcon.classList.add('spinning');
    refreshBtn.disabled = true;
    
    // Show loading, hide cards & empty state
    loadingState.classList.remove('hidden');
    cardsGrid.classList.add('hidden');
    emptyState.classList.add('hidden');
    
    // Clear selection
    clearSelection();

    try {
      const response = await fetch('/api/release-notes');
      const data = await response.json();
      
      if (data.success) {
        allEntries = data.entries;
        processReleaseNotes();
        showToast('Successfully updated feed!', 'success');
      } else {
        throw new Error(data.error || 'Failed to fetch release notes');
      }
    } catch (error) {
      console.error(error);
      showToast(error.message || 'Error fetching feed', 'error');
      emptyState.classList.remove('hidden');
      loadingState.classList.add('hidden');
    } finally {
      // Stop spinner
      refreshIcon.classList.remove('spinning');
      refreshBtn.disabled = false;
    }
  }

  // Parse HTML content to isolate individual H3 release notes
  function processReleaseNotes() {
    allUpdates = [];
    
    allEntries.forEach(entry => {
      const parsed = parseEntryUpdates(entry);
      allUpdates.push(...parsed);
    });

    statsBadgeCount.textContent = allUpdates.length;
    applyFilters();
  }

  function parseEntryUpdates(entry) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(entry.content, 'text/html');
    
    const updates = [];
    let currentUpdate = null;
    
    doc.body.childNodes.forEach(node => {
      if (node.nodeName === 'H3') {
        if (currentUpdate) {
          updates.push(currentUpdate);
        }
        currentUpdate = {
          id: `${entry.id}-${updates.length}`,
          date: entry.title,
          type: node.textContent.trim(), // e.g., Feature, Issue, Deprecation
          contentHtml: '',
          link: entry.link
        };
      } else if (currentUpdate) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          currentUpdate.contentHtml += node.outerHTML;
        } else if (node.nodeType === Node.TEXT_NODE) {
          currentUpdate.contentHtml += node.textContent;
        }
      }
    });
    
    if (currentUpdate) {
      updates.push(currentUpdate);
    }
    
    // Fallback if no H3 tags exist (treat whole entry as one 'Other' update)
    if (updates.length === 0 && entry.content.trim() !== '') {
      updates.push({
        id: `${entry.id}-0`,
        date: entry.title,
        type: 'Other',
        contentHtml: entry.content,
        link: entry.link
      });
    }
    
    return updates;
  }

  // Apply filters and rendering
  function applyFilters() {
    filteredUpdates = allUpdates.filter(update => {
      // Category check
      const matchesCategory = currentCategory === 'all' || update.type === currentCategory;
      
      // Search check
      const rawText = (update.type + ' ' + update.date + ' ' + stripHtml(update.contentHtml)).toLowerCase();
      const matchesSearch = rawText.includes(searchQuery);
      
      return matchesCategory && matchesSearch;
    });

    renderCards();
  }

  // Render cards grid
  function renderCards() {
    loadingState.classList.add('hidden');
    
    if (filteredUpdates.length === 0) {
      emptyState.classList.remove('hidden');
      cardsGrid.classList.add('hidden');
      return;
    }

    emptyState.classList.add('hidden');
    cardsGrid.classList.remove('hidden');
    cardsGrid.innerHTML = '';

    filteredUpdates.forEach(update => {
      const isSelected = selectedUpdateIds.has(update.id);
      
      // Determine badge class
      let badgeClass = 'badge-other';
      if (update.type === 'Feature') badgeClass = 'badge-feature';
      else if (update.type === 'Issue') badgeClass = 'badge-issue';
      else if (update.type === 'Deprecation') badgeClass = 'badge-deprecation';

      const card = document.createElement('div');
      card.className = `update-card glass-panel ${isSelected ? 'selected' : ''}`;
      card.dataset.id = update.id;
      
      card.innerHTML = `
        <!-- Checkbox select -->
        <label class="card-select-label">
          <input type="checkbox" class="card-checkbox" data-id="${update.id}" ${isSelected ? 'checked' : ''}>
          <div class="custom-checkbox">
            <i data-lucide="check" style="width: 14px; height: 14px;"></i>
          </div>
        </label>

        <!-- Card Body -->
        <div class="card-body-wrapper">
          <div class="card-meta">
            <span class="badge ${badgeClass}">${update.type}</span>
            <span class="update-date">${update.date}</span>
          </div>
          <div class="update-content">
            ${update.contentHtml}
          </div>
        </div>

        <!-- Card Footer -->
        <div class="card-footer">
          <a href="${update.link}" target="_blank" rel="noopener noreferrer" class="footer-link">
            <span>View details</span>
            <i data-lucide="external-link" style="width: 12px; height: 12px;"></i>
          </a>
          <button type="button" class="card-tweet-btn" data-id="${update.id}">
            <i data-lucide="twitter" style="width: 14px; height: 14px;"></i>
            <span>Tweet</span>
          </button>
        </div>
      `;

      // Card click toggles checkbox (excluding links or buttons clicks)
      card.addEventListener('click', (e) => {
        if (e.target.closest('a') || e.target.closest('button') || e.target.closest('.card-select-label')) {
          return;
        }
        const checkbox = card.querySelector('.card-checkbox');
        checkbox.checked = !checkbox.checked;
        handleCheckboxChange(checkbox);
      });

      // Checkbox event
      const checkbox = card.querySelector('.card-checkbox');
      checkbox.addEventListener('change', () => handleCheckboxChange(checkbox));

      // Tweet button click
      const tweetBtn = card.querySelector('.card-tweet-btn');
      tweetBtn.addEventListener('click', () => {
        openSingleTweetModal(update);
      });

      cardsGrid.appendChild(card);
    });

    lucide.createIcons();
  }

  // Handle single card checkbox change
  function handleCheckboxChange(checkbox) {
    const id = checkbox.dataset.id;
    const card = cardsGrid.querySelector(`.update-card[data-id="${id}"]`);
    
    if (checkbox.checked) {
      selectedUpdateIds.add(id);
      if (card) card.classList.add('selected');
    } else {
      selectedUpdateIds.delete(id);
      if (card) card.classList.remove('selected');
    }

    updateDrawerState();
  }

  // Bottom drawer state management
  function updateDrawerState() {
    const count = selectedUpdateIds.size;
    selectedCountSpan.textContent = count;
    
    if (count > 0) {
      tweetDrawer.classList.remove('hidden');
      // Timeout to trigger transition opacity
      setTimeout(() => tweetDrawer.classList.add('show'), 10);
    } else {
      tweetDrawer.classList.remove('show');
      // Hide completely after transition finishes
      setTimeout(() => {
        if (selectedUpdateIds.size === 0) {
          tweetDrawer.classList.add('hidden');
        }
      }, 400);
    }
  }

  // Clear all selections
  function clearSelection() {
    selectedUpdateIds.clear();
    const checkboxes = cardsGrid.querySelectorAll('.card-checkbox');
    checkboxes.forEach(cb => cb.checked = false);
    
    const cards = cardsGrid.querySelectorAll('.update-card');
    cards.forEach(c => c.classList.remove('selected'));
    
    updateDrawerState();
  }

  // Open Tweet Modal for a single update
  function openSingleTweetModal(update) {
    const plainText = stripHtml(update.contentHtml).trim();
    // Clean spaces
    const cleanText = plainText.replace(/\s+/g, ' ');
    
    // We reserve space for header and link. Twitter links are counted as 23 chars.
    // Length: "BigQuery: [Type] " (approx 18 chars) + link (23 chars) + " " + "..." (4 chars)
    // Remaining available: 280 - 45 = 235 chars.
    let textLimit = 230;
    let truncatedText = cleanText;
    if (cleanText.length > textLimit) {
      truncatedText = cleanText.substring(0, textLimit) + '...';
    }

    const tweetContent = `BigQuery: [${update.type}] ${truncatedText} ${update.link}`;
    
    tweetTextarea.value = tweetContent;
    openModal();
  }

  // Open Tweet Modal for multiple updates combined
  function openMultiTweetModal() {
    const selectedList = allUpdates.filter(u => selectedUpdateIds.has(u.id));
    if (selectedList.length === 0) return;

    let tweetContent = `BigQuery Updates:\n`;
    
    selectedList.forEach((update, idx) => {
      const plainText = stripHtml(update.contentHtml).trim().replace(/\s+/g, ' ');
      // Short truncation for each sub-update to fit multiple
      let textLimit = 80;
      let truncated = plainText;
      if (plainText.length > textLimit) {
        truncated = plainText.substring(0, textLimit) + '...';
      }
      
      tweetContent += `${idx + 1}. [${update.type}] ${truncated}\n`;
    });
    
    // Add reference links
    // Grab the first link in the selection
    const baseLink = selectedList[0].link || 'https://docs.cloud.google.com/bigquery/docs/release-notes';
    tweetContent += `Details: ${baseLink}`;

    tweetTextarea.value = tweetContent;
    openModal();
  }

  // Modal helpers
  function openModal() {
    tweetModal.classList.remove('hidden');
    updateCharCount();
  }

  function closeTweetModal() {
    tweetModal.classList.add('hidden');
  }

  function updateCharCount() {
    const text = tweetTextarea.value;
    
    // URL matching to accurately count URLs as 23 characters for Twitter limit
    const urlRegex = /https?:\/\/[^\s]+/g;
    const urls = text.match(urlRegex) || [];
    
    let baseLength = text.replace(urlRegex, '').length;
    // Each URL counts as 23 chars
    const finalLength = baseLength + (urls.length * 23);

    charCountSpan.textContent = finalLength;

    if (finalLength > 280) {
      charCountSpan.className = 'danger';
      confirmTweetBtn.disabled = true;
    } else if (finalLength > 250) {
      charCountSpan.className = 'warning';
      confirmTweetBtn.disabled = false;
    } else {
      charCountSpan.className = '';
      confirmTweetBtn.disabled = false;
    }
  }

  // Strip HTML utility
  function stripHtml(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  }

  // Toast system
  function showToast(message, type = 'info') {
    toastMessage.textContent = message;
    
    // Update icon class
    toast.className = `toast glass-panel`;
    if (type === 'success') {
      toast.style.borderLeftColor = 'var(--color-feature)';
    } else if (type === 'error') {
      toast.style.borderLeftColor = 'var(--color-issue)';
    } else {
      toast.style.borderLeftColor = 'var(--accent)';
    }
    
    toast.classList.remove('hidden');
    
    // Automatically hide after 4s
    setTimeout(() => {
      toast.classList.add('hidden');
    }, 4000);
  }
});
