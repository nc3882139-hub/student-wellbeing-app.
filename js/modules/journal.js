class Journal {
  constructor() {
    this.entries = JSON.parse(localStorage.getItem('sw_journal') || '[]');
    this.positiveWords = ['happy','good','great','amazing','love','excited','calm','peaceful','grateful','proud'];
    this.negativeWords = ['sad','stress','anxious','worried','tired','angry','lonely','overwhelm','depressed','burnout'];
    this.initUI();
  }

  initUI() {
    if (document.getElementById('journal-section')) return;
    
    const section = document.createElement('section');
    section.id = 'journal-section';
    section.className = 'journal-section';
    section.innerHTML = `
      <div class="section-title">
        <span>Reflect</span>
        <h2>Private Journal</h2>
      </div>
      <div class="glass journal-card">
        <div class="journal-sentiment" id="journal-sentiment">Start writing to see sentiment...</div>
        <textarea id="journal-input" placeholder="Write freely... What's on your mind today?" rows="5"></textarea>
        <button class="primary-btn" id="save-journal">Save Entry</button>
        <div class="journal-entries" id="journal-entries"></div>
      </div>
    `;
    
    const chat = document.querySelector('.chat-section');
    chat.parentNode.insertBefore(section, chat);

    const input = document.getElementById('journal-input');
    input.addEventListener('input', () => this.analyze(input.value));
    document.getElementById('save-journal').addEventListener('click', () => this.save());
    this.renderEntries();
  }

  analyze(text) {
    const lower = text.toLowerCase();
    const pos = this.positiveWords.filter(w => lower.includes(w)).length;
    const neg = this.negativeWords.filter(w => lower.includes(w)).length;
    const el = document.getElementById('journal-sentiment');
    
    if (!text) { el.textContent = 'Start writing to see sentiment...'; el.className = 'journal-sentiment'; }
    else if (pos > neg) { el.textContent = '💚 Sentiment: Positive'; el.className = 'journal-sentiment positive'; }
    else if (neg > pos) { el.textContent = '💛 Sentiment: Heavy — consider talking to someone'; el.className = 'journal-sentiment negative'; }
    else { el.textContent = '🤍 Sentiment: Neutral'; el.className = 'journal-sentiment neutral'; }
    
    // Crisis detection
    const crisisWords = ['suicide','kill myself','end it all','want to die','self-harm'];
    if (crisisWords.some(w => lower.includes(w))) {
      el.innerHTML = '🚨 <strong>Crisis detected.</strong> You matter. <a href="pages/crisis.html">Get help now →</a>';
      el.className = 'journal-sentiment crisis';
    }
  }

  save() {
    const text = document.getElementById('journal-input').value.trim();
    if (!text) return;
    this.entries.unshift({ date: new Date().toISOString(), text, sentiment: this.getSentiment(text) });
    localStorage.setItem('sw_journal', JSON.stringify(this.entries.slice(-50)));
    document.getElementById('journal-input').value = '';
    this.analyze('');
    this.renderEntries();
    window.__studentwell?.toast?.success('Journal saved');
  }

  getSentiment(text) {
    const lower = text.toLowerCase();
    const pos = this.positiveWords.filter(w => lower.includes(w)).length;
    const neg = this.negativeWords.filter(w => lower.includes(w)).length;
    return pos > neg ? 'positive' : neg > pos ? 'negative' : 'neutral';
  }

  renderEntries() {
    const container = document.getElementById('journal-entries');
    if (!container) return;
    container.innerHTML = this.entries.slice(0, 5).map(e => `
      <div class="journal-entry ${e.sentiment}">
        <small>${new Date(e.date).toLocaleString()}</small>
        <p>${e.text.substring(0, 120)}${e.text.length > 120 ? '...' : ''}</p>
      </div>
    `).join('');
  }
}

window.Journal = Journal;