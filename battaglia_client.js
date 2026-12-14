/* battaglia_client.js - Interfaccia griglie 10x10 e comandi Battaglia Navale */
(function () {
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
        cn.onclick = () => {
          if (window.socket) window.socket.emit("battaglia_spara", { r, c });
        };
        nemica.appendChild(cn);
      }
    }
  }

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
          if (subito === 1) { cm.classList.add("acqua"); cm.innerHTML = "&#183;"; }
          else if (subito === 2) { cm.classList.add("colpito"); cm.innerHTML = "&#10006;"; }
          else if (subito === 3) { cm.classList.add("affondato"); cm.innerHTML = "&#128293;"; }
        }

        const cn = document.getElementById("nem_" + r + "_" + c);
        if (cn) {
          cn.className = "cella-mare radar";
          cn.innerHTML = "";
          const esito = stato.colpiSuNemico && stato.colpiSuNemico.at(r) ? stato.colpiSuNemico.at(r).at(c) : 0;
          if (esito === 1) { cn.classList.add("acqua"); cn.innerHTML = "&#183;"; }
          else if (esito === 2) { cn.classList.add("colpito"); cn.innerHTML = "&#10006;"; }
          else if (esito === 3) { cn.classList.add("affondato"); cn.innerHTML = "&#128293;"; }
        }
      }
    }
  }

  function collegaBattaglia() {
    creaCelleVuote();
    const btnBot = document.getElementById("btn-battaglia-bot");
    const btnPvp = document.getElementById("btn-battaglia-pvp");
    if (btnBot) btnBot.onclick = () => window.socket && window.socket.emit("battaglia_avvia_bot");
    if (btnPvp) btnPvp.onclick = () => window.socket && window.socket.emit("battaglia_avvia_pvp");

    if (!window.socket && typeof io === "function") window.socket = io();
    if (!window.socket) { setTimeout(collegaBattaglia, 200); return; }

    window.socket.on("battaglia_stato", (stato) => {
      const info = document.getElementById("battaglia-stato-info");
      const punti = document.getElementById("battaglia-punteggio");
      aggiornaGriglie(stato);

      if (punti) punti.textContent = "Navi affondate: " + stato.naviNemicheAffondate + " / 5";
      if (!info) return;

      if (!stato.attiva && stato.vincitore) {
        info.innerHTML = `<b style="color:#facc15;">PARTITA FINITA! Vincitore: ${stato.vincitore}</b>`;
      } else if (stato.mioTurno) {
        info.innerHTML = `<b style="color:#4ade80;">E IL TUO TURNO!</b> Spara sul radar contro <b>${stato.avversarioNome}</b>`;
      } else {
        info.innerHTML = `Turno di <b>${stato.avversarioNome}</b>... attendi il colpo.`;
      }
    });
  }

  window.addEventListener("DOMContentLoaded", collegaBattaglia);
})();
