let list = document.getElementById("list-main");
let container = document.getElementById("container");
let moves = ["rock", "paper", "scissor"];

for (i = 0; i < moves.length; i++) {
  let str = `<button type='button' class='list-group-item list-group-item-action'>${moves[i]}</button>`;

  list.innerHTML += str;
}

function lock(btn) {
  let num = Math.floor(Math.random() * moves.length);

  btn.disabled = true;

  container.innerHTML += moves[num];
}
