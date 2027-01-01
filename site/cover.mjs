/**
 * The white paper's opening: Athena, gathered from her stars, before the great
 * orb and over Olympus at night. It is drawn only while you can see it, so
 * nothing moves behind the text. The still picture underneath shows until the
 * drawing is ready, and where it can't or shouldn't run.
 */
import { ORB, createOrb } from "./light-orb.mjs";
import { createNight } from "./night.mjs";
import { strongCard } from "./card.mjs";
import { advanceSpeech } from "./athena-head.mjs";
import { STATUE, gestureOf, headPose, statuePose } from "./statue.mjs";
import { drift, herself } from "./shapes.mjs";
import { createSpace } from "./stars.mjs";
import { createVoice, settle } from "./voice.mjs";

const $ = id => document.getElementById(id), root = document.documentElement;
const TINT = [.384, .898, 1], GATHER = 4.2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = t => t * t * (3 - 2 * t);
const still = matchMedia("(prefers-reduced-motion: reduce)"), small = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 700;
function turned(yaw, pitch) { const [c, s, d, t] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]; return [c, t * s, -d * s, 0, d, t, s, -t * c, d * c]; }

const button = $("introduce");
let spoke = false;   // once she has said it, the button is ready again
const voice = createVoice({ caption(text) { $("caption").textContent = text; const ended = spoke && !text; spoke = !!text; if (ended && voice.on) void voice.toggle(); }, changed(on) { button.setAttribute("aria-pressed", on); button.querySelector("span").textContent = on ? "Stop" : "Hear her introduce it"; } });
button.hidden = false;
button.addEventListener("click", () => voice.toggle({ id: "paper", words: button.dataset.words }));

async function begin() {
  const count = small ? 26000 : 60000, cover = $("top"), stand = $("stand"), ball = $("orb"), words = cover.querySelector(".title");
  const space = await createSpace($("space"), { count, detail: small ? .7 : 1 }), night = space && createNight($("night"), { small }), orb = space && createOrb(ball.firstElementChild);
  if (!space || !night || !orb) return;
  await Promise.all([night.ready, orb.ready]);
  if (night.lost || orb.lost) return;
  const strong = strongCard(orb.card), her = space.shape(herself(space.stars, STATUE)), cloud = space.shape(drift(count));
  let started = 0, last = 0, seconds = 0, formed = 0, quality = 1, slow = 0, loud = 0, murmur = 0, hum = 0, speech = null, talk = 0, heat = 2, running = false, turn = 0, broken = false;
  const arms = [0, 0], face = headPose({}), swing = { x: 0, y: 0, toX: 0, toY: 0 }, glance = { x: 0, y: 0, until: 0 };
  addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; swing.toX = e.clientX / innerWidth * 2 - 1; swing.toY = e.clientY / innerHeight * 2 - 1; Object.assign(glance, { x: e.clientX, y: e.clientY, until: performance.now() + 5000 }); }, { passive: true });

  function draw(now) {
    const width = innerWidth, height = innerHeight, gone = clamp(scrollY / (cover.offsetHeight * .72));
    for (const id of ["night", "space", "orb"]) $(id).style.opacity = (1 - soft(gone)).toFixed(3);
    if (gone >= 1 || document.hidden || still.matches || broken) { running = false; root.classList.toggle("alive", !still.matches && !broken); return; }
    requestAnimationFrame(draw);
    const passed = Math.min(.05, (now - last) / 1000); last = now; seconds += passed; formed = clamp(formed + passed / GATHER);
    for (const [k, to] of [["x", "toX"], ["y", "toY"]]) swing[k] += (swing[to] - swing[k]) * (1 - Math.exp(-passed * 2.2));
    const heard = voice.level(); loud += (heard - loud) * (1 - Math.exp(-passed / (heard > loud ? .035 : .12))); [murmur, hum] = settle(murmur, hum, loud, passed); speech = advanceSpeech(speech, voice.mouth(), passed * 1000); space.hear(loud, passed);
    talk += ((loud > .015 ? 1 : 0) - talk) * (1 - Math.exp(-passed * 5)); heat += passed * (.02 + .08 * talk);

    // She stands in her place on the page, and the orb rises behind her like a moon.
    const box = stand.getBoundingClientRect(), upright = width < 761;
    const tall = Math.min(box.height * (upright ? 1.3 : 1.22), box.width * 1.9), p = statuePose({ seconds, turn: swing.x * .2, lift: swing.y * .05 });
    const top = box.top + box.height * (upright ? .1 : .035), spot = { x: box.left + box.width * (upright ? .5 : .56), y: top + tall * (.5 - STATUE.crown) };
    // On an upright screen the words rise over her place, and the plate of light she stands on stays above them.
    const ground = upright ? Math.min(box.bottom, words.getBoundingClientRect().top - tall * .04) : box.bottom, foot = (ground - top) / tall + STATUE.crown;
    const fade = foot >= STATUE.feet + .1 ? [1.2, 1.3] : [foot - .24, foot - .02];
    // Olympus stands where there are no words: beside them, or on an upright screen above them.
    const world = upright ? { high: width * .7, low: words.getBoundingClientRect().top + width * .1 } : { high: Math.max(height, width / 2), low: height, from: box.left };
    const globe = { x: spot.x - tall * .02, y: top + tall * .225, across: Math.min(tall * .5, box.width * .9) };

    const head = headPose({ seconds, toward: now < glance.until ? { x: clamp((glance.x - spot.x) / (width * .4), -1, 1), y: clamp((spot.y - tall * .39 - glance.y) / (height * .6), -1, 1) } : talk > .3 ? { x: 0, y: 0 } : null, voice: hum });
    const share = 1 - Math.exp(-passed / .33), quick = 1 - Math.exp(-passed / .09), slowly = 1 - Math.exp(-passed / .52);
    for (const way of ["yaw", "pitch", "roll"]) face[way] += (head[way] - face[way]) * share;
    for (const axis of ["x", "y"]) face.gaze[axis] += (head.gaze[axis] - face.gaze[axis]) * quick;
    face.lids = head.lids;
    gestureOf({ seconds, voice: loud, state: loud > .02 ? "speaking" : "standby", toward: 0 }).forEach((n, i) => { arms[i] += (n - arms[i]) * slowly; });

    const level = talk * .06 + hum * .42, energy = .06 + loud * .9, wake = clamp((formed - .5) / .5), sharpness = Math.min(small ? 1.75 : 1.6, devicePixelRatio || 1) * quality;
    if (strong || turn++ % 2 === 0) night.draw({ width, height, seconds, level, tint: TINT, look: swing, sharpness: small ? 1.25 * quality : strong && quality === 1 ? 1 : .72 * quality, orb: globe, world });
    const size = globe.across / ORB.share; ball.style.width = ball.style.height = `${size.toFixed(1)}px`; ball.style.transform = `translate3d(${(globe.x - size / 2).toFixed(2)}px,${(globe.y - size / 2).toFixed(2)}px,0)`;
    // The owner chose the orb by a picture of this moment.
    orb.draw({ size, seconds: seconds + 118, level, color: TINT, sharpness: strong ? quality : quality * .8, large: strong, phone: small, heat, sound: hum * .7, stir: loud, ward: 0, ripple: talk, swirl: 0, fault: 0 });

    space.begin({ width, height, sharpness });
    const pose = { shape: her, her: true, x: spot.x, y: spot.y, scale: tall, turn: turned(p.yaw, p.pitch), bob: p.bob, size: Math.max(1.7, tall / 400) };
    if (wake > 0) space.body({ middle: pose, tall, fade, turn: pose.turn, bob: p.bob, wake, star: { x: spot.x, y: spot.y - tall * (.5 - .385) }, energy, tint: TINT, seconds, face, arms, voice: loud, speech, dusk: .2 });   // the orb is right behind her here, and it must still shine
    const far = { shape: cloud, x: width / 2, y: height / 2, scale: Math.max(width, height) * .62, turn: turned(seconds * .06, .1), solid: 0, her: false };
    space.dust({ from: formed < 1 ? far : pose, to: pose, mixed: formed < 1 ? soft(formed) : 0, seconds, energy, tint: TINT, fade, tall, share: quality < .6 ? .55 : 1, size: pose.size, power: 1.5, face, arms, wake });
    if (quality > .55) space.finish(.9 + loud * .8);

    // A slow machine gets fewer pixels, never a slideshow.
    if (now - started > 3000) { slow = passed > .03 ? slow + 1 : Math.max(0, slow - .5); if (slow > 24 && quality > .4) { quality *= .8; slow = 0; } }
    if (space.lost || night.lost || orb.lost) { root.classList.remove("alive"); running = false; broken = true; }
  }
  const go = () => { if (running || still.matches || broken || scrollY > cover.offsetHeight * .72) return; running = true; root.classList.add("alive"); requestAnimationFrame(now => { started = last = now; draw(now); }); };
  for (const kind of ["scroll", "resize"]) addEventListener(kind, go, { passive: true });
  document.addEventListener("visibilitychange", go); still.addEventListener("change", go);
  go();
}
begin().catch(error => { root.classList.remove("alive"); console.warn("The opening could not start:", error); });
