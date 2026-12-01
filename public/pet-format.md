# PawPal pet format

A PawPal can be any character. You draw it as tiny pixel art; PawPal gives it the behavior: blinking, watching the cursor, being stroked, thrown, walking back, sleeping.

Paste the JSON into the "Let AI draw it" box on https://pet.dogxi.me, then fix any pixel in the editor.

A complete (tiny) example, a chick that only draws `sit`:

```json
{
  "palette": ["#e8a23a", "#ffd84d", "#2b2420"],
  "eye": "c",
  "sit": [
    "...bbbb...",
    "..bbbbbb..",
    "..bbbbcbaa",
    ".bbbbbbbb.",
    "bbbbbbbbb.",
    "bbbbbbbbb.",
    ".bbbbbbb..",
    "..a...a..."
  ]
}
```

## Rules

- **Poses** are arrays of rows, top to bottom: `sit` (required), `stand`, `run`, `sleep`. Optional extras: `sitWag`, `standWag` (tail-wag frames).
- **Size**: at most 20 × 20. Every row in every pose has the same length and every pose has the same number of rows (shorter ones are padded at the top, so feet stay on the bottom row).
- **Pixels**: `.` is transparent, `a`–`h` are `palette[0]`–`palette[7]`.
- **Facing right**, feet on the last row. PawPal mirrors it when it turns around.
- **`eye`**: the letter used only for the eyes. Mark it and the pet can blink and squint when stroked. Eyes 1–2 pixels.
- **Missing poses are derived**: `stand` = `sit`, `run` = `stand` bobbing a pixel, `sleep` = `sit` with eyes closed, wag frames = their pose.

## Prompt

The site's "Let AI draw it" button copies a ready prompt. In short: chibi proportions, a clear silhouette, few colors, a dark outline, same character and scale in every pose.

## Share codes

A custom pet is stored in its share code (`?p=…` and `data-pet="…"`), so the URL is still its home. Inside the code the sprite is `palette~eye~width~<pose index><run-length rows>~…`.
