# Ocean Depths

A single scrolling page that takes you from the sunlit surface to the bottom of the Mariana Trench. Animals, record dives and shipwrecks sit at their true depths along the way. Below the descent, an instrumented 3D water column and a lab of measured profiles explain why the ocean changes as it gets deeper.

Live at https://www.depth.surf

## What's on the page

The page reads top to bottom, in the order you descend.

1. **Hero (the surface).** Title, a short lede and two ways in: **Dive** (a slow automatic descent) or straight to the 3D column. `?title=wave` switches the title to an alternative variable-font wave treatment. Both variants are kept while that choice is open.
2. **The atlas.** One long descent from 0 to 10,935 m on a piecewise depth scale, so the busy upper ocean gets room and the trench still feels far away.
   - 34 entries: 23 line-art plates (animals, the Bathysphere, RMS Titanic, USS Samuel B. Roberts, DSV Alvin, Trieste) and 11 notes (the recreational scuba limit, free-dive and scuba records, a WWII U-boat's limit, 1% light, the last of the sunlight, the deepest dive by a mammal, the abyssal plain, Cameron, Vescovo, Challenger Deep). Each entry is drawn at its depth, inside its own zone, and record dives hang off their animals as dotted bars.
   - A sticky label for each of the five zones, and a readout card at each boundary. The cards show temperature, oxygen, pressure, light and sound speed for the selected conditions, computed from the lab's models.
   - **Depth gauge.** A pinned instrument that rolls to the depth under the middle of the screen, with zone, pressure, temperature, light and a mini 3D column. It has three buttons: **Dive / Pause**, **Landmarks** (the Eiffel Tower, Burj Khalifa, Grand Canyon and Mount Everest drawn to scale), and **3D view**.
   - Below 200 m, moving the pointer (or dragging) stirs up bioluminescent sparks. Marine snow drifts through the dark water.
3. **Instruments: the water column.** A 3D block of the whole water column (Three.js), with zone labels, depth ticks, record markers that link back to the atlas, animals for the selected conditions, and water features such as the thermocline, SOFAR axis and oxygen minimum. It has these controls:
   - **Profile:** Shelf, Slope, Abyss and Hadal set how deep the column runs.
   - **Layers:** light, bioluminescence, migration and the SOFAR channel. "Separate layers" pulls the zones apart.
   - **Conditions:** Tropical, Polar, Upwelling and Vent field. Each one changes the profiles, the stat strip, the zone notes and the animals shown.
   - Hover a zone for its readings. Click one to open the **inspector**, a side panel with modelled ranges, sparklines, notes and links to the lab and the atlas.
   - Without WebGL, the same view is drawn as a 2D column with the same overlay, hover and inspector.
4. **The lab.** The same five zones measured six ways. It shows vertical profiles of temperature, salinity, oxygen, light, sound speed and density, with the other three conditions as faint comparison lines and computed features (thermocline, oxygen minimum, 1% light, SOFAR axis, pycnocline). It also has a 24-hour diel-migration heatmap and a temperature–salinity diagram with named water masses. A hover crosshair links the charts.
5. **Footer.**

### Colour comes from depth

There is no theme or palette switch. The water colour is a fixed gradient: pale at the surface, near-black in the trench. Every piece of text, every plate line and the gauge are re-inked for the water behind them, solved for WCAG AA contrast (`inksFor` / `applyInks` in `atlas.js`). The page chrome and the browser's `theme-color` follow the depth you are at.

### The science, briefly

- Zones: epipelagic 0–200 m, mesopelagic 200–1,000 m, bathypelagic 1,000–4,000 m, abyssopelagic 4,000–6,000 m, hadal 6,000–10,935 m (Challenger Deep, Greenaway et al. 2021). Zone names follow absolute depth in every condition.
- Profiles are representative analytic fits, not observations (`lab.js`). Sound speed uses Mackenzie (1981). Density is a linear σθ approximation. Pressure is `1 + z/10.06 + 2.2e-7·z²` atm, which gives about 1,114 atm at the floor. Light falls to 1% at the euphotic depth of each condition.
- Key sources for the records: WHOI (Titanic, Alvin), the Natural History Museum (deepest fish), Guinness World Records (deepest wreck, scuba), the Australian Antarctic Division (emperor penguin). Examples: the Titanic was found in 1985 by the towed sled Argo, and Alvin first took people down to it in 1986. The deepest fish ever filmed was a snailfish at 8,336 m (Izu-Ogasawara Trench, 2022). The deepest known wreck is USS Samuel B. Roberts at 6,865 m.

## Guided tour

A five-chapter narrated tour (the book icon, top left). Captions reveal word by word on their own clock. Timed actions glide the atlas, highlight layers, hover zones and switch conditions, and an ambient soundscape ducks under the narration. Chapters, in order:

1. **Descent through the zones** (about 115 s): glides through the atlas, past the scuba limit, sperm whales, the Titanic, the deepest fish and the Trieste.
2. **The water column** (about 65 s): the five zones and what shapes them (light, the thermocline, pressure, marine snow).
3. **The SOFAR channel** (about 100 s): sound-speed physics and the channel as a waveguide.
4. **The great migration** (about 85 s): diel vertical migration and the carbon pump.
5. **Ocean conditions** (about 90 s): tropical, polar, upwelling and vent field.

### Narration audio (Gemini TTS)

Narration text lives in `scripts/narration.js`, one entry per `audio/<id>.mp3`. Generate it with Gemini text-to-speech:

```bash
export GEMINI_API_KEY=your_key_here   # from https://aistudio.google.com/apikey — never commit it
node scripts/generate-audio-gemini.js              # all chapters
node scripts/generate-audio-gemini.js 02-zones     # just one
```

Requests are paced for the free tier (about 3 per minute) and retried on rate limits. Raw output is cached as `audio/tts-cache/*.wav` (gitignored), so a re-run only generates missing chapters. Pass `--force` to redo everything. Install ffmpeg (`brew install ffmpeg` on macOS) so the WAVs get converted to the `.mp3` files the page loads. Optional settings: `GEMINI_TTS_DELAY_MS` (default 21000), `GEMINI_TTS_VOICE` (default `Charon`), `GEMINI_TTS_MODEL` (default `gemini-3.8-flash-tts`) and `GEMINI_TTS_STYLE`.

Tour actions are timed in seconds against each chapter's audio (`tourChapters` in `index.html`). After regenerating a chapter, re-check its action times.

The older ElevenLabs generator still works: `ELEVENLABS_API_KEY=<key> ELEVENLABS_VOICE_ID=<voice_id> node scripts/generate-audio.js`.

## How it's built

There is no build step and no framework. It is static files, with Three.js r128 loaded from a CDN. Open `index.html` through any static server.

| Piece | Technology |
|---|---|
| Atlas, gauge, plates | DOM + inline SVG, canvas for sparks and marine snow |
| 3D column | Three.js r128, with a 2D canvas fallback when WebGL is unavailable |
| Lab charts | Hand-built SVG |
| Ambient sound | Web Audio API, three layered WAV loops with crossfades |
| Narration | Pre-generated MP3 (Gemini TTS) |
| URL state | `?mode=`, `?level=`, `?heatmap=`, `?overlay=`, `?title=wave` |
| Type | Instrument Serif (display), Geist (text), Geist Mono (data and labels) from Google Fonts; Material Symbols Outlined for icons |

### Files

```
index.html          Page markup, base styles, state, conditions (modeConfigs), the 3D column
                    and its 2D fallback, the stat strip, ambient sound and the guided tour
atlas.js            The descent: entries, depth scale, layout, zone readouts, gauge, Dive,
                    Landmarks, sparks and marine snow, depth-driven colour and contrast
atlas-plates.js     The plate drawings (240 x 160 line art, one weight, profiles facing left)
atlas.css           Atlas, gauge, hero and plate styles
lab.js              Profile models (T, S, O2, light, sound speed, density, pressure), the lab
                    charts and the zone inspector; exposes window.oceanLab
type.css            Type scale, spacing and shared label roles, loaded last
scripts/
  narration.js            Narration text for each chapter
  generate-audio-gemini.js Gemini TTS generator
  generate-audio.js       ElevenLabs TTS generator
audio/
  01-overview.mp3 … 05-modes.mp3   Chapter narration
  gentle-waves.wav, immersive-sea.wav, ocean-waves.wav   Ambient loops
```

## License

MIT, see `LICENSE`.
