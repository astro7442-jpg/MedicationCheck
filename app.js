(function () {
  "use strict";

  var L = window.MedLogic;
  var KEY = "medicina_state_v1";

  var dayName = document.getElementById("dayName");
  var dayDate = document.getElementById("dayDate");
  var nowTime = document.getElementById("nowTime");
  var headlineEl = document.getElementById("headline");
  var hKicker = document.getElementById("hKicker");
  var hMain = document.getElementById("hMain");
  var hSub = document.getElementById("hSub");
  var segsEl = document.getElementById("segs");
  var progressText = document.getElementById("progressText");
  var dosesEl = document.getElementById("doses");
  var offlineEl = document.getElementById("offlineStatus");

  function setText(el, t) { if (el.textContent !== t) el.textContent = t; }
  function setClass(el, c) { if (el.className !== c) el.className = c; }

  // ---------- estado guardado en el teléfono ----------
  function loadState(now) {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY));
      if (raw && typeof raw.cycle === "string" && raw.taken && typeof raw.taken === "object") {
        var taken = {};
        L.DOSES.forEach(function (d) {
          var v = raw.taken[d.id];
          if (typeof v === "number" && isFinite(v)) taken[d.id] = v;
        });
        return L.syncCycle({ cycle: raw.cycle, taken: taken }, now);
      }
    } catch (e) { /* estado corrupto o sin almacenamiento: se empieza limpio */ }
    return L.freshState(now);
  }
  function saveState() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* sin almacenamiento */ }
  }

  var state = loadState(new Date());
  var cards = [];
  var segs = [];

  // ---------- construir pantalla ----------
  function build() {
    L.DOSES.forEach(function (dose) {
      var seg = document.createElement("span");
      seg.className = "seg";
      segsEl.appendChild(seg);
      segs.push(seg);

      var art = document.createElement("article");
      art.className = "dose";
      art.innerHTML =
        '<div class="dose__info">' +
          '<div class="dose__period"></div>' +
          '<div class="dose__time"></div>' +
          '<div class="dose__status"></div>' +
        "</div>" +
        '<button type="button" class="toggle" role="switch" aria-checked="false">' +
          '<span class="toggle__track"><span class="toggle__knob"></span></span>' +
          '<span class="toggle__label">MARCAR</span>' +
        "</button>";
      var q = function (s) { return art.querySelector(s); };
      q(".dose__period").textContent = dose.period.toUpperCase();
      q(".dose__time").textContent = dose.label;
      var btn = q(".toggle");
      btn.setAttribute("data-id", dose.id);
      btn.setAttribute("aria-label", "Marcar la toma de las " + dose.label);
      dosesEl.appendChild(art);
      cards.push({ dose: dose, el: art, status: q(".dose__status"), btn: btn, knob: q(".toggle__knob"), label: q(".toggle__label") });
    });
  }

  function statusText(st) {
    if (st.kind === "taken") return "Tomado a las " + L.fmt12(new Date(st.at));
    if (st.kind === "upcoming") return "Pendiente · en " + L.fmtDur(-st.delta, true);
    if (st.kind === "due") return st.delta < 60000 ? "¡Es hora!" : "¡Es hora! · hace " + L.fmtDur(st.delta);
    return "Atrasada · hace " + L.fmtDur(st.delta);
  }

  // ---------- pintar ----------
  function paint(now) {
    setText(dayName, L.nombreDia(now).toUpperCase());
    setText(dayDate, L.fechaCorta(now));
    setText(nowTime, L.fmt12(now));

    var count = 0;
    cards.forEach(function (c, i) {
      var st = L.doseStatus(c.dose, state, now);
      var taken = st.kind === "taken";
      if (taken) count++;
      setClass(c.el, "dose dose--" + st.kind);
      setText(c.status, statusText(st));
      c.btn.setAttribute("aria-checked", taken ? "true" : "false");
      setText(c.knob, taken ? "✓" : "");
      setText(c.label, taken ? "TOMADO" : "MARCAR");
      setClass(segs[i], "seg" + (taken ? " seg--on" : ""));
    });
    setText(progressText, count + " de " + L.DOSES.length + " tomas de hoy");

    var h = L.headline(state, now);
    var kicker, main, sub;
    if (h.kind === "done") {
      kicker = "Todo al día"; main = "✓ Completo"; sub = "Ya marcaste todas las tomas de hoy.";
    } else if (h.kind === "upcoming") {
      kicker = "Próxima toma"; main = h.dose.label; sub = "en " + L.fmtDur(-h.delta, true);
    } else if (h.kind === "due") {
      kicker = "¡Es hora!"; main = h.dose.label; sub = "Toca tomar tu medicamento.";
    } else {
      kicker = "Toma atrasada"; main = h.dose.label; sub = "Hace " + L.fmtDur(h.delta) + " · aún sin marcar.";
    }
    setClass(headlineEl, "headline headline--" + h.kind);
    setText(hKicker, kicker); setText(hMain, main); setText(hSub, sub);
  }

  function tick() {
    var now = new Date();
    var synced = L.syncCycle(state, now);
    if (synced !== state) { state = synced; saveState(); }   // nuevo día de tomas: se reinician las marcas
    paint(now);
  }
  function loop() {
    tick();
    setTimeout(loop, 1000 - (Date.now() % 1000) + 15);
  }

  // ---------- activar / desactivar una toma ----------
  dosesEl.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest(".toggle") : null;
    if (!btn) return;
    var now = new Date();
    state = L.syncCycle(state, now);
    state = L.toggle(state, btn.getAttribute("data-id"), now.getTime());
    saveState();
    paint(now);
  });

  // ---------- ¿quedó guardada para usarse sin internet? ----------
  var standalone = window.navigator.standalone === true ||
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);

  function setOffline(kind, text) {
    offlineEl.className = "offline" + (kind ? " offline--" + kind : "");
    offlineEl.textContent = text;
  }

  function checkOffline(tries) {
    if (!("serviceWorker" in navigator) || !window.caches) {
      setOffline("warn", "Este navegador no permite guardarla para usar sin internet.");
      return;
    }
    var urls = ["./index.html", "./logic.js", "./app.js", "./styles.css", "./manifest.webmanifest"];
    Promise.all([
      navigator.serviceWorker.getRegistration(),
      Promise.all(urls.map(function (u) { return caches.match(u, { ignoreSearch: true }); }))
    ]).then(function (r) {
      var active = r[0] && r[0].active;
      var saved = r[1].every(Boolean);
      if (active && saved) {
        setOffline("ok", standalone
          ? "✓ Lista para usar sin internet"
          : "✓ Guardada en Safari. Para usarla como app: Compartir → Agregar a inicio y ábrela desde el ícono, con internet, una vez.");
      } else if (tries > 0) {
        setOffline("", "Guardando para usar sin internet… mantén la app abierta unos segundos.");
        setTimeout(function () { checkOffline(tries - 1); }, 2000);
      } else {
        setOffline("warn", "Aún no está guardada para usar sin internet. Ábrela con internet y espera unos segundos.");
      }
    }).catch(function () {
      setOffline("warn", "No se pudo comprobar el modo sin internet.");
    });
  }

  // ---------- arranque ----------
  build();
  loop();
  document.addEventListener("visibilitychange", function () { if (!document.hidden) tick(); });
  window.addEventListener("pageshow", tick);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./service-worker.js")
        .then(function () { checkOffline(8); })
        .catch(function () { setOffline("warn", "No se pudo activar el modo sin internet. Abre la app con internet."); });
    });
  } else {
    setOffline("warn", "Este navegador no permite guardarla para usar sin internet.");
  }
})();
