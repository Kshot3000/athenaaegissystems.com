// What her face does as she speaks, taken from the app (apps/athena-aegis/ui/athena-head.mjs
// in Kshot3000/Athena-Open-Source-, Apache-2.0). Pure logic; statue.mjs draws it.

const keep = value => Math.max(0, Math.min(1, value));

/**
 * What her face does. Her lips follow the real loudness of her voice and rest
 * when it is silent; `tone` is what she is saying (toneOf), -1 sorry to 1 glad.
 */
export function expressionOf({ seconds = 0, voice = 0, bright = .32, state = "standby", tone = 0, lids = 0 }) {
  const loud = state === "speaking" && Number.isFinite(voice) ? keep(voice) : 0;
  // Bright consonants spread the lips. Softer voiced sounds round them.
  // An absent frequency measurement is neutral, never a synthetic syllable.
  const shape = Number.isFinite(bright) ? Math.max(-1, Math.min(1, (bright - .32) * 3)) : 0;
  const speaking = loud > .02;
  const thinking = state === "thinking" || state === "tool", listening = state === "listening";
  const glad = keep(tone), sorry = state === "error" ? .8 : keep(-tone);
  return {
    lids: keep(lids),
    open: keep(loud ** .75 * (.47 - .19 * Math.max(0, shape))),
    wide: keep(loud * .74 * Math.max(0, shape)),
    round: keep(loud * .88 * Math.max(0, -shape)),
    smile: keep((sorry || state === "aegis" ? 0 : .34) + .5 * glad + (listening ? .12 : 0)),
    lift: keep((listening ? .38 : 0) + (speaking ? .30 * loud * (.5 + .5 * Math.sin(seconds * 1.7)) : 0) + .22 * glad),
    frown: keep((thinking ? .26 : 0) + (state === "aegis" ? .62 : 0)),
    care: keep(sorry * .85 + (thinking ? .16 : 0)),
  };
}

/** Playback has its own short release so the orb can keep glowing after
 * the lips have closed. Discard the last voice on interruption. */
export function advanceSpeech(previous, frame, ms) {
  if (!frame) return { voice: 0, bright: .32 };
  const target = Number.isFinite(frame.voice) ? keep(frame.voice) : 0;
  previous ??= { voice: 0, bright: .32 };
  const elapsed = Math.min(200, Math.max(0, ms));
  const ease = (value, end, duration) => end + (value - end) * Math.exp(-elapsed / duration);
  const voice = ease(previous.voice, target, target > previous.voice ? 22 : 36);
  if (voice < .02) return { voice: 0, bright: .32 };
  const bright = Number.isFinite(frame.bright) ? keep(frame.bright) : .32;
  return { voice, bright: target ? ease(previous.bright, bright, 42) : previous.bright };
}
