import { configured, db, ref, get, set, update, onValue, runTransaction, connectAuth } from "./firebase.js";
import { COLORS, COLOR_KEYS } from "./shared.js";

const $ = id => document.getElementById(id);
let roomId = new URLSearchParams(location.search).get("room") || "";
let selectedColor = null, joined = false, currentRoomRef = null;
$("room-input").value = roomId.toUpperCase();

function status(online, text) {
  $("remote-connection").textContent = text;
  $("remote-live-dot").classList.toggle("online", online);
}
function message(text, good=false) {
  $("apply-message").textContent = text;
  $("apply-message").style.color = good ? "#168653" : "#858b96";
}
function chooseColor(key) {
  selectedColor = key;
  document.querySelectorAll(".color-option").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.color === key));
  });
  $("apply-button").disabled = !joined;
  message(`Seleccionado: ${COLORS[key].name}. Confirmá para aplicar.`);
}
document.querySelectorAll(".color-option").forEach(button =>
  button.addEventListener("click", () => chooseColor(button.dataset.color))
);

async function joinRoom() {
  roomId = $("room-input").value.trim().toUpperCase();
  $("join-message").textContent = "";
  if (!/^[A-HJ-NP-Z2-9]{10}$/.test(roomId)) {
    $("join-message").textContent = "El código debe tener 10 caracteres.";
    return;
  }
  if (!configured) { $("join-message").textContent = "Falta configurar Firebase en js/firebase-config.js."; return; }
  $("join-button").disabled = true;
  try {
    const user = await connectAuth();
    currentRoomRef = ref(db, `rooms/${roomId}`);
    const metaRef = ref(db, `rooms/${roomId}/meta`);
    const metaSnap = await get(metaRef);
    if (!metaSnap.exists()) throw new Error("No encontramos esa partida. Revisá el código.");
    const meta = metaSnap.val();
    if (meta.controlUid && meta.controlUid !== user.uid) throw new Error("Esta partida ya tiene otro control conectado.");
    if (!meta.controlUid) {
      const claim = await runTransaction(metaRef, current => {
        if (!current || (current.controlUid && current.controlUid !== user.uid)) return;
        current.controlUid = user.uid;
        return current;
      });
      if (!claim.committed) throw new Error("Otro control se conectó primero. Volvé a intentar con otra partida.");
    }
    joined = true;
    $("join-panel").hidden = true;
    $("control-panel").hidden = false;
    $("connected-room-code").textContent = roomId;
    status(true, "Conectado");
    onValue(ref(db, `rooms/${roomId}/meta/controlUid`), snap => {
      const stillConnected = snap.val() === user.uid;
      status(stillConnected, stillConnected ? "Conectado" : "Control desconectado");
      $("apply-button").disabled = !stillConnected || !selectedColor;
    });
    const existing = await get(ref(db, `rooms/${roomId}/secret/blockColor`));
    if (existing.exists() && COLOR_KEYS.includes(existing.val())) chooseColor(existing.val());
    message("Conectado. Elegí y confirmá el color prohibido.", true);
  } catch (error) {
    console.error(error);
    $("join-message").textContent = error.message || "No se pudo conectar.";
    status(false, "Sin conexión");
    $("join-button").disabled = false;
  }
}
async function applyColor() {
  if (!joined || !selectedColor) return;
  $("apply-button").disabled = true;
  try {
    await set(ref(db, `rooms/${roomId}/secret/blockColor`), selectedColor);
    message("Color aplicado correctamente ✓", true);
  } catch (error) {
    console.error(error);
    message("No se pudo aplicar. Revisá la conexión.");
  } finally {
    $("apply-button").disabled = false;
  }
}
async function disconnect() {
  try {
    const user = await connectAuth();
    const metaRef = ref(db, `rooms/${roomId}/meta`);
    await runTransaction(metaRef, current => {
      if (current && current.controlUid === user.uid) current.controlUid = "";
      return current;
    });
  } catch (error) { console.warn(error); }
  location.href = "./remote.html";
}
$("join-button").addEventListener("click", joinRoom);
$("apply-button").addEventListener("click", applyColor);
$("disconnect-button").addEventListener("click", disconnect);
$("room-input").addEventListener("keydown", e => { if(e.key==="Enter") joinRoom(); });
if (!configured) status(false, "Configurar Firebase");
