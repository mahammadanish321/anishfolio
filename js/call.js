// Voice call with the AI (Gemini Live, speech to speech).
// The server gives a one-use token; the browser streams the mic (16 kHz PCM)
// to Gemini and plays the reply audio (24 kHz PCM) as it arrives.
(function () {
  const panel = document.getElementById('chatPanel');
  if (!panel || !window.API_BASE) return;
  const header = panel.querySelector('.chat-header');
  const closeBtn = document.getElementById('chatClose');
  if (!header || !closeBtn || !navigator.mediaDevices || !window.WebSocket || !window.AudioContext) return;

  // ---- call button in the chat header ----
  const callBtn = document.createElement('button');
  callBtn.type = 'button';
  callBtn.className = 'chat-call is-pill';
  callBtn.setAttribute('aria-label', 'Call my AI');
  callBtn.title = 'Voice call with my AI';
  callBtn.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z" fill="currentColor"/></svg><span>Call me</span>';
  header.insertBefore(callBtn, closeBtn);

  // ---- call screen ----
  const screen = document.createElement('div');
  screen.className = 'call-screen';
  screen.hidden = true;
  screen.setAttribute('role', 'dialog');
  screen.setAttribute('aria-label', 'Voice call');
  screen.innerHTML =
    '<div class="call-top"><span class="call-badge">AI voice call</span><span class="call-timer">0:00</span></div>' +
    '<div class="call-center">' +
      '<div class="call-avatar"><span class="call-ring r1"></span><span class="call-ring r2"></span><img src="assets/avatar.jpg" alt=""></div>' +
      '<p class="call-name">Anish</p>' +
      '<p class="call-state" aria-live="polite">Connecting…</p>' +
      '<p class="call-caption" aria-live="polite"></p>' +
    '</div>' +
    '<div class="call-cards" hidden></div>' +
    '<div class="call-transcript" hidden aria-live="polite"></div>' +
    '<div class="call-actions">' +
      '<button type="button" class="call-cc" aria-pressed="false" aria-label="Show transcript"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm3 5.5h4M7 13.5h7m3-3h0" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg><span>Transcript</span></button>' +
      '<button type="button" class="call-mute" aria-pressed="false" aria-label="Mute"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-2.1A7 7 0 0 0 19 12h-2z" fill="currentColor"/></svg><span>Mute</span></button>' +
      '<button type="button" class="call-end" aria-label="End call"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 9c-1.6 0-3.1.3-4.5.7v3.1c0 .4-.2.7-.6.9-1 .5-1.8 1.1-2.6 1.8-.2.2-.4.3-.7.3s-.5-.1-.7-.3L.3 13c-.2-.2-.3-.4-.3-.7s.1-.5.3-.7C3.3 8.7 7.4 7 12 7s8.7 1.7 11.7 4.6c.2.2.3.4.3.7s-.1.5-.3.7l-2.5 2.5c-.2.2-.4.3-.7.3s-.5-.1-.7-.3c-.8-.7-1.6-1.3-2.6-1.8-.3-.2-.6-.5-.6-.9V9.7C15.1 9.3 13.6 9 12 9z" fill="currentColor"/></svg><span>End</span></button>' +
    '</div>' +
    '<p class="call-note">You’re talking to an AI version of Anish. The call ends after 5 minutes.</p>';
  panel.appendChild(screen);
  const $ = (s) => screen.querySelector(s);
  const stateEl = $('.call-state'), captionEl = $('.call-caption'), timerEl = $('.call-timer'), avatar = $('.call-avatar');
  const muteBtn = $('.call-mute'), endBtn = $('.call-end'), ccBtn = $('.call-cc'), tx = $('.call-transcript');
  const cardsEl = $('.call-cards');
  function showCard(name, args) {
    if (!window.AGUI) return false;
    const ui = window.AGUI.renderTool(name, args || {});
    if (!ui) return false;
    cardsEl.hidden = false;
    screen.classList.add('has-cards');
    cardsEl.prepend(ui);
    while (cardsEl.children.length > 2) cardsEl.lastChild.remove();
    cardsEl.scrollTop = 0;
    return true;
  }
  let liveYou = null, liveAi = null;
  let shownThisTurn = false;
  // The AI sometimes says "I've put it on your screen" without calling the tool:
  // show what it promised, guessed from what was said.
  function backupCard() {
    const a = said.toLowerCase(), q = (heard + ' ' + said).toLowerCase();
    if (shownThisTurn || !/(on your screen|showing you|here they are|take a look|pulled up|the form)/.test(a)) { shownThisTurn = false; return; }
    shownThisTurn = false;
    let name = null, args = {};
    if (/\bform\b/.test(a)) {
      name = 'request_meeting';
      args.kind = /intern|job|hire|hiring|role|position/.test(q) ? 'job' : /freelanc|build (me|us)|quote|paid/.test(q) ? 'freelance' : /collab|team up|hackathon|open source/.test(q) ? 'collab' : /feedback|bug/.test(q) ? 'feedback' : /question/.test(q) ? 'question' : 'meeting';
    } else if (/project/.test(a)) name = 'show_projects';
    else if (/achievement|award|hackathon|won/.test(a)) name = 'show_achievements';
    else if (/experience|internship|worked at|job/.test(a)) name = 'show_experience';
    else if (/resume|cv/.test(a)) name = 'show_resume';
    if (name && showCard(name, args)) { flushTurn(); allTurns.push({ role: 'tool', name, args }); }
  }   // the transcript lines being written right now
  function line(role) {
    const p = document.createElement('p');
    p.className = 'call-line ' + (role === 'user' ? 'is-you' : 'is-ai');
    const who = document.createElement('b'); who.textContent = role === 'user' ? 'You' : 'Anish';
    const t = document.createElement('span');
    p.append(who, t);
    tx.appendChild(p);
    return t;
  }
  function showLive(role, text) {
    if (role === 'user') { if (!liveYou) liveYou = line('user'); liveYou.textContent = text; }
    else { if (!liveAi) liveAi = line('model'); liveAi.textContent = text; }
    tx.scrollTop = tx.scrollHeight;
  }
  ccBtn.addEventListener('click', () => {
    const on = tx.hidden;
    tx.hidden = !on;
    screen.classList.toggle('has-transcript', on);
    ccBtn.setAttribute('aria-pressed', String(on));
  });

  // ---- audio helpers ----
  const WORKLET = `class Mic extends AudioWorkletProcessor{process(i){const c=i[0]&&i[0][0];if(c)this.port.postMessage(c.slice(0));return true}}registerProcessor('mic',Mic);`;
  function toPcm16Base64(float32, inRate) {
    const ratio = inRate / 16000;
    const n = Math.floor(float32.length / ratio);
    const out = new Int16Array(n);
    for (let i = 0; i < n; i++) {
      const s = Math.max(-1, Math.min(1, float32[Math.floor(i * ratio)]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    let bin = '';
    const bytes = new Uint8Array(out.buffer);
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function fromPcm16Base64(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const pcm = new Int16Array(bytes.buffer, 0, bytes.length >> 1);
    const f = new Float32Array(pcm.length);
    for (let i = 0; i < pcm.length; i++) f[i] = pcm[i] / 0x8000;
    return f;
  }

  let ws = null, micCtx = null, outCtx = null, stream = null, node = null, src = null;
  let playAt = 0, playing = [], muted = false, timer = null, started = 0, maxSec = 300, ended = true;
  let heard = '', said = '';
  const transcript = [];   // [{role, content}]

  function setState(t) { stateEl.textContent = t; }
  function speaking(on) { avatar.classList.toggle('is-speaking', on); if (!ended) setState(on ? 'Anish is speaking…' : (muted ? 'Muted' : 'Listening…')); }

  function playChunk(b64) {
    if (!outCtx) return;
    const data = fromPcm16Base64(b64);
    const buf = outCtx.createBuffer(1, data.length, 24000);
    buf.copyToChannel(data, 0);
    const s = outCtx.createBufferSource();
    s.buffer = buf;
    s.connect(outCtx.destination);
    const t = Math.max(outCtx.currentTime + 0.01, playAt);
    s.start(t);
    playAt = t + buf.duration;
    playing.push(s);
    speaking(true);
    s.onended = () => {
      playing = playing.filter((x) => x !== s);
      if (!playing.length) speaking(false);
    };
  }
  function stopPlayback() {
    playing.forEach((s) => { try { s.stop(); } catch (e) { /* ignore */ } });
    playing = [];
    playAt = 0;
    speaking(false);
  }

  const allTurns = [];   // whole call, shown in the chat after hang-up
  function flushTurn() {
    if (heard.trim()) { transcript.push({ role: 'user', content: '[Voice call] ' + heard.trim() }); allTurns.push({ role: 'user', content: heard.trim() }); }
    if (said.trim()) { transcript.push({ role: 'assistant', content: '[Voice call] ' + said.trim() }); allTurns.push({ role: 'assistant', content: said.trim() }); }
    heard = ''; said = ''; liveYou = null; liveAi = null;
  }
  function toChat() {
    if (!allTurns.length || !window.ChatBridge) { allTurns.length = 0; return; }
    const s = started ? Math.floor((Date.now() - started) / 1000) : 0;
    window.ChatBridge.addCall(allTurns.splice(0), s ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : '');
  }

  function saveTranscript() {
    flushTurn();
    if (!transcript.length) return;
    let sessionId = '';
    try { sessionId = sessionStorage.getItem('chatSessionId') || ''; } catch (e) { /* ignore */ }
    if (!sessionId) return;
    fetch(window.API_BASE + '/api/chatbot/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, messages: transcript.splice(0).map((m) => ({ role: m.role, content: m.content.slice(0, 2000) })) }),
      keepalive: true,
    }).catch(() => {});
  }

  async function startCall() {
    if (!ended) return;
    ended = false;
    muted = false;
    muteBtn.setAttribute('aria-pressed', 'false');
    screen.hidden = false;
    panel.classList.add('is-calling');
    captionEl.textContent = '';
    tx.innerHTML = ''; liveYou = liveAi = null; started = 0;
    cardsEl.innerHTML = ''; cardsEl.hidden = true; screen.classList.remove('has-cards');
    timerEl.textContent = '0:00';
    setState('Connecting…');
    try {
      // mic first (needs the tap), and audio contexts while we still have the user gesture
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      outCtx = new AudioContext({ sampleRate: 24000 });
      micCtx = new AudioContext();
      let visitor = null;
      try { visitor = JSON.parse(sessionStorage.getItem('chatVisitor') || 'null'); } catch (e) { visitor = null; }
      setState('Calling Anish…');
      const r = await fetch(window.API_BASE + '/api/chatbot/call/token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visitor }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.token) throw new Error(j.message || 'Couldn’t start the call. Please try the chat.');
      if (ended) return cleanup();
      maxSec = j.maxSeconds || 300;
      ws = new WebSocket('wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained?access_token=' + encodeURIComponent(j.token));
      ws.onopen = () => ws.send(JSON.stringify({ setup: { model: j.model, tools: j.tools || [] } }));
      ws.onmessage = async (ev) => {
        const raw = typeof ev.data === 'string' ? ev.data : await ev.data.text();
        let m; try { m = JSON.parse(raw); } catch (e) { return; }
        if (m.setupComplete) return onConnected();
        if (m.toolCall && Array.isArray(m.toolCall.functionCalls)) {
          const responses = m.toolCall.functionCalls.map((fc) => {
            const ok = showCard(fc.name, fc.args);
            if (ok) shownThisTurn = true;
            if (ok) { flushTurn(); allTurns.push({ role: 'tool', name: fc.name, args: fc.args || {} }); }
            return { id: fc.id, name: fc.name, response: { result: ok ? 'Shown on the visitor\'s screen.' : 'Nothing to show.' } };
          });
          if (ws && ws.readyState === 1) ws.send(JSON.stringify({ toolResponse: { functionResponses: responses } }));
          return;
        }
        const sc = m.serverContent;
        if (!sc) return;
        if (sc.interrupted) stopPlayback();
        if (sc.inputTranscription && sc.inputTranscription.text) { heard += sc.inputTranscription.text; showLive('user', heard.trim()); }
        if (sc.outputTranscription && sc.outputTranscription.text) { said += sc.outputTranscription.text; captionEl.textContent = said.slice(-160); showLive('model', said.trim()); }
        ((sc.modelTurn && sc.modelTurn.parts) || []).forEach((p) => { if (p.inlineData && p.inlineData.data) playChunk(p.inlineData.data); });
        if (sc.turnComplete) { backupCard(); flushTurn(); }
      };
      ws.onerror = () => fail('The call dropped. Please try again.');
      ws.onclose = (e) => { if (!ended) fail(e.code === 1000 ? 'Call ended.' : 'The call dropped. Please try again.'); };
    } catch (e) {
      fail(e && e.name === 'NotAllowedError' ? 'Microphone permission is needed for a call.' : (e.message || 'Couldn’t start the call.'));
    }
  }

  async function onConnected() {
    setState('Listening…');
    started = Date.now();
    timer = setInterval(() => {
      const s = Math.floor((Date.now() - started) / 1000);
      timerEl.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      if (s >= maxSec) { setState('Time’s up, thanks for calling!'); setTimeout(endCall, 1200); }
    }, 500);
    // say hello first
    ws.send(JSON.stringify({ clientContent: { turns: [{ role: 'user', parts: [{ text: '(The visitor just joined the call. Greet them warmly in one or two short sentences.)' }] }], turnComplete: true } }));
    // stream the microphone
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
    await micCtx.audioWorklet.addModule(url);
    src = micCtx.createMediaStreamSource(stream);
    node = new AudioWorkletNode(micCtx, 'mic');
    let pending = [], len = 0, loud = 0;
    node.port.onmessage = (e) => {
      if (muted || !ws || ws.readyState !== 1) return;
      if (playing.length) {
        let sum = 0; for (let i = 0; i < e.data.length; i++) sum += e.data[i] * e.data[i];
        const rms = Math.sqrt(sum / e.data.length);
        loud = rms > 0.06 ? loud + 1 : 0;
        if (loud > 6) { stopPlayback(); loud = 0; }   // visitor is talking: go quiet now
      }
      pending.push(e.data); len += e.data.length;
      if (len < micCtx.sampleRate * 0.02) return;   // send ~20 ms at a time
      const all = new Float32Array(len); let o = 0;
      pending.forEach((c) => { all.set(c, o); o += c.length; });
      pending = []; len = 0;
      ws.send(JSON.stringify({ realtimeInput: { audio: { data: toPcm16Base64(all, micCtx.sampleRate), mimeType: 'audio/pcm;rate=16000' } } }));
    };
    src.connect(node);
  }

  function cleanup() {
    clearInterval(timer); timer = null;
    stopPlayback();
    try { node && node.disconnect(); src && src.disconnect(); } catch (e) { /* ignore */ }
    if (stream) stream.getTracks().forEach((t) => t.stop());
    try { micCtx && micCtx.close(); outCtx && outCtx.close(); } catch (e) { /* ignore */ }
    if (ws) { ws.onclose = null; try { ws.close(1000); } catch (e) { /* ignore */ } }
    ws = micCtx = outCtx = stream = node = src = null;
    saveTranscript();
    if (started && window.API_BASE) {
      const secs = Math.round((Date.now() - started) / 1000);
      fetch(window.API_BASE + '/api/chatbot/call/end', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ seconds: secs }), keepalive: true }).catch(() => {});
    }
    toChat();
  }
  function fail(msg) {
    if (ended) return;
    ended = true;
    cleanup();
    setState(msg);
    avatar.classList.remove('is-speaking');
    setTimeout(() => { if (ended) hide(); }, 2600);
  }
  function hide() { screen.hidden = true; panel.classList.remove('is-calling'); }
  function endCall() {
    if (ended) return hide();
    ended = true;
    cleanup();
    setState('Call ended');
    setTimeout(hide, 700);
  }

  callBtn.addEventListener('click', startCall);
  window.AICall = { start: startCall };

  endBtn.addEventListener('click', endCall);
  muteBtn.addEventListener('click', () => {
    muted = !muted;
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.querySelector('span').textContent = muted ? 'Unmute' : 'Mute';
    if (!playing.length && !ended) setState(muted ? 'Muted' : 'Listening…');
  });
  window.addEventListener('pagehide', () => { if (!ended) { ended = true; cleanup(); } });
})();
