/**
 * Pizarra de Hockey 3-5-2 — Despedida de Año
 * Ruta pública: / (Solo lectura, sin controles de edición)
 * Ruta desarrollo: /choco (Carga y edición completa de jugadores)
 */

// Si configurás Firebase Realtime Database, pegá tu URL acá para que todos los que entren al link la usen directo:
const DEFAULT_FIREBASE_URL = "";

const STORAGE_KEY = "hockey_despedida_state_v1";
const FIREBASE_URL_KEY = "hockey_firebase_url";

// Definición táctica 3-5-2 (11 posiciones por cancha)
const FORMATION_352 = [
  { id: "GK",  line: "GK",  role: "ARQ", label: "Arquero",     x: 50, y: 91 },
  { id: "DEF1", line: "DEF", role: "DEF", label: "Stopper Izq", x: 22, y: 74 },
  { id: "DEF2", line: "DEF", role: "DEF", label: "Líbero",      x: 50, y: 77 },
  { id: "DEF3", line: "DEF", role: "DEF", label: "Stopper Der", x: 78, y: 74 },
  { id: "MID1", line: "MID", role: "VOL", label: "Carrilero Izq", x: 13, y: 50 },
  { id: "MID2", line: "MID", role: "VOL", label: "Volante Izq",   x: 33, y: 55 },
  { id: "MID3", line: "MID", role: "VOL", label: "Volante Cen",   x: 50, y: 47 },
  { id: "MID4", line: "MID", role: "VOL", label: "Volante Der",   x: 67, y: 55 },
  { id: "MID5", line: "MID", role: "VOL", label: "Carrilero Der", x: 87, y: 50 },
  { id: "FWD1", line: "FWD", role: "DEL", label: "Delantero Izq", x: 35, y: 23 },
  { id: "FWD2", line: "FWD", role: "DEL", label: "Delantero Der", x: 65, y: 23 }
];

function createInitialState() {
  return {
    event: {
      title: "Partido de Hockey — Despedida de Año",
      meta: "Sábado • 19:00 hs • Cancha Sintética",
      teamAName: "Equipo A — Celeste",
      teamBName: "Equipo B — Naranja"
    },
    teams: {
      A: {},
      B: {}
    },
    bench: [],
    updatedAt: Date.now()
  };
}

let state = createInitialState();
let isDevMode = false;
let guestPreview = false;
let firebaseUrl = (DEFAULT_FIREBASE_URL || localStorage.getItem(FIREBASE_URL_KEY) || "").replace(/\/$/, "");
let pollTimer = null;

// Detección de modo desarrollo (/choco o #choco)
function detectDevRoute() {
  const rootEl = document.getElementById("app");
  const attrMode = rootEl ? rootEl.getAttribute("data-route-mode") : "public";
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return (
    attrMode === "choco" ||
    path.endsWith("/choco") ||
    path.endsWith("/choco/") ||
    hash === "#choco"
  );
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.remove("hidden");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.add("hidden"), 2600);
}

function updateSyncBadge(live) {
  const badge = document.getElementById("syncBadge");
  const text = document.getElementById("syncText");
  if (live) {
    badge.classList.add("sync-live");
    text.textContent = "En vivo (Nube)";
  } else {
    badge.classList.remove("sync-live");
    text.textContent = isDevMode ? "Modo Local" : "Pizarra Oficial";
  }
}

// Persistencia (Local + Firebase Realtime Database REST)
async function saveState() {
  state.updatedAt = Date.now();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  render();

  if (firebaseUrl) {
    try {
      const res = await fetch(`${firebaseUrl}/partido.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state)
      });
      if (res.ok) {
        updateSyncBadge(true);
      }
    } catch (err) {
      console.error("Error guardando en Firebase:", err);
    }
  }
}

async function loadState() {
  // Primero cargar caché local si existe
  const rawLocal = localStorage.getItem(STORAGE_KEY);
  if (rawLocal) {
    try {
      const parsed = JSON.parse(rawLocal);
      state = { ...createInitialState(), ...parsed };
    } catch (e) {}
  }

  if (firebaseUrl) {
    await fetchFromCloud();
    startCloudPolling();
  } else {
    updateSyncBadge(false);
    render();
  }
}

async function fetchFromCloud() {
  if (!firebaseUrl) return;
  try {
    const res = await fetch(`${firebaseUrl}/partido.json?t=${Date.now()}`);
    if (!res.ok) return;
    const remote = await res.json();
    if (remote && remote.event) {
      state = {
        ...createInitialState(),
        ...remote,
        teams: {
          A: (remote.teams && remote.teams.A) || {},
          B: (remote.teams && remote.teams.B) || {}
        },
        bench: Array.isArray(remote.bench) ? remote.bench : []
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      updateSyncBadge(true);
      render();
    } else if (isDevMode) {
      // Inicializar nube por primera vez
      await saveState();
    }
  } catch (err) {
    console.warn("No se pudo sincronizar con la nube:", err);
  }
}

function startCloudPolling() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(fetchFromCloud, 4000);
}

// Renderizado de Canchas y Banco
function render() {
  const effectiveDev = isDevMode && !guestPreview;
  const appRoot = document.getElementById("app");
  const devPanel = document.getElementById("devPanel");

  if (effectiveDev) {
    appRoot.classList.add("is-dev");
    devPanel.classList.remove("hidden");
  } else {
    appRoot.classList.remove("is-dev");
    if (!isDevMode) {
      devPanel.classList.add("hidden");
    }
  }

  document.getElementById("eventTitle").textContent = state.event.title;
  document.getElementById("eventMeta").textContent = state.event.meta;
  document.getElementById("teamAName").textContent = state.event.teamAName;
  document.getElementById("teamBName").textContent = state.event.teamBName;

  const countA = Object.keys(state.teams.A || {}).length;
  const countB = Object.keys(state.teams.B || {}).length;
  const benchLen = (state.bench || []).length;

  document.getElementById("countA").textContent = countA;
  document.getElementById("countB").textContent = countB;
  document.getElementById("benchCount").textContent = benchLen;
  document.getElementById("confirmedCount").textContent = countA + countB + benchLen;

  renderPitchSlots("A", "slotsA", effectiveDev);
  renderPitchSlots("B", "slotsB", effectiveDev);
  renderBench(effectiveDev);
}

function renderPitchSlots(teamKey, containerId, effectiveDev) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";
  const teamPlayers = state.teams[teamKey] || {};

  FORMATION_352.forEach((slot) => {
    const player = teamPlayers[slot.id];
    const node = document.createElement("div");
    node.className = "player-node";
    node.style.left = `${slot.x}%`;
    node.style.top = `${slot.y}%`;

    const jersey = document.createElement("div");
    if (player) {
      jersey.className = `jersey ${teamKey === "A" ? "filled-a" : "filled-b"}`;
      jersey.textContent = player.number ? `#${player.number}` : getInitials(player.name);
    } else {
      jersey.className = "jersey empty";
      jersey.textContent = effectiveDev ? "+" : slot.role;
    }

    const label = document.createElement("div");
    label.className = player ? "player-label" : "player-label vacant";
    label.textContent = player ? player.name : (effectiveDev ? slot.label : "Disponible");

    const posHint = document.createElement("span");
    posHint.className = "pos-hint";
    posHint.textContent = slot.role;

    node.appendChild(jersey);
    node.appendChild(label);
    node.appendChild(posHint);

    if (effectiveDev) {
      node.title = player ? `Editar a ${player.name}` : `Cargar jugador en ${slot.label}`;
      node.addEventListener("click", () => openSlotModal(teamKey, slot.id));
    }

    container.appendChild(node);
  });
}

function renderBench(effectiveDev) {
  const benchList = document.getElementById("benchList");
  const bench = state.bench || [];

  if (bench.length === 0) {
    benchList.innerHTML = `<p class="empty-bench">Todavía no hay jugadores en el banco.</p>`;
    return;
  }

  benchList.innerHTML = "";
  bench.forEach((item, idx) => {
    const chip = document.createElement("div");
    chip.className = "bench-chip";
    chip.innerHTML = `<span>${item.number ? `#${item.number} ` : ""}${escapeHtml(item.name)}</span>`;

    if (effectiveDev) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.textContent = "✕";
      delBtn.title = "Quitar del banco";
      delBtn.addEventListener("click", () => {
        state.bench.splice(idx, 1);
        saveState();
      });
      chip.appendChild(delBtn);
    }

    benchList.appendChild(chip);
  });
}

function getInitials(name) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// Lógica de asignación de jugadores (/choco)
function findFreeSlot(teamKey, lineFilter) {
  const occupied = state.teams[teamKey] || {};
  const candidates = FORMATION_352.filter((s) => {
    if (occupied[s.id]) return false;
    if (lineFilter && lineFilter !== "auto" && s.line !== lineFilter) return false;
    return true;
  });
  return candidates.length > 0 ? candidates[0].id : null;
}

function handleAddPlayer(e) {
  e.preventDefault();
  if (!isDevMode) return;

  const nameInput = document.getElementById("playerName");
  const teamSelect = document.getElementById("playerTeam");
  const lineSelect = document.getElementById("playerLine");
  const numInput = document.getElementById("playerNumber");

  const name = nameInput.value.trim();
  if (!name) return;

  const number = numInput.value ? parseInt(numInput.value, 10) : null;
  const chosenTeam = teamSelect.value;
  const chosenLine = lineSelect.value;

  if (chosenTeam === "bench") {
    state.bench.push({ name, number });
    nameInput.value = "";
    numInput.value = "";
    saveState();
    showToast(`${name} agregado al banco`);
    return;
  }

  let targetTeams = ["A", "B"];
  if (chosenTeam === "A") targetTeams = ["A"];
  else if (chosenTeam === "B") targetTeams = ["B"];
  else {
    const countA = Object.keys(state.teams.A || {}).length;
    const countB = Object.keys(state.teams.B || {}).length;
    targetTeams = countA <= countB ? ["A", "B"] : ["B", "A"];
  }

  let placed = false;
  for (const t of targetTeams) {
    const slotId = findFreeSlot(t, chosenLine);
    if (slotId) {
      state.teams[t][slotId] = { name, number };
      placed = true;
      showToast(`${name} confirmado en Equipo ${t}`);
      break;
    }
  }

  if (!placed) {
    state.bench.push({ name, number });
    showToast(`Canchas llenas en ese puesto: ${name} pasó al banco`);
  }

  nameInput.value = "";
  numInput.value = "";
  saveState();
}

// Modal de edición de slot
function openSlotModal(teamKey, slotId) {
  const slotInfo = FORMATION_352.find((s) => s.id === slotId);
  const current = (state.teams[teamKey] || {})[slotId];

  document.getElementById("editTeam").value = teamKey;
  document.getElementById("editSlotId").value = slotId;
  document.getElementById("modalTitle").textContent = current
    ? `Editar — Equipo ${teamKey} (${slotInfo.label})`
    : `Confirmar en Equipo ${teamKey} (${slotInfo.label})`;

  document.getElementById("editName").value = current ? current.name : "";
  document.getElementById("editNumber").value = current && current.number ? current.number : "";
  document.getElementById("btnRemovePlayer").style.visibility = current ? "visible" : "hidden";

  // Llenar selector de intercambio
  const swapSelect = document.getElementById("swapTarget");
  swapSelect.innerHTML = `<option value="">Mantener en este puesto</option>`;
  ["A", "B"].forEach((t) => {
    FORMATION_352.forEach((s) => {
      if (t === teamKey && s.id === slotId) return;
      const occupant = (state.teams[t] || {})[s.id];
      const opt = document.createElement("option");
      opt.value = `${t}:${s.id}`;
      opt.textContent = `Equipo ${t} - ${s.label} (${occupant ? occupant.name : "Libre"})`;
      swapSelect.appendChild(opt);
    });
  });

  document.getElementById("swapField").style.display = current ? "flex" : "none";
  document.getElementById("playerModal").classList.remove("hidden");
  document.getElementById("editName").focus();
}

function handleSaveSlot(e) {
  e.preventDefault();
  const teamKey = document.getElementById("editTeam").value;
  const slotId = document.getElementById("editSlotId").value;
  const name = document.getElementById("editName").value.trim();
  const numVal = document.getElementById("editNumber").value;
  const number = numVal ? parseInt(numVal, 10) : null;
  const swapVal = document.getElementById("swapTarget").value;

  if (!name) return;

  state.teams[teamKey][slotId] = { name, number };

  if (swapVal) {
    const [targetTeam, targetSlot] = swapVal.split(":");
    const movingPlayer = state.teams[teamKey][slotId];
    const targetPlayer = state.teams[targetTeam][targetSlot];

    state.teams[targetTeam][targetSlot] = movingPlayer;
    if (targetPlayer) {
      state.teams[teamKey][slotId] = targetPlayer;
    } else {
      delete state.teams[teamKey][slotId];
    }
  }

  closeModal("playerModal");
  saveState();
  showToast("Formación actualizada");
}

function handleRemovePlayer() {
  const teamKey = document.getElementById("editTeam").value;
  const slotId = document.getElementById("editSlotId").value;
  delete state.teams[teamKey][slotId];
  closeModal("playerModal");
  saveState();
  showToast("Jugador quitado de la cancha");
}

// Configuración del evento y nube
function openEventModal() {
  document.getElementById("inputEventTitle").value = state.event.title;
  document.getElementById("inputEventMeta").value = state.event.meta;
  document.getElementById("inputTeamAName").value = state.event.teamAName;
  document.getElementById("inputTeamBName").value = state.event.teamBName;
  document.getElementById("eventModal").classList.remove("hidden");
}

function handleSaveEvent(e) {
  e.preventDefault();
  state.event.title = document.getElementById("inputEventTitle").value.trim();
  state.event.meta = document.getElementById("inputEventMeta").value.trim();
  state.event.teamAName = document.getElementById("inputTeamAName").value.trim();
  state.event.teamBName = document.getElementById("inputTeamBName").value.trim();
  closeModal("eventModal");
  saveState();
  showToast("Datos del partido guardados");
}

function openCloudModal() {
  document.getElementById("firebaseUrl").value = firebaseUrl;
  document.getElementById("cloudModal").classList.remove("hidden");
}

async function handleSaveCloud(e) {
  e.preventDefault();
  const url = document.getElementById("firebaseUrl").value.trim().replace(/\/$/, "");
  firebaseUrl = url;
  if (url) {
    localStorage.setItem(FIREBASE_URL_KEY, url);
    closeModal("cloudModal");
    await saveState();
    startCloudPolling();
    showToast("Conectado a Firebase en vivo");
  } else {
    localStorage.removeItem(FIREBASE_URL_KEY);
    if (pollTimer) clearInterval(pollTimer);
    updateSyncBadge(false);
    closeModal("cloudModal");
    showToast("Desconectado de la nube");
  }
}

function copyWhatsappList() {
  const formatTeam = (teamKey, title) => {
    const lines = [`*${title} (3-5-2)*`];
    FORMATION_352.forEach((s) => {
      const p = (state.teams[teamKey] || {})[s.id];
      lines.push(`• ${s.role}: ${p ? p.name : "_Libre_"}`);
    });
    return lines.join("\n");
  };

  // URL pública limpia (quitando /choco)
  const publicUrl = window.location.href.replace(/\/choco\/?(#.*)?$/i, "/");

  let msg = `🏑 *${state.event.title}*\n📅 ${state.event.meta}\n\n`;
  msg += formatTeam("A", state.event.teamAName) + "\n\n";
  msg += formatTeam("B", state.event.teamBName);

  if (state.bench && state.bench.length > 0) {
    msg += `\n\n🪑 *Suplentes:* ${state.bench.map((b) => b.name).join(", ")}`;
  }

  msg += `\n\n👀 Mirá las canchas en vivo acá:\n${publicUrl}`;

  navigator.clipboard.writeText(msg).then(() => {
    showToast("¡Lista y link público copiados para WhatsApp!");
  });
}

function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
}

// Inicialización
document.addEventListener("DOMContentLoaded", () => {
  isDevMode = detectDevRoute();

  // Cerrar modales
  document.querySelectorAll("[data-close]").forEach((el) => {
    el.addEventListener("click", () => closeModal(el.getAttribute("data-close")));
  });

  if (isDevMode) {
    document.getElementById("addPlayerForm").addEventListener("submit", handleAddPlayer);
    document.getElementById("editSlotForm").addEventListener("submit", handleSaveSlot);
    document.getElementById("btnRemovePlayer").addEventListener("click", handleRemovePlayer);
    document.getElementById("btnEventSettings").addEventListener("click", openEventModal);
    document.getElementById("eventForm").addEventListener("submit", handleSaveEvent);
    document.getElementById("btnCloudConfig").addEventListener("click", openCloudModal);
    document.getElementById("cloudForm").addEventListener("submit", handleSaveCloud);
    document.getElementById("btnCopyWhatsapp").addEventListener("click", copyWhatsappList);

    document.getElementById("btnResetAll").addEventListener("click", () => {
      if (confirm("¿Seguro que querés vaciar ambas canchas y el banco?")) {
        state.teams = { A: {}, B: {} };
        state.bench = [];
        closeModal("eventModal");
        saveState();
        showToast("Canchas vaciadas");
      }
    });

    const btnPreview = document.getElementById("btnViewPublic");
    btnPreview.addEventListener("click", () => {
      guestPreview = !guestPreview;
      btnPreview.textContent = guestPreview ? "✏️ Volver a Editar" : "👁️ Ver como Invitado";
      render();
    });
  }

  loadState();
});
