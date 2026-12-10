---
summary: How one shared engine turns a short episode.json into a rendered 3D short, why it replaced hand-written pages, how body language is written as data, and how every change is proved.
---

Every video in the channel is now a data file. You describe the cast, the set, the lines, the moves and the camera in `episodes/<id>/episode.json`, and one shared [engine](https://github.com/Mona-kecil/shorts/tree/4357115520fdb5844c19174450585d842f7a0ae3/engine) in the shorts repo turns it into a HyperFrames page and an MP4. This chapter explains why the channel moved to that shape, what the file looks like, how characters act in it, and how the engine proves it did not break the videos that already work.

## Why hand-written pages broke

<details class="tldr">
<summary>TL;DR</summary>

The first videos were one big hand-written web page each, copied from the last one and edited. Every cut time was typed in five to nine places, so one change broke something somewhere else. A data file with one clock fixed that.

</details>

The first three episodes were each a single `index.html` of a few hundred lines that an agent copied from the previous episode and edited by hand. The transit episode that reached 221K views was 595 lines. Three.js drew the 3D scene, HyperFrames recorded it, and the page itself held the audio clips, the subtitles and the text animation.

That worked for a test. It did not work for a channel. An agent mapped the transit page line by line in [notes/003-scene-map.md](https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/notes/003-scene-map.md) and found these problems:

- **Two clocks.** The HTML used video time. The 3D code used story time, which was video time minus the 1.5-second hook. Every cut existed in both.
- **Each cut typed five to nine times.** The map says so directly: "each cut is typed 5-9 times, in two clocks that differ by 1.50."
- **Each dialogue line typed four times.** The audio clip, the subtitle pill, the text animation list and the 3D switch all held their own copy, and nothing read one from another.

So moving one line by a tenth of a second meant finding four numbers in two clocks, and a missed one showed up as a subtitle that no longer matched the voice. Every new agent session copied that fragility into the next episode.

The fix was to stop copying pages. The page is now generated. You write the parts that change between episodes, and the engine writes the rest the same way every time.

## The episode file

<details class="tldr">
<summary>TL;DR</summary>

An episode file lists the cast, the set, the lines and subtitles, the moves, the camera and the sound. Times are written once, either as seconds into a scene or as "when that line ends, plus a bit", so moving one line moves everything tied to it.

</details>

The rebuilt transit episode, [episodes/003-nyenggol/episode.json](https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/episodes/003-nyenggol/episode.json), is 338 lines of data. The living-room ad, [episodes/012-sinetron/episode.json](https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/episodes/012-sinetron/episode.json), is 304. Neither holds any code.

The top level describes the world once:

- `cast` names each character and the model file behind it, such as `mertua` for the mother-in-law.
- `sets` describes a place. A `room` has a floor, a wall, a rug, framed pictures and furniture items. A `cabin` is the train interior with a city scrolling past the windows.
- `look` and `looks` hold the lighting and colour, plus named changes to it, such as the bright "ad" look in the sinetron episode.
- `style` holds the subtitle and caption design.
- `packshot` is the end card with the product, its name and the call to action.

Then `scenes` run one after another. Each scene picks a set and holds its own lines, subtitles, sounds, actors and camera.

The most important rule is how time is written. A line can start at a fixed second, or relative to another line:

```json src="https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/episodes/003-nyenggol/episode.json#L104-L107"
"lines": [
  { "id": "s1a", "speaker": "tjA", "wav": "1a_tj.wav", "text": "WOY! Bukan lu doang yang mau ke Bogor!", "at": 0.32, "showFor": 2.12 },
  { "id": "s1b", "speaker": "tjB", "wav": "1b_tj.wav", "text": "Lah, lu yang nyenggol malah ngamuk?!", "at": { "line": "s1a", "edge": "end", "plus": 0.092 }, "showFor": 2.08 }
],
```

The second line starts 0.092 seconds after the first one ends. The length of the first line comes from its WAV file, which the build measures. If the voice is regenerated and comes out longer, the second line, its subtitle and every move tied to it all shift on their own. Nobody retypes a time.

A line without a voice file is a cue: a subtitle with a start, a length, a text and a tone colour. Prototypes use cues only, so they cost nothing. The sinetron ad has no voice at all and is still the funniest of the three ad tests.

## How characters act in data

<details class="tldr">
<summary>TL;DR</summary>

Kenney faces cannot move, so all acting is the body. The file switches animations at set moments, turns and leans the body, bobs it while someone talks, tilts the head, and shakes the camera. Each of these is a few words of data.

</details>

The cast are Kenney Mini Characters. Their faces are painted on. They cannot smile, frown, blink or move their mouths. Everything a viewer reads as emotion has to come from the body, the cut and the sound. The engine gives you five tools for that.

1. **Beats.** An actor plays one animation at a time from the 32 that every Kenney model ships with, such as `idle`, `walk`, `emote-no` (head shake), `emote-yes` (nod) or `attack-melee-right` (an arm swing that reads as a slap or a shove). A beat switches the animation at a time you name, and can change its speed.
2. **Marks.** `x` and `z` place the actor, `turn` faces them, `tilt` rolls them sideways and `pitch` leans them forward, as when the mother-in-law looms over the daughter-in-law.
3. **Stretch.** A small squash and stretch of the whole body. Driven fast while someone has a line, it reads as talking, which matters when there is no mouth.
4. **Bones.** A rotation added to one bone after the animation poses it, such as dipping the head while the mother-in-law plays the sweet ad host.
5. **Signals.** Named motions over time: a sine wave, a ramp, a tween from one value to another, a decay, or a damped ring like a slammed door still shaking. Any of the numbers above can be driven by a signal, and `during` limits a signal to stretches of the scene.

Here is how the sinetron episode makes two characters talk and the mother-in-law sway through the ad break:

```json src="https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/episodes/012-sinetron/episode.json#L157-L163"
"signals": {
  "talkM": { "sine": { "freq": 24, "gain": 0.014 }, "during": [[0, 2.1], [12.85, 14]] },
  "bobM": { "sine": { "freq": 7, "gain": 0.012 }, "during": [[4.85, 12.85]] },
  "swayM": { "sine": { "freq": 3.2, "gain": 0.035 }, "during": [[4.85, 14]] },
  "headM": { "base": 0.16, "during": [[4.85, 14]] },
  "wobbleM": { "sine": { "freq": 5, "gain": 0.015 }, "during": [[4.05, "end"]] },
  "talkN": { "sine": { "freq": 24, "gain": 0.014 }, "during": [[2.45, 4], [11.15, 12.7]] },
```

```json src="https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/episodes/012-sinetron/episode.json#L174-L180"
"who": "mertua",
"mark": {
  "x": -0.3, "z": 0.08, "turn": 1.15,
  "tilt": { "drive": { "swayM": 1 } },
  "stretch": { "drive": { "talkM": 1, "bobM": 1 } },
  "bones": { "head": { "z": { "drive": { "headM": 1 } } } }
},
```

`talkM` is a fast 24-per-second wobble that runs only while the mother-in-law has a line. The character's stretch adds it to a slower bob, the tilt follows the sway, and the head rests tipped by `headM` for the whole ad break. Read together, that is a mother-in-law switching from shouting to a sugary sales voice, with no face involved.

The camera does the rest. A scene uses either a dolly (one push from a start pose to an end pose) or a list of shots. A `face` shot aims at one actor's head from a distance and angle, and a `wide` shot sits at a fixed point. A `punch` kicks the field of view in at listed times for the sinetron snap-zoom. A `grade` switches looks, a `flash` pulses the screen white, and a `freeze` holds every animation still for the closing tableau.

## The rules the engine keeps for you

<details class="tldr">
<summary>TL;DR</summary>

The engine handles the traps that used to cost hours: missing textures, models at the wrong size, frames that change depending on render order, and mismatched three.js files. A bad episode file stops the build and lists every mistake with its exact place in the file.

</details>

The old playbook listed rules an agent had to remember for every page. Most of them now live in the engine, so they hold for every episode without anyone thinking about them.

- **Same size, feet on the floor.** Every model is scaled to a known height and grounded on load. The build rejects an actor height outside 0.9 to 1.2, because Kenney minis stand about 1.02 tall and anything far off breaks the diorama look.
- **One frame per time.** HyperFrames renders frames out of order across several workers. Every frame is computed from the video time alone, and animations are posed with `mixer.setTime`. Nothing carries over from the previous frame.
- **One copy of three.js.** Release r170 and its matching add-ons are vendored once in [engine/vendor/three](https://github.com/Mona-kecil/shorts/tree/4357115520fdb5844c19174450585d842f7a0ae3/engine/vendor/three).
- **Textures beside the models.** Kenney models load their colours from `Textures/colormap.png` next to the GLB file. Without it they render as plain white clay and no error appears. This is still on you when you copy assets into an episode, and it is the first row of the six-point check.

The build also checks the file before anything renders. An unknown field, a wrong type, a missing WAV or model, an animation the model does not have, a cast member nobody defined, a timing loop, two sounds overlapping on one track, or a packshot running past the end all stop the build. It lists every problem it found, each with its path in the file. Shape mistakes, such as an unknown field or a wrong type, are listed first, and the rest appear once those are fixed. [engine/tools/check-errors.mjs](https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/engine/tools/check-errors.mjs) breaks a copy of the sinetron episode one mistake at a time and confirms each error names the right place. Its 60 cases all pass, according to [notes/engine-v1-sinetron.md](https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/notes/engine-v1-sinetron.md).

Some rules belong to the channel, not to one episode. [engine/build/house-rules.mjs](https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/engine/build/house-rules.mjs) fixes the format at 1080 by 1920 and 30 fps, pins subtitles at 44 px between 1310 and 1335 px from the top, keeps captions between 290 and 310 px, and blocks medical claims in any episode that has a product:

```js src="https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/engine/build/house-rules.mjs#L10-L15"
// Cosmetic ads may only say what a cosmetic label may say (BPOM 3/2022): no treating, curing, regrowing or
// stopping hair loss. An episode is an ad when it has a packshot or a product card. Indonesian stems match inside
// any word, so affixed and slang forms count too (rontoknya, antirontok, numbuhin, ngobatin, sembuhin, penumbuh);
// English words match whole.
const CLAIM_STEMS = ["tumbuh", "numbuh", "rontok", "botak", "obat", "sembuh", "penyakit", "terapi", "klinis", "dokter", "medis"];
const CLAIM_WORDS = ["regrow", "regrows", "regrowth", "cure", "cures", "cured", "treat", "treats", "treatment", "baldness", "hair loss", "hair fall"];
```

A writer can still slip a claim into a joke. The build catches it before a viewer or a regulator does.

## Proving the engine did not break anything

<details class="tldr">
<summary>TL;DR</summary>

The two finished videos are the test. After any engine change, both are rebuilt and compared with their original renders, frame by frame and sample by sample. They match to the level of normal render noise, and the 3D positions match exactly.

</details>

A shared engine has one risk: a change made for the next episode quietly changes the last one. The channel answers that with two reference videos, the 221K transit episode and the sinetron ad, and one script, [engine/tools/prove.sh](https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/engine/tools/prove.sh).

The script builds an episode, renders it and compares the result with the original render in four ways:

- **Pixels.** `hyperframes diff` measures how alike the two videos look (SSIM, where 1.0 is identical) and checks that every cut lands on the same frame.
- **Sound.** Both audio tracks are measured for loudness, and one is subtracted from the other. Silence means they match.
- **The 3D state.** A trace records every object's position, rotation, scale and visibility, every bone and the camera, for every frame, and compares the two. This check ignores video compression and GPU noise, so it is the strict one.
- **The noise floor.** A fresh render of the original page is compared with its own old render, which shows how much two renders of the same thing differ anyway.

For the transit episode, [notes/engine-v0.md](https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/notes/engine-v0.md) records an SSIM mean of 0.9976 against the original, 5 of 5 cuts matched, the audio difference at -91 dB, and zero differences in the 3D trace over 831 frames. The original page re-rendered against itself scored 0.9977, so the engine's render sits on the noise floor. The sinetron ad matched the same way: SSIM mean 0.9965, 12 of 12 cuts, and zero trace differences over 720 frames.

The repo's rulebook, [AGENTS.md](https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/AGENTS.md), makes this a gate. Any change under `engine/` must pass both proofs and the error cases. If a change is meant to alter a reference video, the agent shows before and after frames and waits for the owner's approval.

## What the engine cannot do yet

<details class="tldr">
<summary>TL;DR</summary>

Each character can hold only one object, and once it appears it stays. Head decorations are spheres only. There are no faces to act with and no mouth sync. When a script needs one of these, the engine grows a general feature, never a one-off hack.

</details>

These limits came up while building ad prototypes on 9 and 10 December 2026:

- **One object per character, and it never goes away.** A character can carry one flat image on a bone, such as a product photo in the hand. A scene shows it from a given moment, and nothing hides it again. A hand-over from one character to another, or a character holding first one thing and then another, has no direct support.
- **Spheres only.** Shapes fixed to a bone come in one kind, a sphere. The mother-in-law's hair bun is a sphere. A hijab or a hat built from spheres reads poorly.
- **No faces.** There is nothing to animate on a Kenney face, and no lip sync.
- **Two kinds of set.** A room or a train cabin. A new kind of place is new engine code.
- **No glance without turning the whole body.** There is no head-only turn toward a person or the camera, so a whisper or a look means rotating the body or hand-tuning a bone.
- **Snap-zooms only on face shots.** A fixed wide shot, such as a webcam view, has to fake the zoom by driving the field of view with a signal.
- **Actors cannot leave.** `appears` hides an actor until a moment, but nothing hides one again. A builder moved an unwanted actor far off-set as a workaround.
- **No kneeling.** `crouch` is a squat, the closest thing to falling to your knees.
- **No sitting down or standing up.** The `sit` animation is a pose on the floor, and there is no clip for the move between sitting and standing, so those moments are cuts or quick slides.

The rule for growing past a limit is in the rulebook. A missing feature becomes a general, data-driven engine feature with a validation rule and an error case, and it must pass the proof gate. An agent never writes a special branch for one episode, because that is how the old pages turned fragile.

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Change one line's timing in the sinetron ad and watch the subtitle and the actor move with it, then break the file on purpose and read the error.

</details>

1. In `~/github/shorts`, make a branch and open `episodes/012-sinetron/episode.json`. Change the `at` of cue `s1` from `2.45` to `2.8`, then run `node engine/build/build.mjs episodes/012-sinetron`. Open the episode in the studio (`studio 012`) and confirm the subtitle starts later.
2. Rename the mother-in-law's `"clip": "idle"` beat to `"clip": "idel"` and build again. The build should stop and name the exact path of that beat. Undo the change.
3. Run `node engine/tools/check-errors.mjs` and read a few of the 60 cases to see which mistakes the engine already catches for you.
