/* Percorso: G:\Giochi\battaglia\battaglia_client.js */
(function () {
  let precColpiNemico = null;
  let precColpiMiei = null;
  let eventiAgganciati = false;

    function getSocketAttivo() {
    if (window.socket) return window.socket;
    if (typeof socket !== "undefined" && socket) {
      window.socket = socket;
      return socket;
    }
    return null;
  }

  function creaSvgAnimazione(tipo, etichetta) {
    if (tipo === "acqua") {
      return `
        <svg class="anim-spruzzo" width="84" height="58" viewBox="0 0 100 70">
          <ellipse cx="50" cy="56" rx="34" ry="7" fill="none" stroke="#7dd3fc" stroke-width="2.5"/>
          <ellipse cx="50" cy="56" rx="20" ry="4" fill="none" stroke="#bae6fd" stroke-width="2"/>
          <path d="M50 54 Q46 28 32 18 Q44 32 48 54 Z" fill="#38bdf8"/>
          <path d="M50 54 Q54 28 68 18 Q56 32 52 54 Z" fill="#38bdf8"/>
          <path d="M50 54 Q50 20 50 10 Q53 30 51 54 Z" fill="#e0f2fe"/>
          <circle cx="28" cy="14" r="3" fill="#bae6fd"/>
          <circle cx="72" cy="14" r="3" fill="#bae6fd"/>
          <circle cx="50" cy="6" r="3.5" fill="#ffffff"/>
        </svg>
        <div style="color:#7dd3fc; margin-top:2px;">${etichetta}</div>`;
    }
    if (tipo === "colpito") {
      return `
        <svg class="anim-esplosione" width="84" height="58" viewBox="0 0 100 70">
          <polygon points="50,6 58,24 78,16 66,34 86,44 64,48 70,64 50,52 30,64 36,48 14,44 34,34 22,16 42,24" fill="#ea580c"/>
          <polygon points="50,14 56,28 70,22 61,35 74,42 58,45 62,56 50,48 38,56 42,45 26,42 39,35 30,22 44,28" fill="#facc15"/>
          <circle cx="50" cy="36" r="9" fill="#fef08a"/>
        </svg>
        <div style="color:#fdba74; margin-top:2px;">${etichetta}</div>`;
    }
    return `
      <svg class="anim-fiammata" width="84" height="58" viewBox="0 0 100 70">
        <path d="M50 6 C64 22 76 34 70 52 C66 62 34 62 30 52 C24 34 36 22 50 6 Z" fill="#dc2626"/>
        <path d="M50 16 C60 28 66 38 62 52 C59 59 41 59 38 52 C34 38 40 28 50 16 Z" fill="#f97316"/>
        <path d="M50 28 C56 36 59 43 56 52 C54 56 46 56 44 52 C41 43 44 36 50 28 Z" fill="#fde047"/>
      </svg>
      <div style="color:#fca5a5; margin-top:2px;">${etichetta}</div>`;
  }

  function trovaUltimoColpo(prec, att) {
    if (!Array.isArray(att) || att.length === 0) return null;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        const vAtt = att[r] ? att[r][c] : 0;
        const vPrec = (prec && prec[r]) ? prec[r][c] : 0;
        if (vAtt !== vPrec && vAtt > 0) return { r, c, val: vAtt };
      }
    }
    return null;
  }

  function aggiungiLogBattaglia(testo) {
    const box = document.getElementById("log-battaglia");
    if (!box) return;
    const ora = new Date().toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const riga = document.createElement("div");
    riga.style.borderBottom = "1px solid #1e293b";
    riga.style.padding = "3px 0";
    riga.textContent = "[" + ora + "] " + testo;
    box.prepend(riga);
  }

  function mostraSetupOSidebarGioco(inGioco) {
    const setupArea = document.getElementById("setup-area");
    const gameArea = document.getElementById("game-area");
    if (setupArea) setupArea.style.display = inGioco ? "none" : "flex";
    if (gameArea) gameArea.style.display = inGioco ? "flex" : "none";
  }

  function creaCelleVuote() {
    const mia = document.getElementById("griglia-mia");
    const nemica = document.getElementById("griglia-nemico");
    if (!mia || !nemica) return;
    mia.innerHTML = "";
    nemica.innerHTML = "";

    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        const cm = document.createElement("div");
        cm.className = "cella-mare";
        cm.id = "mia_" + r + "_" + c;
        mia.appendChild(cm);

        const cn = document.createElement("div");
        cn.className = "cella-mare radar";
        cn.id = "nem_" + r + "_" + c;
        cn.onclick = function() {
          if (window.socket) window.socket.emit("battaglia_spara", { r, c });
        };
        nemica.appendChild(cn);
      }
    }
  }

/* seconda parte */
  function aggiornaGriglie(stato) {
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        const cm = document.getElementById("mia_" + r + "_" + c);
        if (cm) {
          cm.className = "cella-mare";
          cm.innerHTML = "";
          const haNave = stato.miaGriglia && stato.miaGriglia.at(r) && stato.miaGriglia.at(r).at(c) > 0;
          const subito = stato.mieiColpiSubiti && stato.mieiColpiSubiti.at(r) ? stato.mieiColpiSubiti.at(r).at(c) : 0;
          if (haNave) cm.classList.add("nave");
          if (subito === 1) { cm.classList.add("acqua"); cm.innerHTML = "&middot;"; }
          else if (subito === 2) { cm.classList.add("colpito"); cm.innerHTML = "X"; }
          else if (subito === 3) { cm.classList.add("affondato"); cm.innerHTML = "!"; }
        }

        const cn = document.getElementById("nem_" + r + "_" + c);
        if (cn) {
          cn.className = "cella-mare radar";
          cn.innerHTML = "";
          const esito = stato.colpiSuNemico && stato.colpiSuNemico.at(r) ? stato.colpiSuNemico.at(r).at(c) : 0;
          if (esito === 1) { cn.classList.add("acqua"); cn.innerHTML = "&middot;"; }
          else if (esito === 2) { cn.classList.add("colpito"); cn.innerHTML = "X"; }
          else if (esito === 3) { cn.classList.add("affondato"); cn.innerHTML = "!"; }
        }
      }
    }
  }

  function renderElencoStanze(lista) {
    const box = document.getElementById("elenco-stanze-battaglia");
    if (!box) return;
    const stanzeBatt = (Array.isArray(lista) ? lista : []).filter((s) => s.gioco === "battaglia");
    if (stanzeBatt.length === 0) {
      box.innerHTML = "<div style='color:#475569;'>Nessun altro tavolo aperto. Creane uno!</div>";
      return;
    }
    box.innerHTML = "";
    stanzeBatt.forEach((st) => {
      const riga = document.createElement("div");
      riga.style.cssText = "display:flex; justify-content:space-between; align-items:center; padding:4px; background:#fff; border-radius:5px; margin-bottom:4px;";
      const pieni = (st.giocatori || 0) >= 2;
      const info = document.createElement("span");
      info.textContent = st.nome + " (" + (st.giocatori || 0) + "/2)";
      const btn = document.createElement("button");
      btn.textContent = pieni ? "Piena" : "Entra";
      btn.disabled = pieni;
      btn.style.background = pieni ? "#94a3b8" : "#16a34a";
      btn.style.padding = "3px 7px";
      btn.onclick = () => {
        const u = new URL(window.location.href);
        u.searchParams.set("stanza", st.nome);
        window.location.href = u.toString();
      };
      riga.appendChild(info);
      riga.appendChild(btn);
      box.appendChild(riga);
    });
  }

  function richiediStanze() {
    if (window.socket) window.socket.emit("richiedi_stanze_gioco", "battaglia");
    fetch("/api/stanze?gioco=battaglia")
      .then((r) => r.json())
      .then((lista) => renderElencoStanze(lista))
      .catch(() => {});
  }

  /* parte terza */
    function gestisciStatoBattaglia(stato) {
    mostraSetupOSidebarGioco(true);
    const info = document.getElementById("battaglia-stato-info");
    const turnoSide = document.getElementById("turno-sidebar-batt");
    const animBox = document.getElementById("animazione-colpo-batt");
    const punti = document.getElementById("battaglia-punteggio");

    const colpoMio = trovaUltimoColpo(precColpiNemico, stato.colpiSuNemico);
    const colpoSubito = trovaUltimoColpo(precColpiMiei, stato.mieiColpiSubiti);
    precColpiNemico = JSON.parse(JSON.stringify(stato.colpiSuNemico || []));
    precColpiMiei = JSON.parse(JSON.stringify(stato.mieiColpiSubiti || []));

    aggiornaGriglie(stato);
    if (punti) punti.textContent = "Navi affondate: " + stato.naviNemicheAffondate + " / 5";

    if (animBox) {
      const evento = colpoMio || colpoSubito;
      const chi = colpoMio ? "Tuo tiro" : "Fuoco nemico";
      const coord = evento ? (" (" + String.fromCharCode(65 + evento.r) + (evento.c + 1) + ")") : "";
      if (evento) {
        if (evento.val === 1) {
          animBox.innerHTML = creaSvgAnimazione("acqua", chi + coord + ": ACQUA!");
          aggiungiLogBattaglia(chi + coord + ": spruzzo nell'oceano (Acqua).");
        } else if (evento.val === 2) {
          animBox.innerHTML = creaSvgAnimazione("colpito", chi + coord + ": COLPITO!");
          aggiungiLogBattaglia(chi + coord + ": esplosione! Nave colpita!");
        } else if (evento.val === 3) {
          animBox.innerHTML = creaSvgAnimazione("affondato", chi + coord + ": AFFONDATA!");
          aggiungiLogBattaglia(chi + coord + ": fiammata! Nave affondata!");
        }
      }
    }

    if (!stato.attiva && stato.vincitore) {
      if (info) info.innerHTML = `<b style="color:#facc15;">PARTITA FINITA! Vincitore: ${stato.vincitore}</b>`;
      if (turnoSide) turnoSide.innerHTML = `<span style="color:#facc15;">Vince: ${stato.vincitore}</span>`;
      aggiungiLogBattaglia("Partita terminata! Vincitore: " + stato.vincitore);
    } else if (stato.mioTurno) {
      if (info) info.innerHTML = `<b style="color:#4ade80;">E IL TUO TURNO!</b> Spara contro <b>${stato.avversarioNome}</b>`;
      if (turnoSide) turnoSide.innerHTML = `<span style="color:#4ade80;">Tuo Turno</span>`;
    } else {
      if (info) info.innerHTML = `Turno di <b>${stato.avversarioNome}</b>... attendi il colpo.`;
      if (turnoSide) turnoSide.innerHTML = `<span style="color:#fbbf24;">Turno di ${stato.avversarioNome}</span>`;
    }
  }

  function collegaBattaglia() {
    creaCelleVuote();
    const btnBot = document.getElementById("btn-battaglia-bot");
    const btnPvp = document.getElementById("btn-battaglia-pvp");
    const btnTorna = document.getElementById("btn-torna-setup-batt");
    const btnCreaSt = document.getElementById("btn-crea-stanza-batt");
    const btnAggSt = document.getElementById("btn-aggiorna-stanze-batt");

    if (btnBot) btnBot.onclick = () => {
      precColpiNemico = null; precColpiMiei = null;
      const log = document.getElementById("log-battaglia"); if (log) log.innerHTML = "";
      const s = getSocketAttivo();
      if (s) s.emit("battaglia_avvia_bot");
    };
    if (btnPvp) btnPvp.onclick = () => {
      precColpiNemico = null; precColpiMiei = null;
      const log = document.getElementById("log-battaglia"); if (log) log.innerHTML = "";
      const s = getSocketAttivo();
      if (s) s.emit("battaglia_avvia_pvp");
    };
    if (btnTorna) btnTorna.onclick = () => mostraSetupOSidebarGioco(false);
    if (btnAggSt) btnAggSt.onclick = () => richiediStanze();
    if (btnCreaSt) btnCreaSt.onclick = () => {
      const inp = document.getElementById("input-nuova-stanza-batt");
      const nome = (inp ? inp.value : "").trim();
      if (!nome) return alert("Scrivi il nome della stanza!");
      const u = new URL(window.location.href);
      u.searchParams.set("stanza", nome);
      window.location.href = u.toString();
    };

    function agganciaSocket() {
      const s = getSocketAttivo();
      if (!s) { setTimeout(agganciaSocket, 250); return; }
      if (eventiAgganciati) return;
      eventiAgganciati = true;
      richiediStanze();
      s.on("elenco_stanze_gioco", renderElencoStanze);
      s.on("lista_stanze", renderElencoStanze);
      s.on("battaglia_stato", gestisciStatoBattaglia);
    }
    agganciaSocket();
  }

  window.addEventListener("DOMContentLoaded", collegaBattaglia);
})();

