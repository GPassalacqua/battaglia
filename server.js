/* Percorso: G:\Giochi\battaglia\server.js */
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const { registraEventiBattaglia } = require("./battaglia_server.js");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(express.static(__dirname));

const utentiConnessi = new Map();
const stanzeAttive = new Map();

function ottieniElencoStanze() {
  const elenco = new Array();
  for (const [nome, info] of stanzeAttive.entries()) {
    let conteggio = 0;
    for (const u of utentiConnessi.values()) {
      if (u.stanza === nome && !u.isBot) conteggio++;
    }
    elenco.push({
      nome: nome,
      gioco: "battaglia",
      protetta: Boolean(info.password),
      giocatori: conteggio,
      creatore: info.creatore || ""
    });
  }
  return elenco;
}

app.get("/api/stanze", (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.json(ottieniElencoStanze());
});

function aggiornaUtentiStanza(stanza) {
  if (!stanza) return;
  const presenti = new Array();
  for (const u of utentiConnessi.values()) {
    if (u.stanza === stanza) {
      presenti.push({ id: u.id, nome: u.nome, lingua: u.lingua, avatar: u.avatar || "" });
    }
  }
  io.to(stanza).emit("utenti_stanza", presenti);
  io.emit("lista_stanze", ottieniElencoStanze());
}

io.on("connection", (socket) => {
  registraEventiBattaglia(io, socket, utentiConnessi);

  socket.on("registra_e_entra", ({ nome, lingua, avatar, stanza, password }) => {
    const nomeOk = (nome || "Ospite").trim().slice(0, 15);
    const linguaOk = (lingua || "it").toLowerCase();
    const stanzaOk = (stanza || "Battaglia-Generale").trim().slice(0, 28);

    if (!stanzeAttive.has(stanzaOk)) {
      stanzeAttive.set(stanzaOk, { password: password || null, creatore: nomeOk });
    }

    const vecchia = utentiConnessi.get(socket.id)?.stanza;
    socket.rooms.forEach((r) => { if (r !== socket.id) socket.leave(r); });
    utentiConnessi.set(socket.id, {
      id: socket.id,
      nome: nomeOk,
      lingua: linguaOk,
      avatar: avatar || "",
      stanza: stanzaOk,
      isBot: false
    });
    socket.join(stanzaOk);
    socket.emit("ingresso_confermato", { nome: nomeOk, lingua: linguaOk, avatar: avatar || "", stanza: stanzaOk });

    if (vecchia && vecchia !== stanzaOk) aggiornaUtentiStanza(vecchia);
    aggiornaUtentiStanza(stanzaOk);
  });

  socket.on("messaggio_universale", (pacchetto) => {
    const u = utentiConnessi.get(socket.id);
    if (!u) return;
    pacchetto.mittente = `${u.avatar} ${u.nome}`.trim();
    socket.to(u.stanza).emit("nuovo_messaggio", pacchetto);
  });

  socket.on("disconnect", () => {
    const u = utentiConnessi.get(socket.id);
    if (u) {
      const st = u.stanza;
      utentiConnessi.delete(socket.id);
      aggiornaUtentiStanza(st);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("Server Battaglia Navale attivo sulla porta " + PORT));
