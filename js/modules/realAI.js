class RealAIEngine {
  #key = '';
  
  constructor() {
    this.#key = localStorage.getItem('sw_groq_key') || '';
    this.history = [];
  }

  setKey(key) {
    this.#key = key;
    localStorage.setItem('sw_groq_key', key);
  }

  hasKey() { return !!this.#key; }

  async getResponse(text) {
    if (!this.hasKey()) {
      return "🔑 Please add your Groq API key in settings to unlock the real AI. Get one free at groq.com";
    }

    this.history.push({ role: 'user', content: text });
    
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.#key}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'llama3-8b-8192',
          messages: [
            { role: 'system', content: 'You are StudentWell AI, a warm mental health & productivity coach for students. Keep responses under 3 sentences. Be empathetic and actionable.' },
            ...this.history.slice(-6)
          ],
          temperature: 0.7,
          max_tokens: 200
        })
      });
      
      if (!res.ok) throw new Error('API error');
      const data = await res.json();
      const reply = data.choices[0].message.content;
      this.history.push({ role: 'assistant', content: reply });
      return reply;
      
    } catch (e) {
      return "⚠️ AI service unavailable. Falling back to offline mode.";
    }
  }
}

window.RealAIEngine = RealAIEngine;
//hello