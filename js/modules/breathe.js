class BreatheExercise {
  constructor() {
    this.initUI();
  }

  initUI() {
    if (document.getElementById('breathe-section')) return;
    
    const section = document.createElement('section');
    section.id = 'breathe-section';
    section.className = 'breathe-section';
    section.innerHTML = `
      <div class="section-title">
        <span>Relax</span>
        <h2>Guided Breathing</h2>
      </div>
      <div class="glass breathe-card">
        <div class="breathe-circle" id="breathe-circle">
          <span id="breathe-text">Ready?</span>
        </div>
        <button class="primary-btn" id="breathe-start">Start 4-7-8 Exercise</button>
      </div>
    `;
    
    const chat = document.querySelector('.chat-section');
    chat.parentNode.insertBefore(section, chat);

    document.getElementById('breathe-start').addEventListener('click', () => this.start());
  }

  start() {
    const circle = document.getElementById('breathe-circle');
    const text = document.getElementById('breathe-text');
    const btn = document.getElementById('breathe-start');
    btn.disabled = true;
    
    const cycle = [
      { t: 'Inhale...', s: 4, scale: 1.5 },
      { t: 'Hold...', s: 7, scale: 1.5 },
      { t: 'Exhale...', s: 8, scale: 1 }
    ];
    
    let i = 0;
    const run = () => {
      if (i >= 3 * 3) { // 3 cycles
        text.textContent = 'Done ✨';
        circle.style.transform = 'scale(1)';
        btn.disabled = false;
        btn.textContent = 'Start Again';
        return;
      }
      const step = cycle[i % 3];
      text.textContent = step.t;
      circle.style.transition = `transform ${step.s}s ease-in-out`;
      circle.style.transform = `scale(${step.scale})`;
      i++;
      setTimeout(run, step.s * 1000);
    };
    run();
  }
}

window.BreatheExercise = BreatheExercise;