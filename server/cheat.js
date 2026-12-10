/* ══════════════════════════════════════════════════════════════
   Turns raw signals from one quiz attempt into a verdict. None of
   this blocks a result from being scored — tampering is already
   defeated by replay() recomputing the score itself. This only
   decides whether the result is trustworthy enough to count as
   "verified" on the leaderboard and in the player's history.
   ══════════════════════════════════════════════════════════════ */

const MAX_TAB_SWITCHES = 0;        // any tab-away during a timed question is suspect
const MAX_DEVTOOLS_EVENTS = 0;

function evaluate(perQuestion, clientFlags) {
  const reasons = [];

  const tooFast = perQuestion.filter(p => p.tooFast).length;
  if (tooFast > 0) reasons.push(`${tooFast} answer${tooFast > 1 ? "s" : ""} faster than human reaction time`);

  const outOfRange = perQuestion.filter(p => p.outOfRange).length;
  if (outOfRange > 0) reasons.push(`${outOfRange} reported time${outOfRange > 1 ? "s" : ""} outside the question's clock`);

  const flags = clientFlags || {};
  const tabSwitches = Math.max(0, Number(flags.tabSwitches) || 0);
  if (tabSwitches > MAX_TAB_SWITCHES) reasons.push(`left the tab ${tabSwitches} time${tabSwitches > 1 ? "s" : ""} mid-quiz`);

  const devtoolsEvents = Math.max(0, Number(flags.devtoolsEvents) || 0);
  if (devtoolsEvents > MAX_DEVTOOLS_EVENTS) reasons.push("developer tools were open during the quiz");

  return { verified: reasons.length === 0, reasons };
}

module.exports = { evaluate };
