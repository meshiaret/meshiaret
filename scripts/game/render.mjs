import { COLS, EMPTY } from "./connect4.mjs";

const PIECE = { R: "🔴", Y: "🟡", [EMPTY]: "⚪" };
const NAME = { R: "Red", Y: "Yellow" };

export function moveUrl(repo, col) {
  const title = encodeURIComponent(`c4|drop|${col}`);
  const body = encodeURIComponent("Press **Submit new issue**. A bot plays your move and closes this issue in about 30 seconds.");
  return `https://github.com/${repo}/issues/new?title=${title}&body=${body}`;
}

export function renderGame(state, repo) {
  const g = state.game;
  const head = Array.from({ length: COLS }, (_, i) => `[**${i + 1}**](${moveUrl(repo, i + 1)})`);
  const lines = [
    `**Game #${g.gameNo}** · ${PIECE[g.turn]} ${NAME[g.turn]} to move · click a number to drop a piece`,
    "",
    `| ${head.join(" | ")} |`,
    `|${":-:|".repeat(COLS)}`,
    ...g.board.map((row) => `| ${row.map((x) => PIECE[x]).join(" | ")} |`),
    "",
  ];

  const recent = g.moves.slice(-5).reverse();
  if (recent.length) {
    lines.push("<details><summary>Last moves</summary>", "");
    lines.push(...recent.map((m) => `- ${PIECE[m.colour]} [@${m.user}](https://github.com/${m.user}) → column ${m.col}`));
    lines.push("", "</details>", "");
  }

  if (state.last) {
    const l = state.last;
    lines.push(l.winner
      ? `<sub>Game #${l.gameNo}: ${PIECE[l.colour]} won in ${l.moves} moves. Final piece by @${l.winner}.</sub>`
      : `<sub>Game #${l.gameNo}: draw. Everyone lost, equally.</sub>`);
  }

  const top = Object.entries(state.wins).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (top.length) {
    lines.push("", "<sub>Winning moves: " + top.map(([u, n]) => `@${u} ×${n}`).join(" · ") + "</sub>");
  }
  return lines.join("\n");
}
