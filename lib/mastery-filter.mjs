// When enabled, show only entries that still require mastery.
export function matchesMasteryFilter(hideMastered, eligible, recorded) {
  return !hideMastered || (eligible && recorded !== true);
}
