const PAIRS = {
  "#818cf8": "#22d3ee",
  "#22d3ee": "#818cf8",
  "#fb923c": "#f472b6",
};

export function meshPair(color) {
  return PAIRS[color] || "#f472b6";
}
