# PingPong

3D table tennis in your browser. Beat Otto in the club, Mira on the rooftop and Vega in the arena, and keep a print of every match you win.

**[Play it now](https://barzibahadin.github.io/PingPong/)**

![The menu, with a blue table in a sunny club](docs/menu.webp)

| Otto, easy | Mira, medium | Vega, hard |
|---|---|---|
| ![A blue table in a club with sun on a wooden floor](docs/easy.webp) | ![A green table on a city rooftop at dusk](docs/medium.webp) | ![A blue table on a red floor in front of a dark crowd](docs/hard.webp) |

Win, and the match becomes a print. Each streak of light is one shot, wider where the ball flew higher. The winning shot goes on top.

![The result screen, with the print of an 11 to 6 win](docs/print.webp)

## What is in it

- **Three opponents.** Otto plays in the club, wears a flat cap and complains about creaky knees. Mira plays on a rooftop at dusk and nods to a beat. Vega plays in the arena and says "Too easy." They step, reach for the ball, celebrate and sulk.
- **Real rules and spin.** Topspin dips and kicks forward, backspin slows down, sidespin curves.
- **A print of every win.** Your last 24 wins hang on a wall in your browser, and you can save any of them as a picture.
- **Works on** computers, tablets and phones, with mouse, keyboard, touch or a game controller.
- **Works offline** after the first visit, and can be added to a phone's home screen.
- **Respects your settings.** If your device asks for less motion, the camera stays still and prints appear at once.

## Play

| | Move | Serve | Pause |
|---|---|---|---|
| Mouse | Move the mouse | Click | Pause button |
| Keyboard | Arrow keys or WASD | Space | Esc |
| Phone | Slide your finger anywhere | Tap | Pause button |
| Controller | Left stick | A | Start |

- First to 11, win by 2. The serve swaps every 2 points, and every point from 10-10.
- Let the ball bounce before you hit it.
- Hit it with the edge of the bat to aim, and swing as you hit to add spin. A warm trail is topspin, a cool one is backspin.

## Run it

You need [Node](https://nodejs.org). There is nothing to install.

```bash
npm start
```

Then open [localhost:8765](http://localhost:8765). To check the rules and the ball:

```bash
npm test
```

The live version runs on GitHub Pages, straight from `main`. There is no build step, so any static host works.

## Inside

| File | What it does |
|---|---|
| `src/game.js` | Rules, ball, spin and the computer player |
| `src/places.js` | The three places and their light |
| `src/looks.js` | The table, net and bats |
| `src/people.js` | The three opponents and how they move |
| `src/print.js` | Recording, drawing and keeping prints |
| `src/main.js` | Camera, bats and the match on screen |
| `src/app.js` | Screens, mouse, touch, keyboard and controller |
| `src/sound.js` | Every sound, made in code |
| `sw.js` | Lets it work offline |

Plain JavaScript and [three.js](https://threejs.org) 0.188. `vendor/three.js` holds only the parts the game uses, listed in `vendor/three.entry.js` and bundled with esbuild. The fonts are Big Shoulders and Familjen Grotesk. No trackers, and nothing loads from other sites.

To add another part of three.js, list it in `vendor/three.entry.js`, then with three and esbuild installed run:

```bash
npx esbuild vendor/three.entry.js --bundle --minify --format=esm --legal-comments=inline --outfile=vendor/three.js
```

## Good to know

- It needs a browser with WebGL, which draws the 3D.
- Prints live in your browser only. Clearing its data removes them, so save the ones you love.
- Tested in Chrome at computer, tablet and phone sizes. Not tested yet in Safari, on a real phone or with a real controller.

## Licences

| Part | Made by | Licence | Full text |
|---|---|---|---|
| PingPong, the game | © 2026 Barzy Bahadin | MIT | [LICENSE](LICENSE) |
| [three.js](https://github.com/mrdoob/three.js) 0.188, draws the 3D | © 2010-2026 three.js authors | MIT | [three.LICENSE](vendor/three.LICENSE) |
| [Big Shoulders](https://github.com/xotypeco/big_shoulders), the title font | © 2019 The Big Shoulders Project Authors | SIL Open Font License 1.1 | [shoulders.LICENSE](assets/shoulders.LICENSE) |
| [Familjen Grotesk](https://github.com/Familjen-Sthlm/Familjen-Grotesk), the text font | © 2021 The Familjen Grotesk Project Authors | SIL Open Font License 1.1 | [familjen.LICENSE](assets/familjen.LICENSE) |

In short:

- **MIT:** use, change, share or sell it, as long as you keep the copyright and licence text with it. There is no warranty.
- **SIL Open Font License:** use the fonts freely and ship them with your project, as long as you keep their licence. You cannot sell the fonts on their own, and changed versions must keep the same licence.

The places, opponents, icon and pictures were made for this game and are covered by its MIT licence. The sounds are made in code.
