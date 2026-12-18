let list = document.getElementById("list-main");
let container = document.getElementById("container");
let moves = ["rock", "paper", "scissor"];

for (i = 0; i < moves.length; i++) {
  let str = `
<div>
<input type="radio" class="btn-check" name="move" id="btn-check${i}" autocomplete="off">
<label class="btn btn-inline-white" for="btn-check${i}">${moves[i]}</label>
</div>`;

  list.innerHTML += str;
}
