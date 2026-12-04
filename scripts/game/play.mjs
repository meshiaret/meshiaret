// Called by .github/workflows/connect4.yml.
// Input comes ONLY from environment variables, never from ${{ }} inside the shell script.
// Output: game/state.json, README.md, and a comment body in $RUNNER_TEMP/c4-comment.md.
import { readFile, writeFile, appendFile } from "node:fs/promises";
import { join } from "node:path";
import { parseMove, isValidLogin, play, newGame } from "./connect4.mjs";
import { renderGame } from "./render.mjs";
import { replaceSection } from "../lib/markers.mjs";

const { ISSUE_TITLE, ISSUE_USER, REPO, OWNER, GITHUB_OUTPUT, RUNNER_TEMP = "." } = process.env;

const root = new URL("../../", import.meta.url);
const statePath = new URL("game/state.json", root);
const readmePath = new URL("README.md", root);

const REASONS = {
  "bad-format": "That title is not a move. Use the links in the README, they fill in the title for you.",
  "double-move": "You played the last move. Let somebody else go. (Connect Four is a team sport now.)",
  "column-full": "That column is full. Pick another one.",
  "bad-user": "I could not read your username. This should not happen. Please open a normal issue.",
};

const state = JSON.parse(await readFile(statePath, "utf8"));
let comment;
let accepted = false;

if (!isValidLogin(ISSUE_USER)) {
  comment = REASONS["bad-user"];
} else {
  const res = play(state.game, parseMove(ISSUE_TITLE), ISSUE_USER, OWNER);
  if (!res.ok) {
    comment = `❌ ${REASONS[res.reason]}`;
  } else {
    accepted = true;
    const g = state.game;
    const col = g.moves.at(-1).col;
    if (res.result === "continue") {
      comment = `✅ Dropped in column ${col}. [See the board](https://github.com/${REPO}#connect-four).`;
    } else {
      const won = res.result === "win";
      if (won) state.wins[ISSUE_USER] = (state.wins[ISSUE_USER] ?? 0) + 1;
      state.last = { gameNo: g.gameNo, winner: won ? ISSUE_USER : null, colour: res.colour, moves: g.moves.length };
      state.game = newGame(g.gameNo + 1);
      comment = won
        ? `🏆 Column ${col} wins game #${g.gameNo}! A new game has started.`
        : `🤝 Column ${col} fills the board. Draw. A new game has started.`;
    }
    await writeFile(statePath, JSON.stringify(state, null, 2) + "\n");
    const readme = await readFile(readmePath, "utf8");
    await writeFile(readmePath, replaceSection(readme, "C4", renderGame(state, REPO)));
  }
}

await writeFile(join(RUNNER_TEMP, "c4-comment.md"), comment + "\n");
if (GITHUB_OUTPUT) await appendFile(GITHUB_OUTPUT, `accepted=${accepted}\n`);
console.log(accepted ? "accepted" : "rejected", "-", comment);
