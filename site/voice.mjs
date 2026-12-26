/** Her voice on the page: recorded lines (Kokoro, bf_isabella), and how loud they are right now. */
/** Light meets a voice slowly and lets it go more slowly still, eased twice as in the app, or the orb would flicker with every syllable. Seconds. */
export function settle(murmur, hum, loud, passed) {
  const to = (from, goal) => from + (goal - from) * (1 - Math.exp(-passed / (goal > from ? .3 : .6)));
  murmur = to(murmur, loud); return [murmur, to(hum, murmur)];
}

export function createVoice({ caption, changed }) {
  let sound = null, meter = null, heard = null, playing = null, on = false, turn = 0;
  const kept = new Map(), said = new Set();
  function wake() {
    sound ??= new AudioContext();
    if (!meter) { meter = sound.createAnalyser(); meter.fftSize = 512; meter.connect(sound.destination); heard = new Float32Array(meter.fftSize); }
    return sound.resume();
  }
  function hush() { turn++; try { playing?.stop(); } catch { /* it had already ended */ } playing = null; caption(""); }
  async function say({ id, words }) {
    hush();
    const mine = turn;
    if (!kept.has(id)) kept.set(id, fetch(`./assets/voice/${id}.mp3`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then(data => sound.decodeAudioData(data)));
    let tape;
    try { tape = await kept.get(id); } catch { kept.delete(id); if (mine === turn) caption("Her voice could not be loaded."); return; }
    if (mine !== turn || !on) return;
    playing = sound.createBufferSource(); playing.buffer = tape; playing.connect(meter);
    playing.onended = () => { if (mine === turn) { playing = null; caption(""); } };
    caption(words); playing.start();
  }
  return {
    get on() { return on; },
    /** Called from a click. The first line starts at once. */
    async toggle(line) {
      on = !on; changed(on);
      if (!on) return hush();
      await wake(); said.clear(); said.add(line.id); void say(line);
    },
    /** Each line once per visit, only while her voice is on. */
    arrive(line) { if (!on || !line || said.has(line.id)) return; said.add(line.id); void say(line); },
    /** Real loudness, 0 to 1. Silence is 0. */
    level() {
      if (!playing || !meter) return 0;
      meter.getFloatTimeDomainData(heard);
      let sum = 0; for (const v of heard) sum += v * v;
      return Math.min(1, Math.sqrt(sum / heard.length) * 4.2);
    },
  };
}
