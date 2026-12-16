// AI-assisted controller. One animation loop owns both the model and the scene.
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const model = new ShowerModel();
  const bathroom = createBathroomScene($('#scene'));
  const format = value => new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 }).format(value);
  const time = seconds => {
    const whole = Math.floor(seconds + 1e-7);
    return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
  };
  // The same four reference cases used by challenge.html (minutes, litres/minute).
  const cases = [ [[11, 6], [7, 9.85]], [[12, 6], [7, 9.85]], [[10, 6], [5, 6]], [[5, 6], [5, 6]] ];
  let caseIndex = 0;
  let loadedShower = null;
  let last = null;
  let frame = 0;
  let lastPaint = 0;
  let notifiedFull = false;

  function announce(message, kind = 'normal') {
    $('#run-status').textContent = message;
    $('#run-status').dataset.kind = kind;
  }
  function clearPlan() {
    loadedShower = null;
    $('#load-a').setAttribute('aria-pressed', 'false');
    $('#load-b').setAttribute('aria-pressed', 'false');
  }
  function paint() {
    $('#litre-value').textContent = model.litres.toFixed(1);
    $('#retained-value').textContent = model.retained.toFixed(1);
    $('#overflow-value').textContent = model.overflow.toFixed(1);
    $('#elapsed-value').textContent = time(model.seconds);
    $('#gauge-water').style.height = `${model.retained / model.capacity * 100}%`;
    $('#fallback-water').style.height = `${model.retained / model.capacity * 100}%`;
    $('#volume-slider').value = model.litres;
    $('#volume-slider').setAttribute('aria-valuetext', `${model.litres.toFixed(1)} litres used; ${model.overflow.toFixed(1)} litres spilled`);
    $('#slider-value').textContent = `${model.litres.toFixed(1)} L`;
    $('#selected-flow').textContent = `${format(model.flow)} L/min`;
    $('#scene-flow').textContent = `${format(model.flow)} L/min · ${model.capacity} L tub`;
    $('#five-minute-value').textContent = format(model.flow * 5);
    $('#five-minute-note').textContent = `${format(model.flow * 5 / model.capacity * 100)}% of the model tub at a constant flow.`;
    $('#play').textContent = model.state === 'running' ? 'Pause shower' : model.finished ? 'Run again' : model.state === 'paused' ? 'Resume shower' : 'Start shower';
    const state = $('#state-pill');
    state.textContent = model.state === 'running' ? model.overflow > 0 ? 'Overflowing' : 'Shower on' : model.state === 'complete' ? 'Finished' : model.state === 'paused' ? 'Paused' : 'Ready';
    state.dataset.state = model.state;
    state.dataset.overflow = String(model.overflow > 0);
    document.querySelectorAll('[data-flow]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.flow) === model.flow)));
    document.querySelectorAll('[data-speed]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.speed) === model.speed)));
    bathroom.update(model);
  }
  function tick(now) {
    const wasRunning = model.state === 'running';
    const dt = last === null ? 0 : (now - last) / 1000;
    last = now;
    model.advance(dt);
    if (model.overflow > 0 && !notifiedFull) {
      notifiedFull = true;
      announce('The model tub is full. Any extra water now spills over the rim.', 'overflow');
    }
    if (wasRunning && model.state === 'complete') {
      announce(`Finished at ${time(model.seconds)}. Total used: ${format(model.litres)} L. In the tub: ${format(model.retained)} L. Spilled: ${format(model.overflow)} L.`, model.overflow > 0 ? 'overflow' : 'normal');
    }
    if (now - lastPaint > 60 || (wasRunning && model.state !== 'running')) { paint(); lastPaint = now; }
    bathroom.update(model);
    bathroom.render(now);
    frame = requestAnimationFrame(tick);
  }
  $('#play').addEventListener('click', () => {
    if (model.state === 'running') {
      model.pause();
      announce('Paused. Water flow and the running-time counter have stopped. Resume to continue.');
    } else {
      if (model.finished) notifiedFull = false;
      model.start();
      last = null;
      const plan = model.targetSeconds === null ? 'The experiment stops at 130 L.' : `This shower stops at ${time(model.targetSeconds)}.`;
      announce(`Shower running at ${format(model.flow)} L/min, shown at ${model.speed}× speed. ${plan}`);
    }
    paint();
  });
  $('#reset').addEventListener('click', () => {
    model.reset(model.flow, model.targetSeconds);
    notifiedFull = false;
    last = null;
    announce('Reset. The tub is empty and the running-time counter is back to zero.');
    paint();
  });
  document.querySelectorAll('[data-flow]').forEach(button => button.addEventListener('click', () => {
    model.setFlow(Number(button.dataset.flow));
    clearPlan();
    announce(`Flow set to ${model.flow} L/min. Existing water and elapsed time are kept. Start or resume to use the new flow.`);
    paint();
  }));
  document.querySelectorAll('[data-speed]').forEach(button => button.addEventListener('click', () => {
    model.speed = Number(button.dataset.speed);
    last = null;
    announce(`Playback set to ${model.speed}×. The shower flow remains ${format(model.flow)} L/min.`);
    paint();
  }));
  function seek(volume, message) {
    model.seek(volume);
    clearPlan();
    notifiedFull = model.overflow > 0;
    last = null;
    paint();
    announce(message || `Paused example: ${format(model.litres)} L at ${format(model.flow)} L/min, equivalent to ${time(model.seconds)} of running water.`, model.overflow > 0 ? 'overflow' : 'normal');
  }
  $('#volume-slider').addEventListener('input', event => seek(Number(event.target.value)));
  $('#jump-five').addEventListener('click', () => seek(model.flow * 5, `Five-minute example: ${format(model.flow)} L/min × 5 min = ${format(model.flow * 5)} L. Resume to see what happens next.`));

  function showComparison() {
    const pair = cases[caseIndex];
    const totals = pair.map(([minutes, flow]) => minutes * flow);
    ['a', 'b'].forEach((name, index) => {
      $(`#scenario-${name}-total`).textContent = `${format(totals[index])} L`;
      $(`#scenario-${name}-detail`).textContent = `${pair[index][0]} minutes at ${format(pair[index][1])} L/min`;
    });
    const delta = totals[0] - totals[1];
    $('#scenario-difference').textContent = Math.abs(delta) < .005 ? 'The same flow and duration use the same amount of water.' : `Shower ${delta < 0 ? 'A' : 'B'} uses ${format(Math.abs(delta))} L less water.`;
  }
  function loadShower(index, scroll = true) {
    loadedShower = index;
    const [minutes, flow] = cases[caseIndex][index];
    model.reset(flow, minutes * 60);
    notifiedFull = false;
    last = null;
    $('#load-a').setAttribute('aria-pressed', String(index === 0));
    $('#load-b').setAttribute('aria-pressed', String(index === 1));
    announce(`Shower ${index === 0 ? 'A' : 'B'} loaded: ${minutes} minutes at ${format(flow)} L/min. Press Start shower to run it.`);
    paint();
    if (scroll) $('#compare').scrollIntoView({ behavior: 'auto', block: 'start' });
  }
  $('#load-a').addEventListener('click', () => loadShower(0));
  $('#load-b').addEventListener('click', () => loadShower(1));
  $('#scenario-select').addEventListener('change', event => {
    caseIndex = Number(event.target.value);
    showComparison();
    if (loadedShower !== null) loadShower(loadedShower, false);
  });
  const selection = new URLSearchParams(location.search).get('scenario');
  if (selection !== null && /^[0-3]$/.test(selection)) {
    caseIndex = Number(selection);
    $('#scenario-select').value = String(caseIndex);
    loadShower(0, false);
  }
  showComparison();
  paint();
  frame = requestAnimationFrame(tick);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      if (model.state === 'running') { model.pause(); announce('Paused while this tab was hidden. Resume when you are ready.'); }
      paint();
    } else { last = null; frame = requestAnimationFrame(tick); }
  });
  document.addEventListener('bathroom-context-lost', () => { model.pause(); paint(); announce('The 3D view stopped. The water-level view and controls remain available.'); });
  window.addEventListener('pagehide', () => { cancelAnimationFrame(frame); });
  window.addEventListener('pageshow', event => { if (event.persisted) { last = null; frame = requestAnimationFrame(tick); } });
})();
