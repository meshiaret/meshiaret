// Generates assets/header.svg: a terminal that types itself.
// Edit SCRIPT below, then run:  node scripts/header.mjs
//
// Why SMIL (<animate>, <set>) and not CSS or JS?
// GitHub shows README images through <img> (via its camo proxy). Inside <img>,
// scripts never run and external fonts never load. SMIL still animates.
import { writeFile } from "node:fs/promises";

const SCRIPT = [
  { cmd: "whoami", out: ["boitumelo ngwenya · full stack developer · bulawayo, zw"] },
  { cmd: "cat stack.txt", out: ["angular   nestjs   typescript   mongodb   (and whatever breaks)"] },
  {
    cmd: "git log --oneline career | head -3",
    out: [
      "#a1f3e9c  feat: devsecops (in progress, tests pending)",
      "#7c02b4d  feat: developer @ appstrax",
      "#d3adb33  chore: retire velora software",
    ],
  },
  { cmd: "sudo rm -rf bugs/", out: ["!rm: cannot remove 'bugs/': they are load-bearing"] },
];

const W = 860, FS = 15, CW = FS * 0.6, LH = 24, PAD = 28, TOP = 64;
const TYPE_MS = 55, PAUSE_MS = 450, START_MS = 600;
const C = { bg: "#0d1117", bar: "#161b22", text: "#c9d1d9", dim: "#8b949e", green: "#3fb950", red: "#ff6b61", hash: "#d29922" };

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const s = (ms) => `${(ms / 1000).toFixed(3)}s`;

let t = START_MS, y = TOP, id = 0;
const body = [];

for (const { cmd, out } of SCRIPT) {
  // Prompt appears, then the command types one character at a time.
  const n = cmd.length;
  const x0 = PAD + CW * 2;
  const widths = Array.from({ length: n + 1 }, (_, i) => (i * CW).toFixed(1)).join(";");
  const keyTimes = Array.from({ length: n + 1 }, (_, i) => (i / n).toFixed(4)).join(";");
  body.push(`
  <clipPath id="c${id}"><rect x="${x0}" y="${y - FS}" width="0" height="${LH}">
    <animate attributeName="width" begin="${s(t)}" dur="${s(n * TYPE_MS)}" values="${widths}" keyTimes="${keyTimes}" calcMode="discrete" fill="freeze"/>
  </rect></clipPath>
  <g opacity="0"><set attributeName="opacity" to="1" begin="${s(t - 150)}" fill="freeze"/>
    <text x="${PAD}" y="${y}" fill="${C.green}">$</text>
    <text x="${x0}" y="${y}" fill="${C.text}" clip-path="url(#c${id})">${esc(cmd)}</text>
  </g>`);
  id++;
  t += n * TYPE_MS + PAUSE_MS;
  y += LH;

  // Output lines appear at once, like a real terminal.
  for (const line of out) {
    let fill = C.dim, txt = line;
    if (line.startsWith("!")) { fill = C.red; txt = line.slice(1); }
    let inner = esc(txt);
    if (line.startsWith("#")) {
      txt = line.slice(1);
      const [hash, ...rest] = txt.split(" ");
      inner = `<tspan fill="${C.hash}">${esc(hash)}</tspan>${esc(" " + rest.join(" "))}`;
    }
    body.push(`  <text x="${PAD}" y="${y}" fill="${fill}" opacity="0" xml:space="preserve">${inner}<set attributeName="opacity" to="1" begin="${s(t)}" fill="freeze"/></text>`);
    y += LH;
  }
  t += PAUSE_MS;
  y += 8;
}

// Final prompt with a blinking cursor.
body.push(`
  <g opacity="0"><set attributeName="opacity" to="1" begin="${s(t)}" fill="freeze"/>
    <text x="${PAD}" y="${y}" fill="${C.green}">$</text>
    <rect x="${PAD + CW * 2}" y="${y - FS + 2}" width="${CW}" height="${FS + 2}" fill="${C.text}">
      <animate attributeName="opacity" values="1;0" dur="1s" calcMode="discrete" repeatCount="indefinite" begin="${s(t)}"/>
    </rect>
  </g>`);

const H = y + PAD;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Terminal: Boitumelo Ngwenya, full stack developer in Bulawayo. Stack: Angular, NestJS, TypeScript, MongoDB. Heading toward DevSecOps.">
  <title>boitu@bulawayo</title>
  <rect width="${W}" height="${H}" rx="12" fill="${C.bg}"/>
  <path d="M0 12a12 12 0 0 1 12-12h${W - 24}a12 12 0 0 1 12 12v24H0z" fill="${C.bar}"/>
  <circle cx="22" cy="18" r="6" fill="#ff5f57"/><circle cx="42" cy="18" r="6" fill="#febc2e"/><circle cx="62" cy="18" r="6" fill="#28c840"/>
  <text x="${W / 2}" y="23" fill="${C.dim}" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="13" text-anchor="middle">boitu@bulawayo: ~</text>
  <g font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace" font-size="${FS}">${body.join("\n")}
  </g>
</svg>
`;

await writeFile(new URL("../assets/header.svg", import.meta.url), svg);
console.log(`assets/header.svg written: ${W}x${H}, plays for ${(t / 1000).toFixed(1)}s`);
