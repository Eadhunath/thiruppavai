// Thiruppavai Application Logic

let currentVerseIndex = 0;
let currentLanguage = localStorage.getItem('selectedLanguage') || 'english';

const RECITATION_ID = 'tqrJueDJ1II';
// Start of each verse in whole seconds, then the end of verse 30
const VERSE_TIMES = [
  61, 118, 148, 205, 232, 259, 284, 313, 342, 369,
  397, 425, 453, 480, 508, 538, 594, 619, 673, 700,
  725, 753, 780, 834, 888, 913, 940, 995, 1022, 1080,
  1139
];

function recitationUrl(verse) {
  const start = VERSE_TIMES[verse.number - 1];
  const end = VERSE_TIMES[verse.number];
  if (start === undefined || end === undefined) return null;
  return `https://www.youtube.com/embed/${RECITATION_ID}?start=${start}&end=${end}`;
}

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
  initializeVerseSelector();
  initializeLanguageSelector();
  setDefaultVerse();
  displayVerse(currentVerseIndex);
  setupEventListeners();
});

// Calculate which verse to display by default
function setDefaultVerse() {
  const today = new Date();
  const margazhiDay = getMargazhiDay(today);

  if (margazhiDay !== null) {
    // We're in Margazhi month, show the corresponding verse
    currentVerseIndex = margazhiDay - 1; // Array is 0-indexed
    updateDateInfo(`Margazhi Day ${margazhiDay} - ${formatDate(today)}`);
  } else {
    // Outside Margazhi, default to verse 1
    currentVerseIndex = 0;
    updateDateInfo(`Outside Margazhi period - ${formatDate(today)}`);
  }
}

// Calculate if today is in Margazhi and which day
function getMargazhiDay(date) {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0-indexed (0 = January, 11 = December)
  const day = date.getDate();

  // Margazhi typically runs from December 16 to January 14
  // December 16 = Day 1, January 14 = Day 30

  if (month === 11 && day >= 16) {
    // December 16-31
    return day - 15; // Dec 16 = day 1, Dec 17 = day 2, etc.
  } else if (month === 0 && day <= 14) {
    // January 1-14
    return 16 + day; // Jan 1 = day 17, Jan 2 = day 18, ..., Jan 14 = day 30
  }

  return null; // Not in Margazhi period
}

// Format date for display
function formatDate(date) {
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  return date.toLocaleDateString('en-US', options);
}

// Update the date info display
function updateDateInfo(text) {
  document.getElementById('dateInfo').textContent = text;
}

// Build the grid of verse numbers in the picker
function initializeVerseSelector() {
  const grid = document.getElementById('verseGrid');
  const today = getMargazhiDay(new Date());
  verses.forEach((verse, index) => {
    const button = document.createElement('button');
    button.textContent = verse.number;
    button.setAttribute('aria-label', `Verse ${verse.number}`);
    if (verse.number === today) {
      button.insertAdjacentHTML('beforeend', '<small>Today</small>');
      button.setAttribute('aria-label', `Verse ${verse.number}, today`);
    }
    button.addEventListener('click', () => {
      currentVerseIndex = index;
      displayVerse(index);
      document.getElementById('versePicker').close();
    });
    grid.appendChild(button);
  });
}

// Each edge of the thumb moves at its own speed, so the thumb stretches
function moveLanguageThumb() {
  const group = document.querySelector('.languages');
  const thumb = document.getElementById('languageThumb');
  const label = group.querySelector('input:checked').parentElement;
  const left = label.offsetLeft;
  group.dataset.dir = left > parseFloat(thumb.style.left) ? 'right' : 'left';
  thumb.style.left = `${left}px`;
  thumb.style.right = `${group.clientWidth - left - label.offsetWidth}px`;
}

// Initialize language selector
function initializeLanguageSelector() {
  document.querySelector(`input[name="language"][value="${currentLanguage}"]`).checked = true;
  updateLanguageDisplay();
  moveLanguageThumb();
  document.fonts.ready.then(moveLanguageThumb);
  window.addEventListener('resize', moveLanguageThumb);
}

// Update which language section is displayed
function updateLanguageDisplay() {
  // Hide all language sections
  document.querySelectorAll('.language-section').forEach(section => {
    section.classList.remove('active');
  });

  // Show the selected language section
  const activeSection = document.querySelector(`[data-language="${currentLanguage}"]`);
  if (activeSection) {
    activeSection.classList.add('active');
  }
}

// Handle language change
function handleLanguageChange(event) {
  currentLanguage = event.target.value;
  localStorage.setItem('selectedLanguage', currentLanguage);
  updateLanguageDisplay();
  moveLanguageThumb();
}

// Display the selected verse
function displayVerse(index) {
  if (index < 0 || index >= verses.length) {
    console.error('Invalid verse index');
    return;
  }

  const verse = verses[index];

  document.getElementById('verseTitle').textContent = `Pasuram ${verse.number} of ${verses.length}`;

  // Update verse content
  document.getElementById('tamilVerse').innerHTML = formatVerseText(verse.tamil);
  document.getElementById('sanskritVerse').innerHTML = formatVerseText(verse.sanskrit);
  document.getElementById('englishVerse').innerHTML = formatVerseText(verse.english);

  document.getElementById('verseBtn').textContent = `Verse ${verse.number}`;
  document.querySelectorAll('#verseGrid button').forEach((button, i) => {
    if (i === index) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });

  // Update navigation button states
  updateNavigationButtons();

  closePlayer();
  document.querySelector('main').scrollTop = 0;
}

// Format verse text (preserve line breaks)
function formatVerseText(text) {
  if (!text) return '<p class="placeholder">Content coming soon...</p>';
  return text.split('\n').map(line => {
    if (line.trim() === '') return '<br>';
    return `<p>${line}</p>`;
  }).join('');
}

// The player loads only on request; CSS class 'playing' shows it
function openPlayer() {
  const verse = verses[currentVerseIndex];
  document.getElementById('playerFrame').innerHTML = `
    <iframe src="${recitationUrl(verse)}&autoplay=1" title="Recitation of verse ${verse.number}"
            allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  document.body.classList.add('playing');
}

function closePlayer() {
  document.getElementById('playerFrame').innerHTML = '';
  document.body.classList.remove('playing');
  document.getElementById('listenBtn').hidden = !recitationUrl(verses[currentVerseIndex]);
}

// Update navigation button states
function updateNavigationButtons() {
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');

  prevBtn.disabled = currentVerseIndex === 0;
  nextBtn.disabled = currentVerseIndex === verses.length - 1;
}

// Setup event listeners
function setupEventListeners() {
  document.getElementById('prevBtn').addEventListener('click', goToPreviousVerse);
  document.getElementById('nextBtn').addEventListener('click', goToNextVerse);
  document.getElementById('todayBtn').addEventListener('click', goToTodayVerse);
  document.getElementById('listenBtn').addEventListener('click', openPlayer);
  document.getElementById('closePlayer').addEventListener('click', closePlayer);
  const picker = document.getElementById('versePicker');
  document.getElementById('verseBtn').addEventListener('click', () => {
    picker.showModal();
    picker.querySelector('[aria-current]').focus();
  });
  picker.addEventListener('click', e => { if (e.target === picker) picker.close(); });
  document.querySelectorAll('input[name="language"]').forEach(radio => {
    radio.addEventListener('change', handleLanguageChange);
  });

  // Swipe left or right on the page to change verse
  let touchStart = null;
  const page = document.querySelector('main');
  page.addEventListener('touchstart', e => { touchStart = e.changedTouches[0]; }, { passive: true });
  page.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touchStart.clientX;
    const dy = e.changedTouches[0].clientY - touchStart.clientY;
    if (Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(dy)) return;
    if (dx < 0) goToNextVerse(); else goToPreviousVerse();
  }, { passive: true });

  // Keyboard navigation
  document.addEventListener('keydown', function(e) {
    if (picker.open) return;
    if (e.key === 'ArrowLeft') {
      goToPreviousVerse();
    } else if (e.key === 'ArrowRight') {
      goToNextVerse();
    }
  });
}

// Navigation functions
function goToPreviousVerse() {
  if (currentVerseIndex > 0) {
    currentVerseIndex--;
    displayVerse(currentVerseIndex);
  }
}

function goToNextVerse() {
  if (currentVerseIndex < verses.length - 1) {
    currentVerseIndex++;
    displayVerse(currentVerseIndex);
  }
}

function goToTodayVerse() {
  const today = new Date();
  const margazhiDay = getMargazhiDay(today);

  if (margazhiDay !== null) {
    // We're in Margazhi, go to today's verse
    currentVerseIndex = margazhiDay - 1;
  } else {
    // Outside Margazhi, go to verse 1
    currentVerseIndex = 0;
  }

  displayVerse(currentVerseIndex);
}

