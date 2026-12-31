type Line = { min: number; max: number; percentage: number };

/**
 * How many QR codes each line gets, the way the server works it out
 * (reward-plan.ts): rounded down, with the rest going to the largest remainders.
 */
export const allocate = (lines: Line[], quantity: number) => {
  // Hundredths of a percent, so that 33.33 + 33.33 + 33.34 is exactly 100
  const points = lines.map(({ percentage }) => Math.round(percentage * 100) || 0);
  const sum = points.reduce((a, b) => a + b, 0);
  const quantities = points.map((p) => Math.floor((p * quantity) / 10000));
  if (sum === 10000) {
    const left = quantity - quantities.reduce((a, b) => a + b, 0);
    points
      .map((p, i) => ({ i, remainder: (p * quantity) % 10000 }))
      .sort((a, b) => b.remainder - a.remainder || a.i - b.i)
      .slice(0, left)
      .forEach(({ i }) => quantities[i]++);
  }
  const total = (bound: "min" | "max") =>
    lines.reduce((all, line, i) => all + line[bound] * quantities[i], 0);
  return { quantities, percent: sum / 100, minTotal: total("min"), maxTotal: total("max") };
};

const label = ({ min, max }: Line) => (min === max ? `₹${min}` : `₹${min}–₹${max}`);

/** What is wrong with a reward distribution, or null when it can be used. */
export const rewardProblem = (lines: Line[], quantity: number, maxPerQr: number, budget: number) => {
  const sorted = [...lines].sort((a, b) => a.min - b.min);
  for (const [i, line] of sorted.entries()) {
    if (line.max < line.min) return `${label(line)}: the maximum is below the minimum`;
    if (line.max > maxPerQr) return `${label(line)} is above the maximum of ₹${maxPerQr} per QR`;
    if (i > 0 && line.min <= sorted[i - 1].max) return `${label(sorted[i - 1])} and ${label(line)} overlap`;
  }
  const { quantities, percent, maxTotal } = allocate(lines, quantity);
  if (percent !== 100) return `The percentages add up to ${percent}%, not 100%`;
  const empty = lines.find((line, i) => line.percentage > 0 && quantities[i] === 0);
  if (empty) return `${label(empty)}: ${empty.percentage}% of ${quantity} QR codes is less than one code`;
  if (maxTotal > budget) {
    const rupees = (value: number) => `₹${value.toLocaleString("en-IN")}`;
    return `These rewards can come to ${rupees(maxTotal)}, which is over the budget of ${rupees(budget)}`;
  }
  return null;
};
