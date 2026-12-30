# linushaga.dev

The source for my personal website, [linushaga.dev](https://linushaga.dev). It's a one-page site about me, what I work with and what I'm building, written from scratch in plain HTML, CSS and JavaScript with no frameworks and no build step.

The site is a work in progress.

## Features

- **Binary rain.** Falling columns of bits in the hero section. Each column spells out a real word (like "security" or "linux") in 8-bit binary, one bit per line, then picks a new word at a new random speed.
- **Hero intro.** The name and tagline rise in one after another when the page loads.
- **Typewriter tagline.** Once the intro has finished, the line under the name types a phrase, pauses, deletes it and types the next, using the blinking cursor. It always starts with the same phrase, then goes through the rest in random order without repeats. The line reserves room for the longest phrase, so nothing below it moves. Screen readers get one fixed description instead of the letter-by-letter changes, and without JavaScript the first phrase is shown as plain text.
- **Dark and light mode.** Dark by default, with a toggle in the header. The choice is saved in `localStorage` and applied before the page draws, so a saved light theme doesn't flash dark first. The colors fade between themes instead of snapping.
- **TV glitch.** A small easter egg: switching theme makes the screen twitch like an old TV, with static, scanlines and a rolling band.
- **Reduced motion.** If you've turned on "reduce motion" in your system settings, the binary rain, intro, typewriter, glitch, blinking cursor and smooth scrolling are all switched off. The tagline then just shows the first phrase.
- **Auto-updating footer year.**

## Structure

| File                  | What it holds                                                           |
| --------------------- | ----------------------------------------------------------------------- |
| `public/index.html`   | The page: header, hero, about, projects, contact and footer.            |
| `public/style.css`    | All styling, both themes and the animations.                            |
| `public/theme.js`     | Applies the saved theme before the page draws, so light doesn't flash dark. |
| `public/script.js`    | The binary rain, the typewriter tagline, the theme toggle with its glitch, and the footer year. |
| `public/favicon.svg`  | The browser tab icon: a gold "~/" on the dark background.               |
| `public/_headers`     | Security headers Cloudflare adds to every response, including the Content-Security-Policy and HSTS. |
| `wrangler.jsonc`      | Cloudflare Workers config: serves `public/` as static assets.           |

## Running it locally

There's nothing to install. Serve the `public/` folder with any static server, for example:

```sh
python -m http.server -d public
```

Then go to <http://localhost:8000>.

If you have Node installed, `npx wrangler dev` serves it the same way Cloudflare does, including the headers from `_headers`, at <http://localhost:8787>.

## Deployment

The site is hosted on Cloudflare Workers as static assets. Every push to `main` is built and deployed automatically by Cloudflare Workers Builds, using the config in `wrangler.jsonc`.

## Customizing

- **Rain words:** edit the `data-words` list on the `.binary` element in `public/index.html`.
- **Tagline phrases:** edit the data attributes on the `.tagline` element in `public/index.html`. Separate phrases with `|`, since some contain commas, and write a double quote inside a phrase as `&quot;`.
  - `data-first`: the phrase that's always typed first. It's left out of the random rotation. Also update the two copies of it inside the element: the visually hidden one screen readers read, and the one shown when JavaScript is off or reduced motion is on.
  - `data-second`: the second phrase is picked at random from this list.
  - `data-phrases`: the full pool used after that. It's shuffled and gone through without repeats, then reshuffled, and the same phrase never comes twice in a row. Keep the `data-second` phrases in it too if they should come back later.
  - Timing (typing speed and its random variation, the pause, deleting speed, the gap before the next phrase) is in the constants at the top of the typewriter code in `public/script.js`.
- **Theme colors:** edit the variables at the top of `public/style.css`. `:root` holds the dark theme and `:root[data-theme="light"]` the light one. If you change the dark colors, update the matching `@property` initial values too.
