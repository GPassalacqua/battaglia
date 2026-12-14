/* tutorial_battaglia.js - Guida passo-passo multilingua per Battaglia Navale */
(function () {
  const PASSI = [
    {
      titolo: "Passo 1: La Tua Flotta e il Radar",
      testo: "A sinistra vedi la Tua Flotta con le tue 5 navi. A destra vedi il Radar Nemico, dove sono nascoste le navi dell'avversario."
    },
    {
      titolo: "Passo 2: Scegli la Sfida",
      testo: "Premi 'Sfida Bot' per giocare subito contro il computer, oppure 'Sfida 1vs1' per affrontare un altro giocatore nella tua stanza."
    },
    {
      titolo: "Passo 3: Mira e Spara",
      testo: "Quando e il tuo turno, clicca su una casella del Radar Nemico. Scoprirai se hai fatto Acqua, Colpito o Affondato!"
    },
    {
      titolo: "Passo 4: Vince chi affonda 5 navi",
      testo: "Il primo giocatore che affonda tutte e 5 le navi nemiche vince la partita. Usa il tasto Chat in basso per parlare in ogni lingua."
    }
  ];

  let indiceCorrente = 0;

  function creaModaleTutorial() {
    if (document.getElementById("modale-tutorial-battaglia")) return;

    const overlay = document.createElement("div");
    overlay.id = "modale-tutorial-battaglia";
    overlay.style.cssText = "display:none; position:fixed; inset:0; background:rgba(0,0,0,0.75); z-index:9999; align-items:center; justify-content:center; padding:15px;";

    overlay.innerHTML = `
      <div style="background:#1e293b; color:#f8fafc; border:2px solid #38bdf8; border-radius:12px; max-width:460px; width:100%; padding:20px; box-shadow:0 10px 30px rgba(0,0,0,0.6);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <strong style="color:#38bdf8; font-size:1.1em;" data-ui>Tutorial Battaglia Navale</strong>
          <button type="button" onclick="chiudiTutorialBattaglia()" style="background:#dc2626; color:#fff; border:none; border-radius:6px; padding:4px 10px; cursor:pointer; font-weight:bold;">X</button>
        </div>
        <h3 id="tut-bat-titolo" style="color:#34d399; margin:0 0 8px 0; font-size:1.05em;" data-ui></h3>
        <p id="tut-bat-testo" style="line-height:1.5; margin:0 0 16px 0; font-size:0.95em;" data-ui></p>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <button type="button" id="tut-bat-prev" onclick="cambiaPassoBattaglia(-1)" style="background:#475569; color:#fff; border:none; border-radius:6px; padding:8px 14px; cursor:pointer;" data-ui>Indietro</button>
          <span id="tut-bat-contatore" style="font-size:0.85em; color:#94a3b8;">1 / 4</span>
          <button type="button" id="tut-bat-next" onclick="cambiaPassoBattaglia(1)" style="background:#0284c7; color:#fff; border:none; border-radius:6px; padding:8px 14px; cursor:pointer; font-weight:bold;" data-ui>Avanti</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
  }

  function aggiornaVistaTutorial() {
    const passo = PASSI[indiceCorrente];
    const elTitolo = document.getElementById("tut-bat-titolo");
    const elTesto = document.getElementById("tut-bat-testo");
    const elCont = document.getElementById("tut-bat-contatore");
    const btnPrev = document.getElementById("tut-bat-prev");
    const btnNext = document.getElementById("tut-bat-next");

    if (!elTitolo) return;
    elTitolo.textContent = passo.titolo;
    elTesto.textContent = passo.testo;
    elCont.textContent = (indiceCorrente + 1) + " / " + PASSI.length;
    btnPrev.style.visibility = indiceCorrente === 0 ? "hidden" : "visible";
    btnNext.textContent = indiceCorrente === PASSI.length - 1 ? "Chiudi" : "Avanti";

    if (typeof traduciInterfaccia === "function") traduciInterfaccia();
  }

  window.apriTutorialBattaglia = function () {
    creaModaleTutorial();
    indiceCorrente = 0;
    document.getElementById("modale-tutorial-battaglia").style.display = "flex";
    aggiornaVistaTutorial();
  };

  window.chiudiTutorialBattaglia = function () {
    const el = document.getElementById("modale-tutorial-battaglia");
    if (el) el.style.display = "none";
  };

  window.cambiaPassoBattaglia = function (delta) {
    if (delta > 0 && indiceCorrente === PASSI.length - 1) {
      window.chiudiTutorialBattaglia();
      return;
    }
    indiceCorrente = Math.max(0, Math.min(PASSI.length - 1, indiceCorrente + delta));
    aggiornaVistaTutorial();
  };
})();

