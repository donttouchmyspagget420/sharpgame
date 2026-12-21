let moves = ["rock", "scissor", "paper"];

async function sendRoundRequest() {
  const response = await fetch("/", {
    method: "POST",
  });

  const data = await response.json();
  localStorage.setItem("commitment", data["commitment"]);
  window.location.href = "/play";
}

function listMoves() {
  let list = document.getElementById("list-main");
  let comm = document.getElementById("commitment");

  for (i = 0; i < moves.length; i++) {
    let str = `
<button class="btn btn-inline-white item-btn" data-value="${moves[i]}">${moves[i]}</button>
`;
    list.innerHTML += str;
  }

  comm.textContent = localStorage.getItem("commitment");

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

  let response = await fetch("/play", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ move: selectedMove }),
  });

  if (!response.ok) {
    alert(`Server error: ${response.status}`);
    return;
  }

  let data = await response.json();

  localStorage.setItem("status", data["status"]);
  localStorage.setItem("servMove", data["servMove"]);
  localStorage.setItem("move", data["move"]);
  localStorage.setItem("key", data["key"]);

  window.location.href = "/results";
}

function results() {
  let move = document.getElementById("move");
  let servMove = document.getElementById("servMove");
  let status = document.getElementById("status");
  let key = document.getElementById("key");
  let commitment = document.getElementById("commitment");

  move.textContent = localStorage.getItem("move");
  servMove.textContent = localStorage.getItem("servMove");
  status.textContent = localStorage.getItem("status");
  key.textContent = localStorage.getItem("key");
  commitment.textContent = localStorage.getItem("commitment");
}
