// Smart Island Guardian - guided tour of the online demo.
// Walks a visitor through the agent's full loop: sense, ask, predict, detect, score, act.
// © 2026 Bothynah Salem Alsnany. All rights reserved. See LICENSE.

const sleep = ms => new Promise(r => setTimeout(r, ms));
const shadow = tag => { const el = document.querySelector(tag); return el && el.shadowRoot; };

let running = false, cancelled = false, lit = null, box = null;

function ui() {
  if (box) return box;
  box = document.createElement('div');
  box.className = 'tour';
  box.innerHTML = '<div class="tour-step" data-step></div><h3 data-title></h3><p data-text></p>' +
    '<div class="tour-bar"><i data-bar></i></div>' +
    '<div class="tour-btns"><button data-skip>Skip tour</button><button data-end hidden>Explore the dashboard</button></div>';
  document.body.appendChild(box);
  box.querySelector('[data-skip]').onclick = stop;
  box.querySelector('[data-end]').onclick = stop;
  return box;
}

function say(step, total, title, text) {
  const b = ui();
  b.classList.add('show');
  b.querySelector('[data-step]').textContent = step ? 'Step ' + step + ' of ' + total : 'Done';
  b.querySelector('[data-title]').textContent = title;
  b.querySelector('[data-text]').textContent = text;
  b.querySelector('[data-bar]').style.width = Math.round((step || total) / total * 100) + '%';
}

// The widgets redraw themselves on every refresh, so a highlight keeps a finder
// and moves to the new element when the old one is replaced.
let finder = null;
function light(find, quiet) {
  if (lit) { lit.style.outline = lit.dataset.tourOutline || ''; lit.style.boxShadow = lit.dataset.tourShadow || ''; }
  finder = find || null;
  const el = find ? find() : null;
  lit = el;
  if (!el) return;
  el.dataset.tourOutline = el.style.outline; el.dataset.tourShadow = el.style.boxShadow;
  el.style.outline = '3px solid #e0a93b';
  el.style.boxShadow = '0 0 0 8px rgba(224,169,59,.22)';
  el.style.borderRadius = el.style.borderRadius || '14px';
  if (!quiet) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function keepLit() { if (finder && (!lit || !lit.isConnected)) light(finder, true); }

async function waitFor(fn, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (cancelled) throw new Error('cancelled');
    keepLit(); const v = fn(); if (v) return v;
    await sleep(250);
  }
  return null;
}
async function pause(ms) { const end = Date.now() + ms; while (Date.now() < end) { if (cancelled) throw new Error('cancelled'); keepLit(); await sleep(100); } }

function stop() {
  cancelled = true; running = false; light(null);
  if (box) box.classList.remove('show');
}

async function typeInto(input, text) {
  input.value = '';
  for (const ch of text) { input.value += ch; await pause(55); }
}

export async function startTour(show) {
  if (running) return;
  running = true; cancelled = false;
  if (box) { box.querySelector('[data-skip]').hidden = false; box.querySelector('[data-end]').hidden = true; }
  const T = 7;
  try {
    show('home');
    const home = await waitFor(() => { const s = shadow('sg-home-banner'); return s && s.querySelector('.sgb-kpi:not(.is-loading)') && s; }, 8000);
    if (!home) return stop();
    say(1, T, 'Nine sensors, one live picture',
      'Water, soil, mosquitoes, the animal trap and five security devices report to Cumulocity. Every number here is read from the platform.');
    light(() => home.querySelector('.sgb-kpis'));
    await pause(5000);

    say(2, T, 'Ask the Guardian, in Arabic or English',
      'The assistant reads the same live data and answers with numbers and priorities.');
    light(() => home.querySelector('.sgb-agent'));
    await pause(1200);
    await typeInto(home.querySelector('[data-ask-input]'), 'What should we do?');
    home.querySelector('[data-ask] button').click();
    await pause(5500);

    show('agent');
    const ag = await waitFor(() => { const s = shadow('sg-ai-agent-control'); return s && s.querySelector('.aip-fc .aip-chart') && s; }, 10000);
    if (!ag) return stop();
    say(3, T, 'It predicts the next 24 hours',
      'Linear regression on the last 12 readings of each sensor shows when it will cross its limit, with a confidence score (R²).');
    light(() => ag.querySelector('[data-forecasts]'));
    await pause(6000);

    say(4, T, 'It spots what is unusual',
      'z-scores compare each reading with the sensor’s own history. A spike in denied permits, or scans at night, is flagged too.');
    light(() => ag.querySelector('[data-anomalies]').closest('.aip-panel'));
    await pause(5000);

    say(5, T, 'One risk score for the whole island',
      'Alarms, forecasts and anomalies add up to a score from 0 to 100, so the team knows how urgent things are.');
    light(() => ag.querySelector('[data-risk]'));
    await pause(4500);

    say(6, T, 'Safe tasks run on their own',
      'The reservoir was about to drop below 30%, so the agent started the refill pump by itself and logged it. Waiting for the device to confirm…');
    light(() => ag.querySelector('[data-log]').closest('.aip-panel'));
    await waitFor(() => /refill pump . executed by device/i.test(ag.querySelector('[data-log]').textContent), 25000);
    await pause(2500);

    const items = [...ag.querySelectorAll('[data-actions] .aip-item')];
    const pick = items.find(li => /spraying|irrigation|technician/i.test(li.textContent)) || items[0];
    if (pick) {
      const title = pick.querySelector('.aip-item-title').childNodes[0].textContent.trim();
      say(7, T, 'Everything else waits for a person',
        '“' + title + '” needs approval. Approving it sends a command to the device through Cumulocity Operations.');
      const findPick = () => [...ag.querySelectorAll('[data-actions] .aip-item')].find(li => li.textContent.indexOf(title) > -1);
      light(findPick);
      await pause(4000);
      const item = findPick(), btn = item && item.querySelector('.aip-ok');
      if (btn) { btn.style.transform = 'scale(1.08)'; await pause(400); (findPick() || item).querySelector('.aip-ok').click(); }
      say(7, T, 'Command sent to the device',
        'The command is tracked from pending, to executing, to executed by device. Every step is logged.');
      light(() => ag.querySelector('[data-log]').closest('.aip-panel'));
      await waitFor(() => {
        const first = ag.querySelector('[data-log] li');
        return first && /executed by device/i.test(first.textContent) && first.textContent.indexOf(title) > -1;
      }, 30000);
      await pause(3000);
    }

    say(0, T, 'Sense → predict → detect → recommend → approve → act',
      'That is the full agent loop, running on Cumulocity. Explore the dashboard yourself, or try another question for the Guardian.');
    light(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    box.querySelector('[data-skip]').hidden = true;
    box.querySelector('[data-end]').hidden = false;
    running = false;
  } catch (e) {
    if (e.message !== 'cancelled') console.warn(e);
  }
}
