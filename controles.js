export function criarControles(predio, extras = []) {
  const barra = document.createElement("div");
  barra.className = "controles";
  barra.innerHTML = `
    <div class="linha andares">
      <span>Andares</span>
      <button data-n="1">Térreo</button>
      <button data-n="2">1º</button>
      <button data-n="3">2º</button>
      <button data-n="4" class="ativo">Tudo</button>
    </div>
    <div class="linha">
      <button data-acao="explodir">Explodir andares</button>
      <button data-acao="medidas">Medidas</button>
    </div>`;
  const linhaExtra = barra.querySelectorAll(".linha")[1];
  for (const [texto, fn] of extras) {
    const b = document.createElement("button");
    b.textContent = texto;
    b.addEventListener("click", () => b.classList.toggle("ativo", fn()));
    linhaExtra.appendChild(b);
  }
  document.body.appendChild(barra);

  barra.querySelectorAll("[data-n]").forEach((b) =>
    b.addEventListener("click", () => {
      barra.querySelectorAll("[data-n]").forEach((o) => o.classList.toggle("ativo", o === b));
      predio.mostrarAndares(Number(b.dataset.n));
    }));
  barra.querySelector('[data-acao="explodir"]').addEventListener("click", (e) => {
    const on = !predio.estado.explodir;
    predio.explodir(on);
    e.currentTarget.classList.toggle("ativo", on);
  });
  barra.querySelector('[data-acao="medidas"]').addEventListener("click", (e) => {
    const on = !predio.estado.medidas;
    predio.medidas(on);
    e.currentTarget.classList.toggle("ativo", on);
  });
}
