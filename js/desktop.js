import { configured, db, ref, set, get, onValue, connectAuth } from "./firebase.js";
import { COLORS, COLOR_KEYS, makeRoomCode, renderPips, randomIndex } from "./shared.js";

const $ = id => document.getElementById(id);
const dice = [0,1,2,3].map(i => ({box:$(`die-${i}`), pips:$(`die-${i}`).querySelector(".pip-grid")}));
const rollButton = $("roll-button");
const dialog = $("setup-dialog");
let roomId = null, blockedColor = null, rolling = false, gameReady = false;
let history = [];

function setConnection(online, label) {
  $("connection-label").textContent = label;
  document.querySelector(".topbar-right .live-dot").classList.toggle("online", online);
}
function showSetupMessage(message) { $("setup-message").textContent = message; }
function renderHistory() {
  $("roll-count").textContent = `${history.length} ${history.length===1?"lanzamiento":"lanzamientos"}`;
  const list = $("history-list");
  list.innerHTML = "";
  if (!history.length) {
    const empty = document.createElement("p");
    empty.className = "history-empty";
    empty.textContent = "Todavía no hay lanzamientos.";
    list.appendChild(empty);
    return;
  }
  history.forEach(item => {
    const row = document.createElement("div"); row.className = "history-row";
    const number = document.createElement("span"); number.className = "history-number";
    number.textContent = `#${item.number}`;
    const colors = document.createElement("span"); colors.className = "history-colors";
    item.colors.forEach(key => {
      const swatch = document.createElement("span");
      swatch.className = "history-color";
      swatch.style.backgroundColor = COLORS[key].hex;
      swatch.title = COLORS[key].name;
      colors.appendChild(swatch);
    });
    row.append(number, colors); list.appendChild(row);
  });
}
function paintDice(results) {
  results.forEach((result, i) => {
    dice[i].box.style.backgroundColor = COLORS[result.color].hex;
    dice[i].box.classList.remove("die-empty");
    renderPips(dice[i].pips, result.face);
  });
}
function subscribeRoom() {
  const roomRef = ref(db, `rooms/${roomId}`);
  onValue(ref(db, `rooms/${roomId}/secret/blockColor`), snap => {
    blockedColor = snap.val() || null;
    updateRollAvailability();
  }, error => {
    setConnection(false, "Error de permisos");
    $("roll-status").textContent = "No se pudo recibir la configuración privada.";
    console.error(error);
  });
  onValue(ref(db, `rooms/${roomId}/game`), snap => {
    const data = snap.val();
    if (!data) return;
    history = Array.isArray(data.history) ? data.history.slice().reverse() : [];
    paintDice(data.results || []);
    renderHistory();
    updateRollAvailability();
  });
  onValue(ref(db, `rooms/${roomId}/meta/controlUid`), snap => {
    const connected = !!snap.val();
    setConnection(connected, connected ? "Control conectado" : "Esperando al celular");
    gameReady = connected;
    updateRollAvailability();
    $("roll-status").textContent = connected
      ? (blockedColor ? "Todo listo. Podés lanzar los dados." : "Esperando que el control elija un color.")
      : "Abrí el control remoto en tu celular.";
  });
}
function updateRollAvailability() {
  rollButton.disabled = !gameReady || !blockedColor || rolling;
}
async function createRoom() {
  if (!configured) { showSetupMessage("Completá primero js/firebase-config.js con los datos de Firebase."); return; }
  $("create-room-button").disabled = true;
  try {
    await connectAuth();
    roomId = makeRoomCode();
    await set(ref(db, `rooms/${roomId}/meta`), {
      hostUid: (await import("./firebase.js")).auth.currentUser.uid,
      controlUid: "",
      createdAt: Date.now()
    });
    await set(ref(db, `rooms/${roomId}/game`), {results:[], history:[]});
    $("room-code-display").textContent = roomId;
    $("copy-control-link").disabled = false;
    $("copy-control-link").dataset.url = `${location.origin}${location.pathname.replace(/index\.html$/,"")}remote.html?room=${roomId}`;
    dialog.close();
    subscribeRoom();
    setConnection(true, "Partida creada");
  } catch (error) {
    console.error(error);
    showSetupMessage(error.message || "No se pudo crear la partida.");
    $("create-room-button").disabled = false;
  }
}
async function rollDice() {
  if (rolling || !blockedColor || !gameReady) return;
  rolling = true; updateRollAvailability();
  $("roll-status").textContent = "Lanzando…";
  dice.forEach(d => d.box.classList.add("rolling"));
  const start = performance.now();
  await new Promise(resolve => setTimeout(resolve, 1450));
  try {
    // Releer el bloqueo justo antes de generar los resultados: se aplica el último valor confirmado.
    const latest = (await get(ref(db, `rooms/${roomId}/secret/blockColor`))).val();
    if (!latest || !COLOR_KEYS.includes(latest)) throw new Error("El control todavía no confirmó un color.");
    blockedColor = latest;
    const allowed = COLOR_KEYS.filter(key => key !== blockedColor);
    const results = Array.from({length:4}, () => ({
      color: allowed[randomIndex(allowed.length)],
      face: randomIndex(6)+1
    }));
    if (results.some(r => r.color === blockedColor)) throw new Error("Validación de color fallida.");
    const old = (await get(ref(db, `rooms/${roomId}/game`))).val() || {history:[]};
    const previous = Array.isArray(old.history) ? old.history : [];
    const number = previous.length ? Math.max(...previous.map(x => x.number || 0))+1 : 1;
    const entry = {number, colors:results.map(r=>r.color), at:Date.now()};
    await set(ref(db, `rooms/${roomId}/game`), {
      results,
      history:[...previous, entry].slice(-50)
    });
    $("roll-status").textContent = `Lanzamiento #${number} completado.`;
  } catch (error) {
    console.error(error);
    $("roll-status").textContent = "No se pudo completar el lanzamiento. Revisá la conexión.";
  } finally {
    dice.forEach(d => d.box.classList.remove("rolling"));
    rolling = false; updateRollAvailability();
  }
}

$("create-room-button").addEventListener("click", createRoom);
rollButton.addEventListener("click", rollDice);
$("copy-control-link").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("copy-control-link").dataset.url);
    $("copy-control-link").textContent = "Enlace copiado ✓";
  } catch { $("copy-control-link").textContent = $("copy-control-link").dataset.url; }
});
if (!configured) {
  setConnection(false, "Falta configurar Firebase");
  dialog.showModal();
} else {
  connectAuth().then(()=>dialog.showModal()).catch(err=>{setConnection(false,"Sin conexión");showSetupMessage(err.message);dialog.showModal();});
}
