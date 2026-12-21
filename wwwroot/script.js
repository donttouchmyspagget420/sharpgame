let moves = ["Rock", "Paper", "Scissors"];

const NICE_NAMES = [
  "Osiris",
  "Fire",
  "Borg",
  "Nova",
  "Onyx",
  "Echo",
  "Vortex",
  "Falcon",
  "Titan",
  "Jade",
  "Ember",
  "Frost",
  "Raven",
  "Solar",
  "Mirage",
  "Kraken",
  "Zenith",
  "Cobalt",
  "Aurora",
  "Vector",
  "Havoc",
  "Lumen",
  "Quartz",
  "Drift",
  "Nimbus",
  "Rogue",
  "Sable",
  "Talon",
  "Umbra",
  "Vesper",
  "Wraith",
  "Zephyr",
  "Atlas",
  "Bolt",
  "Cipher",
  "Dynamo",
  "Flint",
  "Grove",
  "Halo",
  "Ion",
  "Jolt",
  "Karma",
  "Lynx",
  "Meteor",
  "Nebula",
  "Orbit",
  "Pulse",
  "Quasar",
  "Rune",
  "Spark",
];

const NAME_PREFIXES = [
  "Ancient",
  "Azure",
  "Blazing",
  "Crimson",
  "Crystal",
  "Dusk",
  "Emerald",
  "Feral",
  "Golden",
  "Iron",
  "Lunar",
  "Mystic",
  "Neon",
  "Obsidian",
  "Phantom",
  "Radiant",
  "Shadow",
  "Silver",
  "Solar",
  "Storm",
  "Thunder",
  "Venom",
  "Violet",
  "Wild",
];

const NAME_SUFFIXES = [
  "Falcon",
  "Serpent",
  "Titan",
  "Oracle",
  "Kraken",
  "Nova",
  "Warden",
  "Specter",
  "Dragon",
  "Wolf",
  "Comet",
  "Golem",
  "Hydra",
  "Lynx",
  "Mirage",
  "Phoenix",
  "Raven",
  "Shard",
  "Vortex",
  "Wraith",
];

let settingsMoves = [];
let dragIndex = null;

async function sendRoundRequest() {
  localStorage.removeItem("status");
  localStorage.removeItem("servMove");
  localStorage.removeItem("move");
  localStorage.removeItem("key");

  const response = await fetch("/", {
    method: "POST",
  });

  if (!response.ok) {
    alert("Could not start a round.");
    return;
  }

  const data = await response.json();
  localStorage.setItem("commitment", data["commitment"]);
  window.location.href = "/play";
}

async function listMoves() {
  const list = document.getElementById("list-main");
  const comm = document.getElementById("commitment");

  if (!list) return;

  try {
    const response = await fetch("/api/settings");
    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data.moves) && data.moves.length > 0) {
        moves = data.moves;
      }
    }
  } catch {}

  list.replaceChildren();

  for (let i = 0; i < moves.length; i++) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-outline-light item-btn";
    button.dataset.value = moves[i];
    button.textContent = moves[i];
    list.appendChild(button);
  }

  if (comm) {
    comm.textContent =
      localStorage.getItem("commitment") || "Start a round first.";
  }

  list.addEventListener("click", (event) => {
    const item = event.target.closest(".item-btn");
    if (!item || !list.contains(item)) return;
    document
      .querySelectorAll(".item-btn")
      .forEach((el) => el.classList.remove("active"));
    item.classList.add("active");
  });
}

async function submitMove() {
  let selectedMove = null;

  document.querySelectorAll(".item-btn").forEach((el) => {
    if (el.classList.contains("active")) selectedMove = el.dataset.value;
  });

  if (!selectedMove) {
    alert("Pick an item first!");
    return;
  }

  const response = await fetch("/play", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ move: selectedMove }),
  });

  if (!response.ok) {
    let message = `Server error: ${response.status}`;
    try {
      const error = await response.json();
      if (error.title) message = error.title;
    } catch {}
    alert(message);
    return;
  }

  const data = await response.json();

  localStorage.setItem("status", data["status"]);
  localStorage.setItem("servMove", data["servMove"]);
  localStorage.setItem("move", data["move"]);
  localStorage.setItem("key", data["key"]);

  window.location.href = "/results";
}

function results() {
  const move = document.getElementById("move");
  const servMove = document.getElementById("servMove");
  const status = document.getElementById("status");
  const key = document.getElementById("key");
  const commitment = document.getElementById("commitment");

  if (move) move.textContent = localStorage.getItem("move") || "—";
  if (servMove) servMove.textContent = localStorage.getItem("servMove") || "—";
  if (status) status.textContent = localStorage.getItem("status") || "—";
  if (key) key.textContent = localStorage.getItem("key") || "—";
  if (commitment) commitment.textContent = localStorage.getItem("commitment") || "—";
}

function randomMoveName(existingMoves) {
  const used = new Set(
    existingMoves
      .map((name) => name.trim().toLowerCase())
      .filter((name) => name.length > 0),
  );

  const available = NICE_NAMES.filter((name) => !used.has(name.toLowerCase()));
  if (available.length > 0) {
    return available[Math.floor(Math.random() * available.length)];
  }

  for (let attempt = 0; attempt < 300; attempt++) {
    const prefix =
      NAME_PREFIXES[Math.floor(Math.random() * NAME_PREFIXES.length)];
    const suffix =
      NAME_SUFFIXES[Math.floor(Math.random() * NAME_SUFFIXES.length)];
    const candidate = `${prefix} ${suffix}`;
    if (!used.has(candidate.toLowerCase())) {
      return candidate;
    }
  }

  let n = 2;
  let candidate = "Nova 2";
  while (used.has(candidate.toLowerCase())) {
    candidate = `Nova ${n++}`;
  }
  return candidate;
}

function validateMoves(list) {
  if (list.length < 3) return "Use at least 3 moves.";
  if (list.length % 2 === 0) return "Use an odd number of moves (3, 5, 7, …).";
  for (let i = 0; i < list.length; i++) {
    const name = list[i].trim();
    if (!name) return `Move ${i + 1} needs a title.`;
    if (name.length > 40)
      return `Move ${i + 1} is too long (max 40 characters).`;
  }
  return null;
}

function updateSettingsHint() {
  const hint = document.getElementById("settings-hint");
  const save = document.getElementById("save-moves-btn");
  if (!hint || !save) return;

  const error = validateMoves(settingsMoves.map((name) => name.trim()));
  const count = settingsMoves.length;

  if (error) {
    hint.textContent = `${count} moves — ${error}`;
    hint.className = "small text-warning";
  } else {
    hint.textContent = `${count} moves — ready to save`;
    hint.className = "small text-success";
  }

  save.disabled = error !== null;
}

function renderSettings() {
  const list = document.getElementById("settings-list");
  if (!list) return;

  list.replaceChildren();

  settingsMoves.forEach((name, index) => {
    const row = document.createElement("li");
    row.className =
      "move-row d-flex align-items-center gap-2 p-2 border rounded";
    row.draggable = true;
    row.dataset.index = String(index);

    const handle = document.createElement("span");
    handle.className = "drag-handle";
    handle.textContent = "⠿";
    handle.title = "Drag to reorder";

    const number = document.createElement("span");
    number.className = "text-secondary small";
    number.textContent = String(index + 1);

    const input = document.createElement("input");
    input.type = "text";
    input.className = "form-control form-control-sm";
    input.value = name;
    input.maxLength = 40;
    input.setAttribute("aria-label", `Move ${index + 1} title`);
    input.addEventListener("input", () => {
      settingsMoves[index] = input.value;
      updateSettingsHint();
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "btn btn-outline-danger btn-sm";
    remove.textContent = "×";
    remove.title = "Remove move";
    remove.disabled = settingsMoves.length <= 3;
    remove.addEventListener("click", () => {
      if (settingsMoves.length <= 3) return;
      settingsMoves.splice(index, 1);
      renderSettings();
    });

    row.addEventListener("dragstart", (event) => {
      dragIndex = index;
      row.classList.add("dragging");
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", String(index));
    });

    row.addEventListener("dragend", () => {
      dragIndex = null;
      row.classList.remove("dragging");
      list
        .querySelectorAll(".drag-over")
        .forEach((el) => el.classList.remove("drag-over"));
    });

    row.addEventListener("dragover", (event) => {
      if (dragIndex === null) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      row.classList.add("drag-over");
    });

    row.addEventListener("dragleave", () => {
      row.classList.remove("drag-over");
    });

    row.addEventListener("drop", (event) => {
      event.preventDefault();
      if (dragIndex === null) return;
      const targetIndex = Number(row.dataset.index);
      if (dragIndex !== targetIndex) {
        const [moved] = settingsMoves.splice(dragIndex, 1);
        settingsMoves.splice(targetIndex, 0, moved);
        dragIndex = null;
        renderSettings();
      }
    });

    row.append(handle, number, input, remove);
    list.appendChild(row);
  });

  updateSettingsHint();
}

async function loadSettings() {
  const list = document.getElementById("settings-list");
  if (!list) return;

  try {
    const response = await fetch("/api/settings");
    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data.moves)) {
        settingsMoves = [...data.moves];
      }
    }
  } catch {}

  if (settingsMoves.length === 0) {
    settingsMoves = [...moves];
  }

  const add = document.getElementById("add-move-btn");
  const save = document.getElementById("save-moves-btn");

  if (add) {
    add.addEventListener("click", () => {
      settingsMoves.push(randomMoveName(settingsMoves));
      renderSettings();
    });
  }

  if (save) {
    save.addEventListener("click", async () => {
      const cleaned = settingsMoves.map((name) => name.trim());
      const error = validateMoves(cleaned);
      const message = document.getElementById("settings-message");

      if (error) {
        if (message) {
          message.textContent = error;
          message.className = "small text-danger mt-2";
        }
        return;
      }

      const response = await fetch("/api/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ moves: cleaned }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (message) {
          message.textContent =
            data.error || `Server error: ${response.status}`;
          message.className = "small text-danger mt-2";
        }
        return;
      }

      settingsMoves = data.moves;
      renderSettings();
      if (message) {
        message.textContent = "Saved. Starting a new round…";
        message.className = "small text-success mt-2";
      }
      window.location.href = "/";
    });
  }

  renderSettings();
}
