# Kirillion 🏒

*One in a kirillion.* A daily NHL trivia game, made as a fan tribute to Kirill Marchenko (#86).

## How it plays
- **Daily Shift:** three periods, each with one NHL prompt (for example "Name a Vezina Trophy winner, 2000–2025"). You get 5 shots per period.
- Every correct answer is a goal, and rarer answers score more: Tap-in 1 · Wrister 2 · Snipe 3 · Top Shelf 5 · Bar Down 8.
- Each list hides one answer, **the Kirillion**, worth +10.
- **∞ Unlimited:** prompts keep coming and you have 3 lives. Score fewer than 2 goals in a shift and you lose one.
- **Final scoreboard:** shows You vs. Expected by period, with a bell curve of how you did against 3,000 simulated typical fans.
- Answers you don't find are never shown.

## Rotation
25 curated prompts, 3 per day. Each day includes the prompt that has waited longest, and no prompt comes back within 6 days, so every prompt returns every 6–13 days (about 8 on average) and they all get an even share. The 3-prompt sets never repeat for about 5.8 years; after that, the sets unused for longest come back first. Every player gets the same set on the same date, and no server is needed. With 25 prompts, a single prompt has to return roughly every 8 days; add prompts to space them out further. (Days before Dec 7, 2026 keep their original sets, so the archive is unchanged.)

## Run it
It's static: open `index.html` or host the folder anywhere (GitHub Pages works). `index.html` and `questions.js` must sit side by side.

## Answers are locked (no peeking)
`questions.js` holds no readable answers. Each accepted spelling of an answer is turned into a lookup id plus an entry that only that exact spelling can unlock (PBKDF2, 20k rounds). The game learns an answer only when a player types it, and no master key ships with the game. Opening dev tools reveals the questions, the number of answers and their rarities, but not the answers themselves.

## Editing questions
The readable source is `private/questions.src.json`. It's in `.gitignore`, so **never commit it**, and keep your own backup. Each answer is `[name, rarity 1-5, ...aliases]`, `"k"` is the hidden Kirillion, and `"p": 1` marks a list of people (unique surnames are accepted automatically). After editing, rebuild:

```bash
node tools/build-questions.mjs
```

Then commit the new `questions.js`. Every build uses a fresh salt.

---
Fan project. Not affiliated with or endorsed by the NHL, the NHLPA, or any team.
