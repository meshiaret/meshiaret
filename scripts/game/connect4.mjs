// Pure game logic. No files, no network, no GitHub. That makes it easy to test.
export const ROWS = 6;
export const COLS = 7;
export const EMPTY = ".";

export function newGame(gameNo = 1) {
  return {
    gameNo,
    board: Array.from({ length: ROWS }, () => Array(COLS).fill(EMPTY)),
    turn: "R",
    moves: [],
    lastMover: null,
  };
}

// The ONLY accepted title format. Anything else is rejected before it touches state.
// Anchored (^...$) so "c4|drop|3; rm -rf /" does not match.
const MOVE = /^c4\|drop\|([1-7])$/;
// GitHub logins: letters, digits, single hyphens, max 39 chars.
const LOGIN = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;

export function parseMove(title) {
  const m = MOVE.exec(String(title ?? "").trim());
  return m ? Number(m[1]) - 1 : null; // 0-based column
}

export function isValidLogin(login) {
  return LOGIN.test(String(login ?? ""));
}

export function dropRow(board, col) {
  for (let r = ROWS - 1; r >= 0; r--) if (board[r][col] === EMPTY) return r;
  return -1;
}

export function isWin(board, r, c) {
  const me = board[r][c];
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  return dirs.some(([dr, dc]) => {
    let n = 1;
    for (const s of [1, -1]) {
      let rr = r + dr * s, cc = c + dc * s;
      while (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && board[rr][cc] === me) {
        n++; rr += dr * s; cc += dc * s;
      }
    }
    return n >= 4;
  });
}

// Returns { ok, reason?, result?: "win" | "draw" | "continue" }.
// Mutates game only when ok is true.
export function play(game, col, user, owner) {
  if (col === null) return { ok: false, reason: "bad-format" };
  if (user === game.lastMover && user !== owner) return { ok: false, reason: "double-move" };
  const r = dropRow(game.board, col);
  if (r === -1) return { ok: false, reason: "column-full" };

  const colour = game.turn;
  game.board[r][col] = colour;
  game.moves.push({ user, col: col + 1, colour });
  game.lastMover = user;

  if (isWin(game.board, r, col)) return { ok: true, result: "win", colour };
  if (game.board[0].every((x) => x !== EMPTY)) return { ok: true, result: "draw", colour };
  game.turn = colour === "R" ? "Y" : "R";
  return { ok: true, result: "continue", colour };
}
