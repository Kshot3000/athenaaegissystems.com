/** Chess against Athena on the page: the app's own board, pieces, rules and engine. */
import { createChessScene } from "./chess-scene.mjs";
import { PIECES, STRENGTHS, afterMine, bookMove, captured, ending, newGame, readMove, strength } from "./chess-source.mjs";

export async function createBoard({ canvas, words, status, form, back, fresh, level: levels, phone, motion, voice }) {
  let game = newGame(), chosen = null, thinking = false, turn = 0, helper = null, asks = 0, level = "easy";
  levels.replaceChildren(...STRENGTHS.map(s => new Option(s.name, s.id, false, s.id === level)));
  // With a mouse a piece can also be carried. A finger scrolls the page, so there it is a tap.
  const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches, side = phone ? 12 : 24;
  if (mouse) form.querySelector("label").textContent = "Drag a piece, or type a move";
  const mayLift = square => mouse && !thinking && !scene.busy && !game.isGameOver() && game.get(square)?.color === "w" && game.moves({ square }).length > 0;
  const scene = await createChessScene(canvas, { phone, onSquare: tap, mayLift, onLift(square) { chosen = square; lights(); }, onDrop });
  scene.setPanels({ left: side, right: side, top: side, bottom: side });
  const spots = () => game.board().flat().filter(Boolean).map(({ square, type, color }) => ({ square, type, color }));
  const say = text => { words.textContent = text; };

  // The engine works off the main thread, or here when a worker is refused.
  function ask(options) {
    const direct = () => import("./chess-worker.mjs").then(m => m.search(options));
    if (helper === false) return direct();
    try { helper ??= new Worker(new URL("./chess-worker.mjs", import.meta.url), { type: "module" }); } catch { helper = false; return direct(); }
    const id = ++asks, worker = helper;
    return new Promise((done, fail) => {
      const over = () => { worker.removeEventListener("message", heard); worker.removeEventListener("error", broke); };
      const heard = ({ data }) => { if (data.id !== id) return; over(); data.error ? fail(new Error(data.error)) : done(data.move); };
      const broke = () => { over(); if (helper === worker) helper = false; worker.terminate(); direct().then(done, fail); };
      worker.addEventListener("message", heard); worker.addEventListener("error", broke); worker.postMessage({ id, ...options });
    });
  }
  function lights() {
    const list = [], was = game.history({ verbose: true }).at(-1);
    if (was) list.push(["last", was.from], ["last", was.to]);
    if (game.isCheck()) list.push(["check", spots().find(p => p.type === "k" && p.color === game.turn()).square]);
    if (chosen) { list.push(["chosen", chosen]); for (const m of new Map(game.moves({ square: chosen, verbose: true }).map(m => [m.to, m])).values()) list.push([m.captured ? "take" : "to", m.to]); }
    scene.light(list);
  }
  function render() {
    const end = ending(game, "w");
    status.textContent = end ? { won: "You win", lost: "Athena wins", drawn: "A draw" }[end.result] : thinking ? "Athena is thinking" : game.isCheck() ? "You are in check" : "Your move";
    back.disabled = !game.history().length;
  }
  async function play(move) {
    const mine = turn; chosen = null;
    const made = game.move({ from: move.from, to: move.to, promotion: move.promotion }), row = made.from[1];
    const rook = made.san.startsWith("O-O-O") ? { from: `a${row}`, to: `d${row}` } : made.san.startsWith("O-O") ? { from: `h${row}`, to: `f${row}` } : null;
    thinking = made.color === "w" && !game.isGameOver(); render(); scene.think(thinking); lights();
    const settled = scene.move({ from: made.from, to: made.to, piece: made.piece, color: made.color, taken: made.captured ? made.isEnPassant() ? made.to[0] + row : made.to : null, rook, promotion: made.promotion });
    if (made.color === "b") return say(afterMine(game, made, "w", { newOpening: null }));
    if (game.isGameOver()) return say(ending(game, "w").text);
    try {
      const { level: depth, randomness } = strength(level);
      const [found] = await Promise.all([(level === "gentle" ? null : bookMove(game)) ?? ask({ fen: game.fen(), level: depth, randomness }), settled]);
      if (mine !== turn) return;
      const reply = game.moves({ verbose: true }).find(m => m.from === found.from && m.to === found.to && (!m.promotion || m.promotion === "q"));
      if (!reply) throw new Error("no such move");
      await play(reply);
    } catch { if (mine !== turn) return; thinking = false; scene.think(false); render(); say("Something went wrong while I was working out my move. Take back your move and try again."); }
  }
  function tap({ ground, piece }) {
    if (thinking || scene.busy || game.isGameOver()) return;
    const targets = chosen ? game.moves({ square: chosen, verbose: true }) : [], hit = [piece, ground].find(s => s && targets.some(m => m.to === s));
    // A pawn that reaches the far side becomes a queen; typing e8=N asks for another piece.
    if (hit) return void play(targets.find(m => m.to === hit && (!m.promotion || m.promotion === "q")));
    const own = [piece, ground].filter(s => s && game.get(s)?.color === "w"), mine = own.find(s => game.moves({ square: s }).length) ?? own[0];
    chosen = mine && mine !== chosen ? mine : null;
    if (chosen && !game.moves({ square: chosen }).length) { say(`Your ${PIECES[game.get(chosen).type]} on ${chosen} has nowhere to go just now.`); chosen = null; }
    lights();
  }
  /** A piece was let go over a square; true when that is a move. */
  function onDrop(from, to) {
    const move = game.moves({ square: from, verbose: true }).find(m => m.to === to && (!m.promotion || m.promotion === "q"));
    if (move) void play(move); else { chosen = null; lights(); }
    return Boolean(move);
  }
  function lay(text) { turn++; thinking = false; chosen = null; scene.think(false); scene.set(spots(), captured(game)); lights(); render(); say(text); }
  form.addEventListener("submit", event => {
    event.preventDefault();
    const box = form.querySelector("input");
    if (!box.value.trim() || thinking || scene.busy) return;
    if (game.isGameOver()) return say("This game is over. Start a new one to play on.");
    const read = readMove(game, box.value);
    if (read?.move) { box.value = ""; void play(read.move); } else say(read?.problem ?? "I did not catch a move in that. Try e4, or knight to f3.");
  });
  back.addEventListener("click", () => { do game.undo(); while (game.turn() !== "w" && game.history().length); lay("Your move is back. Try something else."); });
  fresh.addEventListener("click", () => { game = newGame(); lay("The board is set. You have the white pieces, so you move first."); });
  levels.addEventListener("change", () => { level = strength(levels.value).id; });
  lay("The board is set. You have the white pieces, so you move first.");
  return { start: () => scene.start({ motion, voice }), stop: () => scene.stop(), get scene() { return scene; }, get game() { return game; } };
}
