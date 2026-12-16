// Hide only eligible entries actually marked mastered.
export function matchesMasteryFilter(hideMastered, eligible, recorded) {
  return !hideMastered || !eligible || recorded !== true;
}
