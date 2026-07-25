class FocusTimer {
  constructor() {
    this.time = 25 * 60;
    this.isRunning = false;
    this.interval = null;
    this.sessions = JSON.parse(localStorage.getItem('sw_focus') || '[]');
    this.initUI();
    this.renderChart();
  }

  initUI() {
    if (document.getElementById('focus-section')) return;
    
    const section = document.createElement('section');
    section.id = 'focus-section';
    section.className = 'focus-section';
    section.innerHTML = `
      <div class="section-title">
        <span>Focus</span>
        <h2>Deep Work Timer</h2>
      </div>
      <div class="glass focus-card">
        <div class="timer-display" id="timer-display">25:00</div>
        <div class="timer-controls">
          <button class="primary-btn" id="timer-toggle">Start</button>
          <button class="secondary-btn" id="timer-reset">Reset</button>
        </div>
        <div class="timer-stats">
          <div><h4>${this.sessions.filter(s => new Date(s.date).toDateString() === new Date().toDateString()).length}</h4><p>Today</p></div>
          <div><h4>${this.sessions.length}</h4><p>Total</p></div>
        </div>
      </div>
    `;
    
    const chat = document.querySelector('.chat-section');
    chat.parentNode.insertBefore(section, chat);

    document.getElementById('timer-toggle').addEventListener('click', () => this.toggle());
    document.getElementById('timer-reset').addEventListener('click', () => this.reset());
  }

  toggle() {
    if (this.isRunning) {
      clearInterval(this.interval);
      this.isRunning = false;
      document.getElementById('timer-toggle').textContent = 'Resume';
    } else {
      this.isRunning = true;
      document.getElementById('timer-toggle').textContent = 'Pause';
      this.interval = setInterval(() => this.tick(), 1000);
    }
  }

  tick() {
    this.time--;
    const m = Math.floor(this.time / 60).toString().padStart(2, '0');
    const s = (this.time % 60).toString().padStart(2, '0');
    document.getElementById('timer-display').textContent = `${m}:${s}`;
    
    if (this.time <= 0) this.complete();
  }

  complete() {
    clearInterval(this.interval);
    this.isRunning = false;
    this.sessions.push({ date: new Date().toISOString(), duration: 25 });
    localStorage.setItem('sw_focus', JSON.stringify(this.sessions));
    this.reset();
    this.renderChart();
    
    // Update UI stats
    const today = this.sessions.filter(s => new Date(s.date).toDateString() === new Date().toDateString()).length;
    document.querySelector('.timer-stats div h4').textContent = today;
    document.querySelectorAll('.timer-stats div h4')[1].textContent = this.sessions.length;
    
    if (window.__studentwell?.toast) {
      window.__studentwell.toast.success('Focus session complete! 🎉');
      window.__studentwell.confetti?.fire(40);
    }
  }

  reset() {
    clearInterval(this.interval);
    this.isRunning = false;
    this.time = 25 * 60;
    document.getElementById('timer-display').textContent = '25:00';
    document.getElementById('timer-toggle').textContent = 'Start';
  }

  renderChart() {
    const ctx = document.getElementById('focusChart');
    if (!ctx) return;
    
    const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const counts = days.map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return this.sessions.filter(s => new Date(s.date).toDateString() === d.toDateString()).length;
    });

    if (this.chart) this.chart.destroy();
    this.chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: days,
        datasets: [{
          label: 'Sessions',
          data: counts,
          backgroundColor: 'rgba(139,92,246,0.6)',
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { ticks: { color: '#94A3B8', stepSize: 1 }, grid: { color: 'rgba(255,255,255,0.05)' } },
          x: { ticks: { color: '#94A3B8' }, grid: { display: false } }
        }
      }
    });
  }
}

window.FocusTimer = FocusTimer;