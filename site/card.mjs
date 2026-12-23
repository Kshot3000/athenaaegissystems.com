// Taken unchanged from the app (ui/pace.mjs), Apache-2.0: a strong graphics card
// gets the orb you can see into.
/** Whether the name a browser gives for the graphics card is a strong one. */
export function strongCard(name = "") {
  const card = String(name);
  if (/laptop|mobile|max-q/i.test(card)) return /RTX (?:[345]0[89]0|A[45]\d00)/i.test(card);
  return /RTX (?:20[78]0|[3-9]0[6-9]0|A[4-6]\d00|[4-6]000)|GTX 1080 Ti|TITAN (?:RTX|V)|\bRX (?:6[789]\d0|7[6-9]\d0|9\d{3})|\bArc\W+(?:\(TM\) )?B\d{3}|Apple M\d+ (?:Max|Ultra)/i.test(card);
}
