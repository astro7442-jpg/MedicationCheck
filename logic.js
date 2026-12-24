// Lógica pura (sin DOM): horarios, "día de tomas", estados y formatos.
(function () {
  "use strict";

  var RESET_HOUR = 5;                  // el "día de tomas" cambia a las 5:00 AM
  var DUE_WINDOW_MS = 60 * 60 * 1000;  // hasta 60 min después de la hora = "¡Es hora!"
  var DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
               "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  // Horarios. La toma de las 2:00 AM pertenece al día de tomas anterior (nextDay).
  var DOSES = [
    { id: "08:00", h: 8,  m: 0, label: "8:00 AM", period: "Mañana",    nextDay: false },
    { id: "14:00", h: 14, m: 0, label: "2:00 PM", period: "Tarde",     nextDay: false },
    { id: "20:00", h: 20, m: 0, label: "8:00 PM", period: "Noche",     nextDay: false },
    { id: "02:00", h: 2,  m: 0, label: "2:00 AM", period: "Madrugada", nextDay: true  }
  ];

  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function dayKey(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }

  function cycleStart(now) {
    var s = new Date(now.getFullYear(), now.getMonth(), now.getDate(), RESET_HOUR, 0, 0, 0);
    if (now.getTime() < s.getTime()) {
      s = new Date(s.getFullYear(), s.getMonth(), s.getDate() - 1, RESET_HOUR, 0, 0, 0);
    }
    return s;
  }
  function cycleKey(now) { return dayKey(cycleStart(now)); }

  function doseTime(now, dose) {
    var cs = cycleStart(now);
    return new Date(cs.getFullYear(), cs.getMonth(), cs.getDate() + (dose.nextDay ? 1 : 0), dose.h, dose.m, 0, 0);
  }

  function freshState(now) { return { cycle: cycleKey(now), taken: {} }; }
  function syncCycle(state, now) { return state.cycle === cycleKey(now) ? state : freshState(now); }

  // Activa/desactiva una toma. Al activar guarda la hora en que se marcó.
  function toggle(state, id, nowMs) {
    var taken = {};
    Object.keys(state.taken).forEach(function (k) { taken[k] = state.taken[k]; });
    if (taken[id]) delete taken[id]; else taken[id] = nowMs;
    return { cycle: state.cycle, taken: taken };
  }

  // kind: taken | upcoming | due | late.  delta = ahora - hora de la toma (ms).
  function doseStatus(dose, state, now) {
    var delta = now.getTime() - doseTime(now, dose).getTime();
    if (state.taken[dose.id]) return { kind: "taken", at: state.taken[dose.id], delta: delta };
    if (delta < 0) return { kind: "upcoming", delta: delta };
    if (delta <= DUE_WINDOW_MS) return { kind: "due", delta: delta };
    return { kind: "late", delta: delta };
  }

  // Qué mostrar arriba: lo atrasado / de ahora primero; si no, la próxima; si no, "todo al día".
  function headline(state, now) {
    var open = DOSES.map(function (d) { return { dose: d, st: doseStatus(d, state, now) }; })
      .filter(function (x) { return x.st.kind !== "taken"; });
    if (!open.length) return { kind: "done" };
    var due = open.filter(function (x) { return x.st.kind === "due" || x.st.kind === "late"; })[0];
    var pick = due || open[0];
    return { kind: pick.st.kind, dose: pick.dose, delta: pick.st.delta };
  }

  function fmt12(d) {
    var h = d.getHours();
    return ((h % 12) || 12) + ":" + pad2(d.getMinutes()) + " " + (h >= 12 ? "PM" : "AM");
  }
  // ms positivos -> "3 h 12 min". ceil=true redondea hacia arriba (cuenta regresiva).
  function fmtDur(ms, ceil) {
    var min = ceil ? Math.ceil(ms / 60000) : Math.floor(ms / 60000);
    if (min < 1) return "menos de 1 min";
    var h = Math.floor(min / 60), r = min % 60;
    if (h === 0) return min + " min";
    return r === 0 ? h + " h" : h + " h " + r + " min";
  }
  function nombreDia(d) { return cap(DIAS[d.getDay()]); }
  function fechaCorta(d) { return d.getDate() + " de " + MESES[d.getMonth()] + " de " + d.getFullYear(); }

  var api = {
    RESET_HOUR: RESET_HOUR, DUE_WINDOW_MS: DUE_WINDOW_MS, DOSES: DOSES,
    pad2: pad2, dayKey: dayKey, cycleStart: cycleStart, cycleKey: cycleKey, doseTime: doseTime,
    freshState: freshState, syncCycle: syncCycle, toggle: toggle, doseStatus: doseStatus, headline: headline,
    fmt12: fmt12, fmtDur: fmtDur, nombreDia: nombreDia, fechaCorta: fechaCorta
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else window.MedLogic = api;
})();
