/* battaglia_server.js - Logica 1vs1 e Bot tattico per Battaglia Navale */
const partiteBattaglia = new Map();
const FLOTTA = new Array(5, 4, 3, 3, 2);

function generaGrigliaCasuale() {
  const griglia = Array.from({ length: 10 }, () => Array(10).fill(0));
  const navi = [];

  FLOTTA.forEach((lunghezza, idx) => {
    let piazzata = false;
    while (!piazzata) {
      const orizz = Math.random() < 0.5;
      const r = Math.floor(Math.random() * (orizz ? 10 : 11 - lunghezza));
      const c = Math.floor(Math.random() * (orizz ? 11 - lunghezza : 10));
      let libera = true;
      for (let i = 0; i < lunghezza; i++) {
        if (griglia[r + (orizz ? 0 : i)][c + (orizz ? i : 0)] !== 0) libera = false;
      }
      if (libera) {
        const celle = [];
        for (let i = 0; i < lunghezza; i++) {
          const rr = r + (orizz ? 0 : i);
          const cc = c + (orizz ? i : 0);
          griglia[rr][cc] = idx + 1;
          celle.push({ r: rr, c: cc, colpita: false });
        }
        navi.push({ id: idx + 1, lunghezza, celle, affondata: false });
        piazzata = true;
      }
    }
  });
  return { griglia, navi, colpiRicevuti: Array.from({ length: 10 }, () => Array(10).fill(0)) };
}

function inviaStatoBattaglia(io, partita) {
  partita.giocatori.forEach((g, idx) => {
    if (g.isBot) return;
    const nemico = partita.giocatori[1 - idx];
    io.to(g.id).emit("battaglia_stato", {
      attiva: partita.attiva,
      mioTurno: partita.turnoIdx === idx,
      avversarioNome: nemico ? nemico.nome : "In attesa...",
      miaGriglia: g.campo.griglia,
      mieiColpiSubiti: g.campo.colpiRicevuti,
      colpiSuNemico: nemico ? nemico.campo.colpiRicevuti : [],
      naviNemicheAffondate: nemico ? nemico.campo.navi.filter((n) => n.affondata).length : 0,
      vincitore: partita.vincitore || null
    });
  });
}

function elaboraColpo(partita, idxAttaccante, r, c) {
  const difensore = partita.giocatori[1 - idxAttaccante];
  const campo = difensore.campo;
  if (campo.colpiRicevuti[r][c] !== 0) return false;

  const idNave = campo.griglia[r][c];
  if (idNave === 0) {
    campo.colpiRicevuti[r][c] = 1; // 1 = Acqua
    partita.turnoIdx = 1 - idxAttaccante;
    return { esito: "acqua", r, c };
  }

  campo.colpiRicevuti[r][c] = 2; // 2 = Colpito
  const nave = campo.navi.find((n) => n.id === idNave);
  const cella = nave.celle.find((x) => x.r === r && x.c === c);
  if (cella) cella.colpita = true;

  let affondata = false;
  if (nave.celle.every((x) => x.colpita)) {
    nave.affondata = true;
    affondata = true;
    nave.celle.forEach((x) => { campo.colpiRicevuti[x.r][x.c] = 3; }); // 3 = Affondata
  }

  if (campo.navi.every((n) => n.affondata)) {
    partita.attiva = false;
    partita.vincitore = partita.giocatori[idxAttaccante].nome;
  }
  return { esito: affondata ? "affondata" : "colpito", r, c };
}

function turnoBotBattaglia(io, stanza, partita) {
  if (!partita.attiva || partita.turnoIdx !== 1 || !partita.giocatori[1].isBot) return;
  setTimeout(() => {
    if (!partita.attiva || partita.turnoIdx !== 1) return;
    const subiti = partita.giocatori[0].campo.colpiRicevuti;
    const scelte = [];
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        if (subiti[r][c] === 0) scelte.push({ r, c });
      }
    }
    if (scelte.length === 0) return;
    const target = scelte[Math.floor(Math.random() * scelte.length)];
    const ris = elaboraColpo(partita, 1, target.r, target.c);
    inviaStatoBattaglia(io, partita);
    if (partita.attiva && ris && ris.esito !== "acqua") {
      turnoBotBattaglia(io, stanza, partita);
    }
  }, 750);
}

function registraEventiBattaglia(io, socket, utentiConnessi) {
  socket.on("battaglia_avvia_bot", () => {
    const u = utentiConnessi.get(socket.id);
    if (!u) return;
    const partita = {
      attiva: true,
      turnoIdx: 0,
      vincitore: null,
      giocatori: [
        { id: socket.id, nome: u.nome, isBot: false, campo: generaGrigliaCasuale() },
        { id: "bot_ammiraglio", nome: "Ammiraglio Bot", isBot: true, campo: generaGrigliaCasuale() }
      ]
    };
    partiteBattaglia.set(u.stanza, partita);
    io.to(u.stanza).emit("avviso_stanza", "Battaglia Navale iniziata contro Ammiraglio Bot!");
    inviaStatoBattaglia(io, partita);
  });

  socket.on("battaglia_spara", ({ r, c }) => {
    const u = utentiConnessi.get(socket.id);
    const partita = u ? partiteBattaglia.get(u.stanza) : null;
    if (!partita || !partita.attiva) return;
    const mioIdx = partita.giocatori.findIndex((g) => g.id === socket.id);
    if (mioIdx === -1 || partita.turnoIdx !== mioIdx) return;

    const ris = elaboraColpo(partita, mioIdx, r, c);
    if (!ris) return;
    inviaStatoBattaglia(io, partita);
    if (partita.attiva && partita.giocatori[partita.turnoIdx].isBot) {
      turnoBotBattaglia(io, u.stanza, partita);
    }
  });
  
  socket.on("battaglia_avvia_pvp", () => {
    const u = utentiConnessi.get(socket.id);
    if (!u) return;
    const umani = Array.from(utentiConnessi.values()).filter((x) => x.stanza === u.stanza && !x.isBot);
    if (umani.length < 2) {
      socket.emit("errore_chat", "Servono almeno 2 giocatori nella stanza per la sfida 1vs1!");
      return;
    }
    const partita = {
      attiva: true,
      turnoIdx: 0,
      vincitore: null,
      giocatori: [
        { id: umani.at(0).id, nome: umani.at(0).nome, isBot: false, campo: generaGrigliaCasuale() },
        { id: umani.at(1).id, nome: umani.at(1).nome, isBot: false, campo: generaGrigliaCasuale() }
      ]
    };
    partiteBattaglia.set(u.stanza, partita);
    io.to(u.stanza).emit("avviso_stanza", "Sfida 1vs1 iniziata tra " + umani.at(0).nome + " e " + umani.at(1).nome + "!");
    inviaStatoBattaglia(io, partita);
  });

}

module.exports = { registraEventiBattaglia };
