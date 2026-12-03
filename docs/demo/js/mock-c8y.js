/*
  Smart Island Guardian - online demo
  A small stand-in for the Cumulocity REST API that runs inside the browser.
  The widgets on this page are the same ones used on Cumulocity. When they call
  /measurement, /event, /alarm, /devicecontrol or /inventory, this file answers
  with simulated island data instead of a real tenant.

  © 2026 Bothynah Salem Alsnany. All rights reserved. See LICENSE.
*/
(function () {
  var MIN = 60000, H = 3600000, DAY = 86400000, HISTORY = 40 * DAY;
  var START = Date.now();

  var DEV = {
    water: '1001', soil: '1002', mosquito: '1003', trap: '1004',
    permitOk: '1005', permitDeny: '1006', door: '1007', camera: '1008', tamper: '1009'
  };
  var NAMES = {
    '1001': 'Water Level Sensor #1', '1002': 'Soil Moisture Sensor #1', '1003': 'Smart Mosquito Sensor',
    '1004': 'Animal Control Trap', '1005': 'Permit reader: Authorized', '1006': 'Permit reader: Unauthorized',
    '1007': 'Door Forced Open Sensor', '1008': 'Perimeter Security Camera', '1009': 'Security Tamper Sensor'
  };
  function src(id) { return { id: id, name: NAMES[id] || id }; }
  function iso(t) { return new Date(t).toISOString(); }

  // Small seeded random generator, so the history looks the same on every visit.
  function rng(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function noise(t, k) { var x = Math.sin(t / 1000 * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }
  function localHour(t) { var d = new Date(t); return d.getHours() + d.getMinutes() / 60; }

  // ---------- sensors ----------
  // Water: the reservoir drains slowly and is refilled. The last refill is 11.5 hours ago,
  // so the level is close to the 30% limit when the demo opens.
  var refills = [];
  (function () { var last = START - 11.5 * H; for (var t = last; t > START - HISTORY - DAY; t -= 14 * H) refills.unshift(t); })();
  var irrigations = [], sprays = [];

  function lastBefore(list, t) { var r = null; for (var i = 0; i < list.length; i++) if (list[i] <= t) r = list[i]; return r; }

  var SENSORS = {
    '1001': { frag: 'WaterLevel', series: 'waterLevel', unit: '%', step: 15 * MIN, value: function (t) {
      var r = lastBefore(refills, t); var h = r === null ? 0 : (t - r) / H;
      return Math.max(5, 92 - 4.8 * h + (noise(t, 1) - 0.5) * 1.2);
    } },
    '1002': { frag: 'soilMoisture', series: 'moisture', unit: '%', step: 15 * MIN, value: function (t) {
      var v = 44 + 16 * Math.sin(2 * Math.PI * (localHour(t) - 10) / 24) + (noise(t, 2) - 0.5) * 2;
      irrigations.forEach(function (T) { if (T <= t) v += 26 * Math.exp(-(t - T) / (6 * H)); });
      return Math.max(5, Math.min(95, v));
    } },
    '1003': { frag: 'Mosquito', series: 'Activity', unit: 'count', step: 5 * MIN, value: function (t) {
      var v = 4 + 7 * Math.max(0, Math.sin(2 * Math.PI * (localHour(t) - 13) / 24)) + (noise(t, 3) - 0.5) * 3;
      sprays.forEach(function (T) { if (T <= t) v *= 1 - 0.75 * Math.exp(-(t - T) / (8 * H)); });
      return Math.max(0, Math.round(v));
    } },
    '1004': { frag: 'PestTrap', series: 'Status', unit: 'state', step: 15 * MIN, value: function (t) { return trapBusyAt(t) ? 1 : 0; } }
  };
  function now(id) { return SENSORS[id].value(Date.now()); }

  // ---------- events ----------
  var events = {}; Object.keys(NAMES).forEach(function (id) { events[id] = []; });
  var eventSeq = 1;
  function addEvent(id, type, text, t, extra) {
    var e = { id: String(eventSeq++), source: src(id), type: type, text: text, time: iso(t), creationTime: iso(t) };
    if (extra) for (var k in extra) e[k] = extra[k];
    events[id].push(e); return e;
  }
  var genUntil = START - HISTORY, rand = rng(2026);
  var nextOk = genUntil, nextDeny = genUntil, nextDoor = genUntil, nextCam = genUntil, nextTamper = genUntil;
  function generateEvents(until) {
    while (nextOk <= until) { addEvent(DEV.permitOk, 'PermitAuthorized', 'Permit accepted at the east gate', nextOk); nextOk += (3 + rand() * 4) * MIN; }
    while (nextDeny <= until) { addEvent(DEV.permitDeny, 'PermitDenied', 'Unauthorized permit scan at the east gate', nextDeny); nextDeny += (35 + rand() * 50) * (1 + 0.3 * Math.sin(nextDeny / DAY)) * MIN; }
    while (nextDoor <= until) { addEvent(DEV.door, 'DoorStatus', 'Door status check: closed', nextDoor); nextDoor += 3 * H; }
    while (nextCam <= until) { addEvent(DEV.camera, 'CameraStatus', 'Camera heartbeat', nextCam); nextCam += 2 * H; }
    while (nextTamper <= until) { addEvent(DEV.tamper, 'TamperStatus', 'Tamper sensor check: normal', nextTamper); nextTamper += 6 * H; }
    genUntil = until;
  }

  // Trap: a capture about every 10 hours, serviced about an hour later. The last capture
  // (2 hours ago) has not been serviced yet, so the agent proposes sending a technician.
  var trapLog = [];
  (function () {
    var r = rng(7), t = START - 2 * H, caps = [];
    while (t > START - HISTORY) { caps.unshift(t); t -= (8 + r() * 5) * H; }
    caps.forEach(function (c, i) {
      trapLog.push({ t: c, busy: true });
      addEvent(DEV.trap, 'TrapCapture', 'Rodent detected in trap', c);
      if (i < caps.length - 1) { var s = c + (0.7 + r() * 0.8) * H; trapLog.push({ t: s, busy: false }); addEvent(DEV.trap, 'TrapService', 'Trap serviced and reset', s); }
    });
  })();
  function trapBusyAt(t) { var b = false; trapLog.forEach(function (x) { if (x.t <= t) b = x.busy; }); return b; }

  // Earlier automatic refills, logged the same way the agent logs them.
  refills.forEach(function (t) {
    if (t > START - 6 * DAY && t < START - 6 * H)
      addEvent(DEV.water, 'c8y_AgentAction', 'Smart Guardian agent: Schedule reservoir refill (auto)', t + 20 * MIN,
        { c8y_AgentAction: { key: 'refill', title: 'Schedule reservoir refill', status: 'auto', by: 'Smart Guardian agent (automatic)' } });
  });

  // ---------- alarms ----------
  var alarms = [], alarmSeq = 500;
  function addAlarm(id, type, severity, text, t, status, count) {
    var a = { id: String(alarmSeq++), source: src(id), type: type, severity: severity, text: text,
      status: status || 'ACTIVE', time: iso(t), creationTime: iso(t), count: count || 1 };
    alarms.push(a); return a;
  }
  addAlarm(DEV.door, 'DoorForcedOpen', 'CRITICAL', 'Unauthorized entry attempt detected', START - 2 * H, 'ACTIVE', 3);
  addAlarm(DEV.permitDeny, 'UnauthorizedAccessAlarm', 'MAJOR', 'Access blocked: security review required', START - 27 * MIN, 'ACTIVE', 6);
  addAlarm(DEV.camera, 'RestrictedArea', 'CRITICAL', 'Someone entered a restricted area', START - 5 * H, 'ACKNOWLEDGED', 2);
  addAlarm(DEV.tamper, 'Tamper', 'CRITICAL', 'Critical alert: security device tampering detected', START - 9 * H, 'CLEARED', 1);
  trapLog.forEach(function (x) { if (x.busy && x.t < START - 3 * H) addAlarm(DEV.trap, 'TrapCapture', 'MAJOR', 'Animal captured: trap service required', x.t, 'CLEARED'); });

  // Earlier sensor alarms, so the weekly review has a realistic history.
  (function () {
    var LIMITS = [
      { id: DEV.water, type: 'LowWaterLevel', text: 'Low water level detected', on: function (v) { return v < 30; } },
      { id: DEV.soil, type: 'LowSoilMoisture', text: 'Low soil moisture detected', on: function (v) { return v < 30; } },
      { id: DEV.mosquito, type: 'MosquitoActivity', text: 'Pest Guardian Alert: Mosquito activity critical', on: function (v) { return v >= 8; } }
    ];
    LIMITS.forEach(function (l) {
      var was = false;
      for (var t = START - HISTORY; t < START - H; t += 15 * MIN) {
        var on = l.on(SENSORS[l.id].value(t));
        if (on && !was) addAlarm(l.id, l.type, 'WARNING', l.text, t, 'CLEARED');
        was = on;
      }
    });
  })();

  // Alarms that follow the sensors: raised when a reading crosses its limit, cleared when it recovers.
  var RULES = [
    { id: DEV.water, type: 'LowWaterLevel', severity: 'WARNING', text: 'Low water level detected', on: function () { return now(DEV.water) < 30; } },
    { id: DEV.soil, type: 'LowSoilMoisture', severity: 'WARNING', text: 'Low soil moisture detected', on: function () { return now(DEV.soil) < 30; } },
    { id: DEV.mosquito, type: 'MosquitoActivity', severity: 'WARNING', text: 'Pest Guardian Alert: Mosquito activity critical', on: function () { return now(DEV.mosquito) >= 8; } },
    { id: DEV.trap, type: 'TrapCapture', severity: 'MAJOR', text: 'Animal captured: trap service required', on: function () { return trapBusyAt(Date.now()); } }
  ];
  function syncAlarms() {
    RULES.forEach(function (r) {
      var open = alarms.filter(function (a) { return a.source.id === r.id && a.type === r.type && a.status !== 'CLEARED'; })[0];
      var on = r.on();
      if (on && !open) addAlarm(r.id, r.type, r.severity, r.text, r.id === DEV.trap ? lastBefore(trapLog.filter(function (x) { return x.busy; }).map(function (x) { return x.t; }), Date.now()) : Date.now());
      if (!on && open) open.status = 'CLEARED';
    });
  }

  // ---------- operations ----------
  var ops = {}, opSeq = 9000;
  function applyCommand(op) {
    var text = (op.c8y_Command && op.c8y_Command.text) || '', t = Date.now();
    if (text.indexOf('START_REFILL_PUMP') === 0) refills.push(t);
    else if (text.indexOf('START_IRRIGATION') === 0) irrigations.push(t);
    else if (text.indexOf('ACTIVATE_MISTING') === 0) sprays.push(t);
    else if (text.indexOf('TRAP_SERVICE_MODE') === 0) { trapLog.push({ t: t, busy: false }); addEvent(DEV.trap, 'TrapService', 'Trap serviced and reset', t); }
    syncAlarms();
  }
  function createOperation(body) {
    var op = { id: String(opSeq++), deviceId: body.deviceId, description: body.description, status: 'PENDING',
      creationTime: iso(Date.now()), c8y_Command: body.c8y_Command };
    ops[op.id] = op;
    setTimeout(function () { op.status = 'EXECUTING'; }, 2500);
    setTimeout(function () { op.status = 'SUCCESSFUL'; op.c8y_Command.result = 'OK'; applyCommand(op); }, 6000);
    return op;
  }

  // ---------- measurements ----------
  function measurement(id, t) {
    var s = SENSORS[id], m = { id: id + '-' + t, time: iso(t), type: s.frag, source: { id: id } };
    m[s.frag] = {}; m[s.frag][s.series] = { value: Math.round(s.value(t) * 10) / 10, unit: s.unit };
    return m;
  }
  function measurementTimes(id, from, to, newestFirst, limit) {
    var s = SENSORS[id]; if (!s) return [];
    var lo = Math.max(from, Date.now() - HISTORY), hi = Math.min(to, Date.now()), out = [];
    if (hi < lo) return out;
    // The newest reading is taken "now", so a command's effect shows on the next refresh.
    var live = hi >= Date.now() - 1000, grid = Math.floor(hi / s.step) * s.step;
    if (live && grid === hi) live = false;
    if (newestFirst) {
      if (live && out.length < limit) out.push(hi);
      for (var t = grid; t >= lo && out.length < limit; t -= s.step) out.push(t);
    } else {
      for (var u = Math.ceil(lo / s.step) * s.step; u <= hi && out.length < limit; u += s.step) out.push(u);
      if (live && out.length < limit && out[out.length - 1] !== hi) out.push(hi);
    }
    return out;
  }

  // ---------- request handling ----------
  function num(v, d) { var n = Number(v); return isNaN(n) ? d : n; }
  function time(v, d) { if (!v) return d; var t = new Date(v).getTime(); return isNaN(t) ? d : t; }
  function page(list, q) {
    var size = num(q.get('pageSize'), 5), total = Math.max(1, Math.ceil(list.length / size));
    var res = { statistics: { pageSize: size, currentPage: 1 } };
    if (q.get('withTotalPages') === 'true') res.statistics.totalPages = list.length ? total : 0;
    return { items: list.slice(0, size), res: res };
  }
  function byTimeDesc(a, b) { return new Date(b.time) - new Date(a.time); }

  var MO_EXTRA = {};
  function route(method, path, q, body) {
    generateEvents(Date.now()); syncAlarms();
    var m, from = time(q.get('dateFrom'), 0), to = time(q.get('dateTo'), Date.now() + MIN), source = q.get('source');

    if (method === 'GET' && (m = path.match(/^\/inventory\/managedObjects\/([^/]+)\/supportedSeries$/))) {
      var s = SENSORS[m[1]]; return { c8y_SupportedSeries: s ? [s.frag + '.' + s.series] : [] };
    }
    if (method === 'GET' && path === '/inventory/managedObjects/1000/childAdditions') return { references: [] };
    // Single device: name plus any settings a widget stored on it (for example the agent's auto mode).
    if ((method === 'GET' || method === 'PUT') && (m = path.match(/^\/inventory\/managedObjects\/(\d+)$/)) && NAMES[m[1]]) {
      var extra = MO_EXTRA[m[1]] || (MO_EXTRA[m[1]] = {});
      if (method === 'PUT' && body) Object.keys(body).forEach(function (k) { if (k !== 'id') extra[k] = body[k]; });
      return Object.assign({ id: m[1], name: NAMES[m[1]], c8y_IsDevice: {} }, extra);
    }
    if (method === 'GET' && path === '/inventory/managedObjects') {
      return { managedObjects: Object.keys(NAMES).map(function (id) {
        var mo = { id: id, name: NAMES[id], c8y_IsDevice: {} };
        if (SENSORS[id]) mo.c8y_RequiredAvailability = { responseInterval: 30 };
        return mo;
      }), statistics: { pageSize: 2000, currentPage: 1 } };
    }

    if (method === 'GET' && path === '/measurement/measurements/series') {
      var sr = SENSORS[source], name = q.get('series') || ''; if (!sr || name !== sr.frag + '.' + sr.series) return { values: {}, series: [] };
      var bucket = q.get('aggregationType') === 'DAILY' ? DAY : H, values = {};
      measurementTimes(source, from, to, false, 20000).forEach(function (t) {
        var d = new Date(t); if (bucket === DAY) d.setHours(0, 0, 0, 0); else d.setMinutes(0, 0, 0);
        var k = d.toISOString(), v = Math.round(sr.value(t) * 10) / 10;
        if (!values[k]) values[k] = [{ min: v, max: v }]; else { values[k][0].min = Math.min(values[k][0].min, v); values[k][0].max = Math.max(values[k][0].max, v); }
      });
      return { values: values, series: [{ unit: sr.unit, name: sr.series, type: sr.frag }], truncated: false };
    }
    if (method === 'GET' && path === '/measurement/measurements') {
      var sm = SENSORS[source], frag = q.get('valueFragmentType'), ser = q.get('valueFragmentSeries');
      if (!sm || (frag && frag !== sm.frag) || (ser && ser !== sm.series)) return { measurements: [], statistics: { pageSize: 5, currentPage: 1 } };
      var size = Math.min(num(q.get('pageSize'), 5), 2000);
      var times = measurementTimes(source, from, to, q.get('revert') === 'true', size);
      return { measurements: times.map(function (t) { return measurement(source, t); }), statistics: { pageSize: size, currentPage: 1 } };
    }

    if (method === 'GET' && path === '/event/events') {
      var pool = source ? (events[source] || []) : Object.keys(events).reduce(function (all, k) { return all.concat(events[k]); }, []);
      var type = q.get('type'), list = pool.filter(function (e) {
        var t = new Date(e.time).getTime(); return t >= from && t <= to && (!type || e.type === type);
      }).sort(byTimeDesc);
      var p = page(list, q); p.res.events = p.items; return p.res;
    }
    if (method === 'POST' && path === '/event/events') {
      var b = body || {}, id = b.source && b.source.id;
      if (!events[id]) return null;
      var extra = {}; for (var k in b) if (['source', 'type', 'text', 'time'].indexOf(k) < 0) extra[k] = b[k];
      return addEvent(id, b.type, b.text, time(b.time, Date.now()), extra);
    }

    if (method === 'GET' && path === '/alarm/alarms') {
      var status = q.get('status'), al = alarms.filter(function (a) {
        var t = new Date(a.creationTime).getTime();
        return (!source || a.source.id === source) && (!status || a.status === status) && (!q.get('dateFrom') || (t >= from && t <= to));
      }).sort(byTimeDesc);
      var pa = page(al, q); pa.res.alarms = pa.items; return pa.res;
    }
    if (method === 'PUT' && (m = path.match(/^\/alarm\/alarms\/([^/]+)$/))) {
      var a = alarms.filter(function (x) { return x.id === m[1]; })[0]; if (!a) return null;
      if (body && body.status) a.status = body.status; return a;
    }

    if (method === 'POST' && path === '/devicecontrol/operations') return createOperation(body || {});
    if (method === 'GET' && (m = path.match(/^\/devicecontrol\/operations\/([^/]+)$/))) return ops[m[1]] || null;

    return null;
  }

  function respond(data) {
    var ok = data !== null && data !== undefined, copy = ok ? JSON.parse(JSON.stringify(data)) : { error: 'not found' };
    return new Promise(function (resolve) {
      setTimeout(function () {
        resolve({ ok: ok, status: ok ? 200 : 404, json: function () { return Promise.resolve(copy); } });
      }, 80 + Math.random() * 180);
    });
  }

  var realFetch = window.fetch.bind(window);
  var API = /^\/(measurement|event|alarm|devicecontrol|inventory)(\/|\?|$)/;
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    if (!API.test(url)) return realFetch(input, init);
    var u = new URL(url, 'http://demo.local'), method = ((init && init.method) || 'GET').toUpperCase(), body = null;
    try { body = init && init.body ? JSON.parse(init.body) : null; } catch (e) { body = null; }
    return respond(route(method, u.pathname, u.searchParams, body));
  };
})();
