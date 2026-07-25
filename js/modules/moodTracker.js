class MoodTracker {
  constructor() {
    this.data = JSON.parse(localStorage.getItem('sw_mood') || '[]');
    this.initUI();
    this.renderChart();
  }

  initUI() {
    // Add mood section to DOM if not present
    if (document.getElementById('mood-section')) return;
    
    const section = document.createElement('section');
    section.id = 'mood-section';
    section.className = 'mood-section';
    section.innerHTML = `
      <div class="section-title">
        <span>Daily Check-In</span>
        <h2>How are you feeling?</h2>
      </div>
      <div class="glass mood-card">
        <div class="mood-emojis">
          <button data-score="1">😫</button>
          <button data-score="2">😔</button>
          <button data-score="3">😐</button>
          <button data-score="4">🙂</button>
          <button data-score="5">🤩</button>
        </div>
        <textarea id="mood-note" placeholder="What's on your mind? (optional)"></textarea>
        <button class="primary-btn" id="log-mood">Log Mood</button>
        <div class="mood-history" id="mood-history"></div>
      </div>
    `;
    
    // Insert before chat section
    const chat = document.querySelector('.chat-section');
    chat.parentNode.insertBefore(section, chat);

    section.querySelectorAll('.mood-emojis button').forEach(btn => {
      btn.addEventListener('click', () => {
        section.querySelectorAll('.mood-emojis button').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
    });

    section.querySelector('#log-mood').addEventListener('click', () => {
      const selected = section.querySelector('.mood-emojis button.selected');
      const note = section.querySelector('#mood-note').value;
      if (!selected) { alert('Pick an emoji first'); return; }
      this.log(parseInt(selected.dataset.score), note);
      section.querySelector('#mood-note').value = '';
      selected.classList.remove('selected');
    });
    this.renderHistory();
  }

  log(score, note) {
    this.data.push({ date: new Date().toISOString(), score, note });
    localStorage.setItem('sw_mood', JSON.stringify(this.data.slice(-90)));
    this.renderChart();
    this.renderHistory();
    
    // Dispatch event for other systems
    window.dispatchEvent(new CustomEvent('moodLogged', { detail: { score, note } }));
  }

  renderChart() {
    const ctx = document.getElementById('moodChart');
    if (!ctx) return;
    
    const last7 = this.data.slice(-7);
    const labels = last7.map(d => new Date(d.date).toLocaleDateString('en', { weekday: 'short' }));
    const scores = last7.map(d => d.score);

    if (this.chart) this.chart.destroy();
    
    this.chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Mood Score',
          data: scores,
          borderColor: '#6366F1',
          backgroundColor: 'rgba(99,102,241,0.1)',
          tension: 0.4,
          fill: true,
          pointBackgroundColor: '#8B5CF6',
          pointRadius: 5
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { min: 1, max: 5, ticks: { stepSize: 1, color: '#94A3B8' }, grid: { color: 'rgba(255,255,255,0.05)' } },
          x: { ticks: { color: '#94A3B8' }, grid: { display: false } }
        }
      }
    });
  }

  renderHistory() {
    const container = document.getElementById('mood-history');
    if (!container) return;
    container.innerHTML = this.data.slice(-5).reverse().map(d => `
      <div class="mood-entry">
        <span>${'😫😔😐🙂🤩'[d.score-1]}</span>
        <small>${new Date(d.date).toLocaleDateString()}</small>
        <p>${d.note || 'No note'}</p>
      </div>
    `).join('');
  }
}

window.MoodTracker = MoodTracker;