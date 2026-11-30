# Squaral

An original logic puzzle game by Buildiful®. Grow a clockwise spiral of squares by choosing the correct binary outputs directly from the spiral board. Play with the keyboard or on-screen keypad. The board expands to use available screen space, and the last submitted digit stays highlighted until the next answer or round. Each accepted input briefly animates only its own key, including repeated digits; temporary input locks do not change the other key’s appearance. Reduced-motion preferences are respected. Switch between light and dark mode using the header button. Your appearance preference stays on your device. Use the i button to view logic gate truth tables; the countdown continues while the reference is open.

**Play:** https://buildiful.github.io/squaral/

## Run locally

From this directory, run `python3 -m http.server 8000` and open `http://localhost:8000/`. No build step, dependencies, account or backend is required.

To deploy on GitHub Pages, publish the contents of this directory from the repository root, including `.nojekyll`.

## Tests

Run `node --test tests/game.test.mjs` to verify the gate logic, spiral geometry, difficulty and time format. The game itself runs in a modern browser.

## Privacy and analytics

Gameplay runs locally in the browser. Buildiful Analytics v2.1.0 measures basic visits and round starts/finishes on the official site when permitted. It does not receive answers, scores or levels. See [Privacy](privacy.html) and [Analytics](ANALYTICS.md).

## License

MIT for the application source. Buildiful® branding and supplied assets are excluded; see [TRADEMARKS.md](TRADEMARKS.md).
