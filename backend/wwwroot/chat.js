(function () {
  var scriptTag = document.currentScript;
  var apiKey = scriptTag ? scriptTag.getAttribute('data-api-key') : '';
  var backendUrl = scriptTag ? new URL(scriptTag.src).origin : '';

  // ── CSS ──────────────────────────────────────────────────────────────────────
  var style = document.createElement('style');
  style.textContent = [
    '#lumio-bubble{position:fixed;bottom:24px;right:24px;z-index:99999;width:64px;height:48px;border-radius:24px;background:#2563eb;border:none;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;transition:transform .15s}',
    '#lumio-bubble:hover{transform:scale(1.08)}',
    '#lumio-bubble svg{width:26px;height:26px;fill:#fff}',
    '#lumio-window{position:fixed;bottom:96px;right:24px;z-index:99998;width:360px;height:520px;border-radius:16px;background:#fff;box-shadow:0 8px 32px rgba(0,0,0,.18);display:flex;flex-direction:column;overflow:hidden;font-family:system-ui,sans-serif;transition:opacity .2s,transform .2s}',
    '#lumio-window.lumio-hidden{opacity:0;pointer-events:none;transform:translateY(12px)}',
    '#lumio-header{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;background:#2563eb;color:#fff}',
    '#lumio-header span{font-weight:600;font-size:15px}',
    '#lumio-close{background:none;border:none;color:#fff;cursor:pointer;font-size:20px;line-height:1;padding:0}',
    '#lumio-messages{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px}',
    '.lumio-msg{max-width:82%;padding:10px 13px;border-radius:12px;font-size:14px;line-height:1.5;word-wrap:break-word}',
    '.lumio-msg.bot{background:#f0f4ff;color:#1e293b;align-self:flex-start;border-bottom-left-radius:3px}',
    '.lumio-msg.user{background:#2563eb;color:#fff;align-self:flex-end;border-bottom-right-radius:3px}',
    '.lumio-msg.error{background:#fee2e2;color:#b91c1c}',
    '@keyframes lumio-bounce{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-5px)}}',
    '.lumio-typing{display:flex;align-items:center;gap:5px;padding:4px 2px}',
    '.lumio-typing span{width:7px;height:7px;border-radius:50%;background:#94a3b8;display:inline-block;animation:lumio-bounce 1.1s infinite}',
    '.lumio-typing span:nth-child(2){animation-delay:.18s}',
    '.lumio-typing span:nth-child(3){animation-delay:.36s}',
    '#lumio-footer{padding:12px;border-top:1px solid #e5e7eb;display:flex;gap:8px}',
    '#lumio-input{flex:1;border:1px solid #d1d5db;border-radius:8px;padding:9px 12px;font-size:14px;outline:none;resize:none;height:40px;font-family:inherit}',
    '#lumio-input:focus{border-color:#2563eb}',
    '#lumio-send{background:#2563eb;color:#fff;border:none;border-radius:8px;width:40px;height:40px;cursor:pointer;font-size:18px;display:flex;align-items:center;justify-content:center;flex-shrink:0}',
    '#lumio-send:disabled{background:#93c5fd;cursor:not-allowed}',
    '#lumio-disclaimer{padding:0 14px 10px;font-size:11px;color:#94a3b8;text-align:center;background:#fff}',
    '.lumio-feedback{display:flex;align-items:center;gap:6px;margin-top:4px;padding-left:2px}',
    '.lumio-fb-btn{background:none;border:none;cursor:pointer;font-size:16px;padding:2px 4px;border-radius:4px;opacity:.6;transition:opacity .15s}',
    '.lumio-fb-btn:hover{opacity:1}',
    '.lumio-fb-thanks{font-size:12px;color:#64748b}',
    '.lumio-fb-form{display:flex;flex-direction:column;gap:6px;margin-top:4px}',
    '.lumio-fb-input{border:1px solid #d1d5db;border-radius:6px;padding:6px 10px;font-size:13px;font-family:inherit;outline:none;resize:none}',
    '.lumio-fb-input:focus{border-color:#2563eb}',
    '.lumio-fb-actions{display:flex;gap:6px}',
    '.lumio-fb-submit{background:#2563eb;color:#fff;border:none;border-radius:6px;padding:5px 12px;font-size:12px;cursor:pointer}',
    '.lumio-fb-cancel{background:#f1f5f9;color:#475569;border:none;border-radius:6px;padding:5px 12px;font-size:12px;cursor:pointer}',
    '@keyframes lumio-slidein{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}',
    '#lumio-bubble{animation:lumio-slidein .5s cubic-bezier(.34,1.56,.64,1) .3s both;overflow:hidden}',
    '#lumio-bubble.lumio-has-logo{background:#fff;padding:0}',
    '#lumio-bubble.lumio-has-logo img{width:64px;height:48px;object-fit:cover;border-radius:24px}',
    '#lumio-callout{position:fixed;bottom:84px;right:24px;z-index:99997;background:#fff;border-radius:14px;padding:11px 16px;box-shadow:0 4px 20px rgba(0,0,0,.14);font-family:system-ui,sans-serif;font-size:14px;font-weight:500;color:#1e293b;white-space:nowrap;pointer-events:none;opacity:0;transform:translateY(6px);transition:opacity .35s,transform .35s}',
    '#lumio-callout.lumio-callout--visible{opacity:1;transform:translateY(0);pointer-events:auto}',
    '#lumio-callout::after{content:"";position:absolute;bottom:-6px;right:20px;border-left:7px solid transparent;border-right:7px solid transparent;border-top:7px solid #fff}',
    '@media(max-width:420px){#lumio-window{width:calc(100vw - 16px);right:8px;bottom:88px}#lumio-callout{right:8px}}'
  ].join('');
  document.head.appendChild(style);

  // ── DOM ──────────────────────────────────────────────────────────────────────
  var bubble = document.createElement('button');
  bubble.id = 'lumio-bubble';
  bubble.setAttribute('aria-label', 'Öppna chatt');
  bubble.innerHTML = '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="4" width="18" height="13" rx="6.5" fill="#fff"/><path d="M7 15.5 L7 21 L12 15.5 Z" fill="#fff"/><circle cx="12" cy="10.5" r="1.9" fill="#2563eb"/></svg>';

  var win = document.createElement('div');
  win.id = 'lumio-window';
  win.className = 'lumio-hidden';
  win.innerHTML = [
    '<div id="lumio-header"><span>Lumio Support</span><button id="lumio-close" aria-label="Stäng">&#x2715;</button></div>',
    '<div id="lumio-messages"></div>',
    '<div id="lumio-footer">',
    '  <textarea id="lumio-input" placeholder="Skriv ett meddelande..." rows="1"></textarea>',
    '  <button id="lumio-send" aria-label="Skicka">&#x2192;</button>',
    '</div>',
    '<p id="lumio-disclaimer">Svar kan innehålla fel — dubbelkolla viktig information.</p>'
  ].join('');

  var callout = document.createElement('div');
  callout.id = 'lumio-callout';
  document.body.appendChild(callout);
  document.body.appendChild(bubble);
  document.body.appendChild(win);

  // ── Konversationshistorik (sessionStorage) ────────────────────────────────────
  var STORAGE_KEY = 'lumio_history_' + apiKey;

  function loadHistory() {
    try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]'); } catch (e) { return []; }
  }

  function saveHistory(msgs) {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(msgs)); } catch (e) {}
  }

  var messages = loadHistory();

  // ── Rendera meddelanden ───────────────────────────────────────────────────────
  var msgContainer = win.querySelector('#lumio-messages');

  function renderMessage(role, text, className) {
    var div = document.createElement('div');
    div.className = 'lumio-msg ' + (className || role);
    div.textContent = text;
    msgContainer.appendChild(div);
    msgContainer.scrollTop = msgContainer.scrollHeight;
    return div;
  }

  function renderAll() {
    msgContainer.innerHTML = '';
    messages.forEach(function (m) { renderMessage(m.role, m.content); });
  }

  // Välkomstmeddelande om historiken är tom
  if (messages.length === 0) {
    var welcome = { role: 'bot', content: 'Hej! Hur kan jag hjälpa dig idag?' };
    messages.push(welcome);
    saveHistory(messages);
  }
  renderAll();

  // ── Hämta företagskonfiguration (namn + logo) ─────────────────────────────────
  (async function loadConfig() {
    try {
      var res = await fetch(backendUrl + '/api/company/config', {
        headers: { 'X-Api-Key': apiKey }
      });
      if (!res.ok) return;
      var cfg = await res.json();

      if (cfg.logoUrl) {
        bubble.innerHTML = '';
        var logo = document.createElement('img');
        logo.src = cfg.logoUrl;
        logo.alt = cfg.name || 'Logo';
        bubble.appendChild(logo);
        bubble.classList.add('lumio-has-logo');
      }

      if (cfg.name) {
        var headerSpan = win.querySelector('#lumio-header span');
        if (headerSpan) headerSpan.textContent = cfg.name + ' Support';
      }
    } catch (e) {}
  })();

  // ── Pratbubbla — animerad hälsning ───────────────────────────────────────────
  var calloutTimer1 = setTimeout(function () {
    callout.innerHTML = '<div class="lumio-typing"><span></span><span></span><span></span></div>';
    callout.classList.add('lumio-callout--visible');
  }, 1500);

  var calloutTimer2 = setTimeout(function () {
    callout.textContent = 'Behöver du hjälp?';
  }, 2800);

  var calloutTimer3 = setTimeout(function () {
    dismissCallout();
  }, 15000);

  function dismissCallout() {
    clearTimeout(calloutTimer1);
    clearTimeout(calloutTimer2);
    clearTimeout(calloutTimer3);
    callout.classList.remove('lumio-callout--visible');
  }

  // ── Öppna / stäng ────────────────────────────────────────────────────────────
  function openChat() {
    dismissCallout();
    win.classList.remove('lumio-hidden');
    win.querySelector('#lumio-input').focus();
  }

  function closeChat() {
    win.classList.add('lumio-hidden');
  }

  bubble.addEventListener('click', function () {
    win.classList.contains('lumio-hidden') ? openChat() : closeChat();
  });

  win.querySelector('#lumio-close').addEventListener('click', closeChat);

  // ── Skicka meddelande ─────────────────────────────────────────────────────────
  var input = win.querySelector('#lumio-input');
  var sendBtn = win.querySelector('#lumio-send');

  function setLoading(loading) {
    sendBtn.disabled = loading;
    input.disabled = loading;
  }

  async function sendMessage() {
    var text = input.value.trim();
    if (!text) return;

    input.value = '';
    messages.push({ role: 'user', content: text });
    saveHistory(messages);
    renderMessage('user', text);
    setLoading(true);

    // Typindikator — animerade studsande prickar
    var typingDiv = document.createElement('div');
    typingDiv.className = 'lumio-msg bot';
    typingDiv.innerHTML = '<div class="lumio-typing"><span></span><span></span><span></span></div>';
    msgContainer.appendChild(typingDiv);
    msgContainer.scrollTop = msgContainer.scrollHeight;

    try {
      var payload = {
        message: text,
        messages: messages
          .filter(function (m) { return m.role !== 'bot' || m.content !== '...'; })
          .map(function (m) { return { role: m.role === 'user' ? 'user' : 'assistant', content: m.content }; })
      };

      var res = await fetch(backendUrl + '/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Api-Key': apiKey
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error('HTTP ' + res.status);
      var data = await res.json();
      var reply = data.reply || 'Inget svar från servern.';
      var logId = data.conversationLogId || null;

      typingDiv.innerHTML = '';
      typingDiv.textContent = reply;
      messages.push({ role: 'bot', content: reply });
      saveHistory(messages);

      if (logId) renderFeedback(typingDiv.parentNode || msgContainer, logId, typingDiv);
    } catch (err) {
      typingDiv.innerHTML = '';
      typingDiv.textContent = 'Något gick fel. Försök igen.';
      typingDiv.className = 'lumio-msg error';
      messages.pop();
      saveHistory(messages);
    } finally {
      setLoading(false);
      msgContainer.scrollTop = msgContainer.scrollHeight;
      input.focus();
    }
  }

  // ── Feedback (tumme upp/ner) ──────────────────────────────────────────────────
  function renderFeedback(container, logId, afterEl) {
    var row = document.createElement('div');
    row.className = 'lumio-feedback';

    var likeBtn = document.createElement('button');
    likeBtn.className = 'lumio-fb-btn';
    likeBtn.textContent = '👍';
    likeBtn.title = 'Bra svar';

    var dislikeBtn = document.createElement('button');
    dislikeBtn.className = 'lumio-fb-btn';
    dislikeBtn.textContent = '👎';
    dislikeBtn.title = 'Dåligt svar';

    row.appendChild(likeBtn);
    row.appendChild(dislikeBtn);

    if (afterEl && afterEl.parentNode === container) {
      container.insertBefore(row, afterEl.nextSibling);
    } else {
      container.appendChild(row);
    }

    async function postFeedback(isPositive, comment) {
      try {
        await fetch(backendUrl + '/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Api-Key': apiKey },
          body: JSON.stringify({ conversationLogId: logId, isPositive: isPositive, comment: comment || null })
        });
      } catch (e) {}
    }

    likeBtn.addEventListener('click', function () {
      postFeedback(true, null);
      row.innerHTML = '<span class="lumio-fb-thanks">✓ Tack!</span>';
      msgContainer.scrollTop = msgContainer.scrollHeight;
    });

    dislikeBtn.addEventListener('click', function () {
      row.innerHTML = '';
      var form = document.createElement('div');
      form.className = 'lumio-fb-form';

      var inp = document.createElement('input');
      inp.className = 'lumio-fb-input';
      inp.placeholder = 'Vad var problemet?';

      var actions = document.createElement('div');
      actions.className = 'lumio-fb-actions';

      var submitBtn = document.createElement('button');
      submitBtn.className = 'lumio-fb-submit';
      submitBtn.textContent = 'Skicka';

      var cancelBtn = document.createElement('button');
      cancelBtn.className = 'lumio-fb-cancel';
      cancelBtn.textContent = 'Avbryt';

      actions.appendChild(submitBtn);
      actions.appendChild(cancelBtn);
      form.appendChild(inp);
      form.appendChild(actions);
      row.appendChild(form);
      inp.focus();

      submitBtn.addEventListener('click', function () {
        postFeedback(false, inp.value.trim());
        row.innerHTML = '<span class="lumio-fb-thanks">✓ Tack för din feedback!</span>';
        msgContainer.scrollTop = msgContainer.scrollHeight;
      });

      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') submitBtn.click();
      });

      cancelBtn.addEventListener('click', function () {
        row.innerHTML = '';
        row.appendChild(likeBtn);
        row.appendChild(dislikeBtn);
      });
    });
  }

  sendBtn.addEventListener('click', sendMessage);

  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });
})();
