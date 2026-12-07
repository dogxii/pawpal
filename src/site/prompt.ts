/** The prompt people paste into their own AI. Kept in sync with public/pet-format.md. */
export function aiPrompt(description: string) {
	const who = description.trim() || "a small cute creature of your choice";
	return `Draw a tiny pixel-art desktop pet of: ${who}

It will live in the corner of a web page, sit, walk after the cursor, run, and sleep. Chibi proportions (big head, small body), readable at 48px, a clear silhouette, few colors.

Answer with ONE JSON object and nothing else:

{
  "palette": ["#2b2b2b", "#ffd6a5", "#ffffff"],
  "eye": "a",
  "sit":   ["....", "...."],
  "stand": ["....", "...."],
  "run":   ["....", "...."],
  "sleep": ["....", "...."]
}

Rules:
- Each pose is an array of rows, top to bottom. Every row in every pose has the same length; every pose has the same number of rows.
- At most 24 columns and 24 rows. 16 wide by 12–16 tall works well.
- "." is transparent. "a" is palette[0], "b" is palette[1], … up to "l" (12 colors max).
- Face RIGHT. Feet (or the bottom of the body) on the LAST row.
- "eye" is the letter used for the eyes and NOTHING else, so the pet can blink. Eyes are 1–2 pixels.
- sit: resting, facing right. stand: alert, on its feet. run: mid-stride, legs apart. sleep: lying down or curled up, eyes closed (draw closed eyes with another color).
- Same character, same scale, same colors in every pose. Only "sit" is required; skip a pose rather than draw it badly.
- An outline in a dark color helps it read on any background.

Format spec: https://pet.dogxi.me/pet-format.md`;
}
