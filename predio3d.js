import * as THREE from "three";

const TE = 0.25;
const TI = 0.15;
const LAJE = 0.15;
const NIVEIS = [0, 4, 7, 10, 13];

const COR = {
  parede: 0xf4f1ea,
  paredeInt: 0xe6e2d8,
  laje: 0xb9b4aa,
  piso: [0xe9d7bd, 0xd6e4ea, 0xdfe8d4, 0xeadbe6],
  vidro: 0x5b9bd5,
  porta: 0x8a5a3b,
  movel: 0x9aa3ad,
  escada: 0xc9c2b6,
  elevador: 0x6b7280,
  cobertura: 0x8d8579,
};

const mat = {};
function material(chave, cor, extra = {}) {
  if (!mat[chave]) mat[chave] = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, ...extra });
  return mat[chave];
}

function caixa(x1, y1, z1, x2, y2, z2, m) {
  const g = new THREE.BoxGeometry(Math.abs(x2 - x1), Math.abs(y2 - y1), Math.abs(z2 - z1));
  const malha = new THREE.Mesh(g, m);
  malha.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
  return malha;
}

function parede(grupo, [x1, y1, x2, y2], t, z0, h, aberturas = [], interna = false) {
  const horiz = y1 === y2;
  const a = horiz ? Math.min(x1, x2) : Math.min(y1, y2);
  const b = horiz ? Math.max(x1, x2) : Math.max(y1, y2);
  const c = horiz ? y1 : x1;
  const m = material(interna ? "pi" : "pe", interna ? COR.paredeInt : COR.parede);
  const trecho = (s, e, za, zb, mm = m, tt = t) => {
    if (e - s < 0.01 || zb - za < 0.01) return;
    grupo.add(horiz ? caixa(s, c - tt / 2, za, e, c + tt / 2, zb, mm)
                    : caixa(c - tt / 2, s, za, c + tt / 2, e, zb, mm));
  };
  let cur = a;
  for (const [s, e, tipo, peitoril = 0, verga = 2.1] of [...aberturas].sort((p, q) => p[0] - q[0])) {
    trecho(cur, s, z0, z0 + h);
    trecho(s, e, z0 + verga, z0 + h);
    if (tipo === "janela") {
      trecho(s, e, z0, z0 + peitoril);
      trecho(s, e, z0 + peitoril, z0 + verga, material("vidro", COR.vidro, { transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.2 }), 0.04);
    }
    cur = e;
  }
  trecho(cur, b, z0, z0 + h);
}

function contornoL() {
  const s = new THREE.Shape();
  [[0, 0], [20, 0], [20, 10], [9, 10], [9, 22], [0, 22]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}

function laje(grupo, zTopo, furos, corPiso) {
  const forma = contornoL();
  for (const [x1, y1, x2, y2] of furos) {
    const f = new THREE.Path();
    f.moveTo(x1, y1); f.lineTo(x2, y1); f.lineTo(x2, y2); f.lineTo(x1, y2); f.closePath();
    forma.holes.push(f);
  }
  const g = new THREE.ExtrudeGeometry(forma, { depth: LAJE, bevelEnabled: false });
  const m = new THREE.Mesh(g, [material("piso" + corPiso, corPiso), material("laje", COR.laje)]);
  m.position.z = zTopo - LAJE;
  grupo.add(m);
}

function rotulo(texto, tamanho = 1, cor = "#1c2533", fundo = "rgba(255,255,255,0.9)") {
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d");
  const fs = 64;
  ctx.font = `bold ${fs}px Arial`;
  const w = Math.ceil(ctx.measureText(texto).width) + 40;
  c.width = w; c.height = fs + 30;
  ctx.font = `bold ${fs}px Arial`;
  ctx.fillStyle = fundo;
  ctx.beginPath(); ctx.roundRect(0, 0, w, c.height, 18); ctx.fill();
  ctx.fillStyle = cor; ctx.textBaseline = "middle"; ctx.textAlign = "center";
  ctx.fillText(texto, w / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sp.scale.set(tamanho * w / c.height, tamanho, 1);
  sp.renderOrder = 10;
  return sp;
}

const PAREDES_EXT_TERREO = [
  [[0, 0, 20, 0], [[0.8, 3.6, "janela", 0.4, 3.0], [4.2, 5.2, "porta", 0, 2.4], [7.8, 10.2, "porta", 0, 2.8],
                   [12.8, 14.0, "porta", 0, 2.4], [14.6, 19.2, "janela", 0.4, 3.0]]],
  [[20, 0, 20, 10], [[1.5, 5.0, "janela", 1.0, 2.6], [5.8, 7.0, "janela", 1.0, 2.6], [8.3, 9.3, "janela", 1.6, 2.2]]],
  [[9, 10, 20, 10], [[13.0, 15.5, "janela", 1.0, 2.6]]],
  [[9, 10, 9, 22], [[10.9, 11.7, "janela", 1.6, 2.2], [13.3, 15.1, "janela", 1.0, 2.6], [17.5, 20.5, "janela", 1.0, 2.6]]],
  [[0, 22, 9, 22], [[0.9, 3.1, "janela", 1.0, 2.6], [4.25, 5.25, "janela", 1.6, 2.2], [6.0, 8.3, "janela", 1.0, 2.6]]],
  [[0, 0, 0, 22], [[1.5, 4.5, "janela", 1.0, 2.6], [8.4, 9.2, "janela", 1.6, 2.2], [11.5, 14.5, "janela", 1.0, 2.6], [17.5, 20.5, "janela", 1.0, 2.6]]],
];

const FRENTE_TIPO = [[0, 0, 20, 0], [[0.8, 5.6, "janela", 0.9, 2.3], [7.2, 12.8, "janela", 0.9, 2.3], [14.4, 19.2, "janela", 0.9, 2.3]]];

const PAREDES_NUCLEO = [
  [[5.5, 7.6, 12, 7.6], [[5.95, 7.05, "porta"], [9.4, 10.4, "porta"]]],
  [[8, 7.6, 8, 10], []],
  [[5.5, 10, 9, 10], []],
  [[0, 7.6, 4, 7.6], [[1.6, 2.4, "porta"]]],
  [[0, 10, 4, 10], []],
  [[4, 7.6, 4, 22], [[12.5, 13.4, "porta"], [18.0, 18.9, "porta"]]],
  [[5.5, 7.6, 5.5, 22], [[10.6, 11.4, "porta"], [13.6, 14.5, "porta"], [18.0, 19.0, "porta"]]],
  [[0, 16, 4, 16], []],
  [[5.5, 12.5, 9, 12.5], []],
  [[5.5, 16, 9, 16], []],
  [[17, 7.5, 20, 7.5], [[17.4, 18.2, "porta"]]],
  [[17, 7.5, 17, 10], []],
];

const PAREDES_INT_TERREO = [
  [[6.5, 0, 6.5, 6], []],
  [[0, 6, 6.5, 6], [[5.0, 5.8, "porta"]]],
  [[12, 0, 12, 10], []],
];

const PAREDES_INT_TIPO = [
  [[6.5, 0, 6.5, 6], []],
  [[0, 6, 12, 6], [[2.0, 2.9, "porta"], [9.0, 9.9, "porta"]]],
  [[12, 0, 12, 10], [[6.5, 7.4, "porta"]]],
];

const AMBIENTES_TERREO = [
  [3.25, 3, "Loja 01"], [9.25, 3.5, "Recepção"], [16, 4, "Loja 02"], [2, 8.8, "WC Fem."],
  [2, 13, "Sala 01"], [2, 19, "Sala 02"], [7.25, 14.2, "Copa"], [7.25, 19, "Reunião"],
];
const AMBIENTES_TIPO = [
  [3.25, 3, "Sala A"], [9.25, 3, "Sala B"], [14.5, 4, "Sala C"],
  [2, 13, "Sala D"], [2, 19, "Sala E"], [7.25, 19, "Sala F"],
];

const MOVEIS_TERREO = [
  [0.6, 4.6, 3.6, 5.2, 1.0], [5.9, 1.4, 6.35, 4.6, 1.8], [7.0, 4.5, 8.8, 5.1, 1.0], [11.25, 1.0, 11.85, 3.0, 0.45],
  [12.8, 5.6, 16.2, 6.05, 1.6], [12.8, 6.9, 16.2, 7.35, 1.6], [17.6, 0.9, 19.4, 1.5, 1.0],
  [6.9, 16.6, 8.2, 19.2, 0.75], [0.4, 10.5, 1.8, 11.2, 0.75], [2.2, 10.5, 3.6, 11.2, 0.75],
  [0.4, 16.5, 1.8, 17.2, 0.75], [2.2, 16.5, 3.6, 17.2, 0.75], [6.3, 15.4, 8.9, 15.92, 0.9],
];

function escada(grupo, i) {
  const z0 = NIVEIS[i], z1 = NIVEIS[i + 1];
  const subindoDireita = i % 2 === 0;
  const [xs, xe] = subindoDireita ? [8.15, 11.1] : [11.85, 8.9];
  const n = i === 0 ? 14 : 11;
  const r = (z1 - z0) / n;
  const t = (xe - xs) / (n - 1);
  const m = material("escada", COR.escada);
  for (let k = 0; k < n; k++) {
    const xa = xs + t * k;
    const xb = k < n - 1 ? xa + t : xa + Math.sign(t) * 0.3;
    grupo.add(caixa(Math.min(xa, xb), 7.8, z0, Math.max(xa, xb), 9.8, z0 + r * (k + 1), m));
  }
}

export function criarPredio() {
  const predio = new THREE.Group();
  const andares = [];

  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group();
    const z0 = NIVEIS[i];
    const h = NIVEIS[i + 1] - z0 - LAJE;
    const furos = i === 0 ? [] : [[5.6, 7.7, 7.9, 9.9], i % 2 === 1 ? [8.05, 7.7, 11.1, 9.9] : [8.9, 7.7, 11.95, 9.9]];
    laje(g, z0, furos, COR.piso[i]);

    const externas = i === 0 ? PAREDES_EXT_TERREO : [FRENTE_TIPO, ...PAREDES_EXT_TERREO.slice(1)];
    for (const [eixo, ab] of externas) {
      const ajustadas = i === 0 ? ab : ab.map(([s, e, tipo, p, v]) => [s, e, tipo, p, Math.min(v, 2.3)]);
      parede(g, eixo, TE, z0, h, ajustadas);
    }
    for (const [eixo, ab] of [...PAREDES_NUCLEO, ...(i === 0 ? PAREDES_INT_TERREO : PAREDES_INT_TIPO)]) {
      parede(g, eixo, TI, z0, h, ab, true);
    }
    if (i < 3) escada(g, i);

    if (i === 0) {
      g.add(caixa(5.75, 7.8, 0, 7.75, 9.8, 2.4, material("elev", COR.elevador)));
      for (const [x1, y1, x2, y2, hh] of MOVEIS_TERREO) g.add(caixa(x1, y1, 0, x2, y2, hh, material("movel", COR.movel)));
    }

    const rotulos = new THREE.Group();
    for (const [x, y, nome] of i === 0 ? AMBIENTES_TERREO : AMBIENTES_TIPO) {
      const sp = rotulo(nome, 0.9);
      sp.position.set(x, y, z0 + 1.6);
      rotulos.add(sp);
    }
    rotulos.visible = false;
    g.add(rotulos);
    g.userData = { rotulos, base: z0 };
    predio.add(g);
    andares.push(g);
  }

  const topo = new THREE.Group();
  laje(topo, 13, [[5.6, 7.7, 7.9, 9.9]], COR.cobertura);
  const contorno = [[0, 0, 20, 0], [20, 0, 20, 10], [9, 10, 20, 10], [9, 10, 9, 22], [0, 22, 9, 22], [0, 0, 0, 22]];
  for (const eixo of contorno) parede(topo, eixo, TE, 13, 1.0);
  topo.add(caixa(5.5, 7.6, 13, 12, 10, 16.2, material("cmaq", 0xd9d4ca)));
  topo.userData = { base: 13 };
  predio.add(topo);

  const medidas = new THREE.Group();
  const linhaMat = new THREE.LineBasicMaterial({ color: 0xe07a1f });
  const linha = (pts) => {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(...p))), linhaMat);
    l.renderOrder = 9;
    medidas.add(l);
  };
  const cota = (a, b, texto, pos) => {
    linha([a, b]);
    const sp = rotulo(texto, 1.4, "#ffffff", "rgba(224,122,31,0.95)");
    sp.position.set(...pos);
    medidas.add(sp);
  };
  cota([0, -1.5, 0], [20, -1.5, 0], "20,00 m", [10, -1.5, 0.8]);
  cota([-1.5, 0, 0], [-1.5, 22, 0], "22,00 m", [-1.5, 11, 0.8]);
  cota([21.5, -1.5, 0], [21.5, -1.5, 16.2], "16,20 m", [21.5, -1.5, 8.1]);
  NIVEIS.forEach((z, i) => {
    linha([[20, -0.3, z], [21.5, -1.5, z]]);
    const sp = rotulo(["Térreo +0,00", "1º +4,00", "2º +7,00", "3º +10,00", "Cobertura +13,00"][i], 0.9);
    sp.position.set(24.5, -1.5, z + 0.5);
    medidas.add(sp);
  });
  medidas.visible = false;
  predio.add(medidas);

  const estado = { visiveis: 4, explodir: 0, medidas: false };

  function aplicar() {
    andares.forEach((g, i) => {
      g.visible = i < estado.visiveis;
      g.position.z = i * estado.explodir * 2.5;
      g.userData.rotulos.visible = estado.visiveis < 4 && i === estado.visiveis - 1;
    });
    topo.visible = estado.visiveis === 4;
    topo.position.z = 4 * estado.explodir * 2.5;
    medidas.visible = estado.medidas && estado.explodir === 0;
  }
  aplicar();

  return {
    grupo: predio,
    mostrarAndares(n) { estado.visiveis = n; aplicar(); },
    explodir(on) { estado.explodir = on ? 1 : 0; aplicar(); },
    medidas(on) { estado.medidas = on; aplicar(); },
    estado,
  };
}

export async function encaixeNaPlanta() {
  const cal = await (await fetch("./calibracao.json")).json();
  const s = cal.pxPorMetro / cal.larguraPx;
  return {
    escala: s,
    x: (cal.origemPx[0] - cal.larguraPx / 2) / cal.larguraPx,
    y: (cal.origemPx[1] - cal.alturaPx / 2) / cal.larguraPx,
    proporcao: cal.alturaPx / cal.larguraPx,
  };
}
