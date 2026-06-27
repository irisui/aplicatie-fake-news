const GEMINI_API_KEY = 'AIzaSyA6og5A4H-QUWnamao2PnIptYNxNirjuO4';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

let currentResult = null;

// Preia textul selectat din pagina Facebook
document.getElementById('grabBtn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => window.getSelection().toString().trim()
    });
    const selected = results?.[0]?.result;
    if (selected && selected.length > 10) {
      document.getElementById('postText').value = selected;
    } else {
      // Încearcă să preia textul postării vizibile
      const results2 = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          const selectors = [
            '[data-ad-preview="message"]',
            '[data-testid="post_message"]',
            '.userContent',
            '[dir="auto"] span'
          ];
          for (const sel of selectors) {
            const el = document.querySelector(sel);
            if (el && el.innerText.trim().length > 20) return el.innerText.trim();
          }
          return null;
        }
      });
      const auto = results2?.[0]?.result;
      if (auto) {
        document.getElementById('postText').value = auto;
      } else {
        alert('Nu am găsit text selectat. Selectează manual textul postării pe Facebook și apasă din nou.');
      }
    }
  } catch (e) {
    alert('Eroare: ' + e.message + '\nAsigură-te că ești pe facebook.com');
  }
});

async function analyze() {
  const text = document.getElementById('postText').value.trim();
  if (!text || text.length < 20) {
    alert('Lipește sau selectează textul postării mai întâi.');
    return;
  }

  document.getElementById('inputView').style.display = 'none';
  document.getElementById('loading').style.display = 'block';
  document.getElementById('resultView').style.display = 'none';

  const prompt = `Ești un expert în detectarea dezinformării din România.

Analizează această postare de pe Facebook:
"""
${text}
"""

Răspunde DOAR cu JSON valid:
{
  "verdict": "FAKE" sau "REAL" sau "INCERT",
  "scor_credibilitate": număr 0-100,
  "semnale": [{"tip": "negativ/pozitiv/neutru", "text": "descriere"}],
  "sfat": "2-3 propoziții"
}
Minim 3, maxim 5 semnale.`;

  try {
    const response = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 800 }
      })
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || 'Eroare API');
    }

    const data = await response.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Răspuns invalid');
    const result = JSON.parse(jsonMatch[0]);
    currentResult = result;
    showResult(result);
  } catch (err) {
    document.getElementById('loading').style.display = 'none';
    document.getElementById('inputView').style.display = 'block';
    alert('Eroare: ' + err.message);
  }
}

function showResult(data) {
  document.getElementById('loading').style.display = 'none';
  document.getElementById('resultView').style.display = 'block';

  const verdict = data.verdict || 'INCERT';
  const scor = data.scor_credibilitate ?? 50;
  const config = {
    FAKE:   { cls: 'fake',      emoji: '🚨', label: 'FAKE NEWS',        barClass: 'fake',      barWidth: 100 - scor },
    REAL:   { cls: 'real',      emoji: '✅', label: 'Probabil REAL',     barClass: 'real',      barWidth: scor },
    INCERT: { cls: 'uncertain', emoji: '⚠️', label: 'INCERT — verifică', barClass: 'uncertain', barWidth: 50 }
  };
  const c = config[verdict] || config['INCERT'];

  document.getElementById('verdictBox').className = 'verdict-box ' + c.cls;
  document.getElementById('verdictEmoji').textContent = c.emoji;
  document.getElementById('verdictLabel').textContent = c.label;
  document.getElementById('scor').textContent = `Scor credibilitate: ${scor}/100`;

  const bar = document.getElementById('scoreBar');
  bar.className = 'score-bar ' + c.barClass;
  setTimeout(() => { bar.style.width = c.barWidth + '%'; }, 100);

  const icons = { negativ: '🔴', pozitiv: '🟢', neutru: '🟡' };
  const list = document.getElementById('signals');
  list.innerHTML = '';
  (data.semnale || []).forEach(s => {
    const li = document.createElement('li');
    li.className = 'signal-item';
    li.innerHTML = `<span>${icons[s.tip] || '⚪'}</span><span>${s.text}</span>`;
    list.appendChild(li);
  });

  document.getElementById('sfat').textContent = data.sfat || '';
}

function copyResult() {
  if (!currentResult) return;
  const v = currentResult;
  const text = `🔍 DETECTOR FAKE NEWS\n\nVerdict: ${v.verdict === 'FAKE' ? '🚨 FAKE NEWS' : v.verdict === 'REAL' ? '✅ REAL' : '⚠️ INCERT'}\nScor: ${v.scor_credibilitate}/100\n\nSemnale:\n${(v.semnale||[]).map(s=>'• '+s.text).join('\n')}\n\n${v.sfat}`;
  navigator.clipboard.writeText(text);
}

function reset() {
  document.getElementById('resultView').style.display = 'none';
  document.getElementById('inputView').style.display = 'block';
  document.getElementById('postText').value = '';
  currentResult = null;
}
