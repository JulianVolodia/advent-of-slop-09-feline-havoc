# Feline havoc

A platform game for [Advent of AI Slop](https://advent-of-slop.quesma.com), day 9 (feline havoc). The cat walks along
paper chains and pops the baubles (bombki) hanging on them. People walk past in the foreground, showing only their torso
and arms. Hide while they pass; if they spot the cat anywhere, on a chain or on the floor, they grab it and the game ends.

## Keys

- `←` `→` or `A` `D`: walk
- `Space`, `↑` or `W`: jump
- `↓` or `S` (hold): hide on a chain or on the floor, where the cat fades out (greyed). On the first level this does not work: walk off the end of a chain above a present to drop into it; it hides inside, and a jump gets it out
- `Enter`: start, or continue after a level or a game over

Clear a level by popping every bauble. Each level has more people, and they walk faster.
The best score is kept in this browser.

## Sources

None. Everything is drawn in code, and there are no pictures, sounds or fonts from elsewhere.

## How it was made

With Claude Code, using Claude Haiku 5.5. The game is drawn on a canvas with plain TypeScript, Vite and no game library.
Token count: not recorded.

## Run it

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm test
pnpm build
```
