---
summary: The studio is a local browser tool where the director nudges timing, sets volumes and places the camera on the real video clock, then saves the episode file and renders, without asking an agent.
---

Most notes a director gives on a rough cut are about three things: when something happens, how loud it is, and where the camera stands. Before the studio, each of those notes went through a chat with an agent, a code edit and a new render. The studio lets you make those changes yourself while you watch. This chapter covers what it is for, how to open it, what it changes and what it leaves alone, and the traps found while using it.

## Three knobs a director actually turns

<details class="tldr">
<summary>TL;DR</summary>

Real feedback on early videos was "too fast", "camera too close" and "is it the music?". Those are timing, camera and volume. The studio gives you those three controls and nothing else, so you fix them in seconds instead of in a chat.

</details>

While building the early horror and chase experiments, the notes sent to agents were things like "the spider chases too fast", "the camera is a bit too close", "let the character run for a while" and "is it the music?". Each note turned into a round trip: explain it in words, wait for an agent to edit code, wait for a render, watch, and try again. Each round trip could also break something else.

Those notes map to three controls:

- **Timing.** When a line, a subtitle, a sound, an animation switch or a camera cut starts, and how long a scene lasts.
- **Volume.** How loud each sound effect and each character's voice is.
- **Camera.** Where the camera stands and what it looks at, for each shot.

The studio gives you exactly those. It does not try to be a full video editor or a 3D modelling tool. Writing new scenes, adding characters and changing dialogue stay in the episode file, written with an agent. The studio is for the last mile, where taste matters more than code.

## Opening it

<details class="tldr">
<summary>TL;DR</summary>

Type `studio` in a terminal for the list of episodes, or `studio 012` to jump straight to one. It opens in your browser and only you can reach it.

</details>

The studio lives in its own repo, `hells-kitchen`. Its [README](https://github.com/Mona-kecil/hells-kitchen/blob/50e9a2cd49a33c4757f47ac0ffcb3063b2750dfd/README.md) installs one command:

```sh
studio                  # the episode list, in your browser
studio 012              # one episode; a prefix that matches one episode is enough
studio 012-sinetron
```

The command finds the shorts repo, starts a small server on your own machine at port 4477, and opens the browser. The server only listens to your own computer, so nobody else on the network can reach it. Running `studio` again while it is already open just opens the right page instead of starting a second copy. An unclear name, such as `studio 0` when two episodes start with 0, prints the choices.

The first page lists every episode in `shorts/episodes/`. The episode name in the header is a picker, so you can switch videos without going back. Unsaved edits on one episode are still there when you switch away and come back.

## What you see and what you can change

<details class="tldr">
<summary>TL;DR</summary>

The left side plays the real video and a timeline under it. The right side lists the current scene's timings with small nudge buttons, a slider for each sound, and the camera controls. Every change rebuilds the video in a second or two so you see it right away.

</details>

The left side is the video itself, built by the same engine that renders the final MP4, and played on the same clock. Under it, the timeline shows each scene as a band and every timed event as a tick. Space plays and pauses, the arrow keys step one frame, and clicking a row in the panel jumps to its moment.

The right side follows the scene under the playhead:

- **Timing rows.** Each row shows the time the way the file writes it, such as `after s1a ends + 0.092`, and the moment it lands on the video clock. Four buttons nudge it by one frame or by a hundredth of a second either way. A row that other times hang on shows "moves N more", so you know that nudging it drags the rest along.
- **Volume sliders.** One per sound effect, per scene voice and per line. A slider that inherits its value shows where from.
- **Camera.** Turn on Free camera and fly the view: drag to orbit, shift-drag to pan, the wheel to move closer, a lens slider for the field of view. Then press Camera here to write that framing into the shot under the playhead. A dolly scene has two buttons, one for the start pose and one for the end pose, plus buttons to jump to each end and look at it.

The nudge sizes are fixed in [src/web/timing.mjs](https://github.com/Mona-kecil/hells-kitchen/blob/50e9a2cd49a33c4757f47ac0ffcb3063b2750dfd/src/web/timing.mjs#L35-L38):

```js src="https://github.com/Mona-kecil/hells-kitchen/blob/50e9a2cd49a33c4757f47ac0ffcb3063b2750dfd/src/web/timing.mjs#L35-L38"
export const NUDGES = [
  { label: "−1f", by: (fps) => -1 / fps }, { label: "−0.01", by: () => -0.01 },
  { label: "+0.01", by: () => 0.01 }, { label: "+1f", by: (fps) => 1 / fps },
];
```

Every change rebuilds a draft copy of the episode with the shorts build and reloads the view at the same moment. If a nudge breaks the file, for example by pushing a line past the end of its scene, the panel lists the problems at the top, marks the rows they belong to in red, names your last edit as the likely cause, and offers an Undo button.

A camera field written as a motion, such as a distance that slowly pushes in, is shown but never overwritten. The controls that would change it are locked for that shot. The studio only changes plain numbers, so it never flattens an agent's careful camera move into a still one.

## Saving and rendering

<details class="tldr">
<summary>TL;DR</summary>

Save writes only the numbers you changed back into the episode file and keeps its layout. It refuses while the video has problems. Save never commits to git. Render makes an MP4 of the saved file and plays it in place.

</details>

Nothing touches the real episode file until you press Save. Until then your edits live in a scratch copy under `~/.cache/studio/`.

Save follows four rules:

- **Only what you changed.** It edits the exact values you nudged and leaves formatting, key order and one-line objects as they were, so the git diff shows your change and nothing else.
- **Relative times stay relative.** A time written as "after line s1a ends, plus 0.092" keeps that shape. A nudge changes only the "plus" part.
- **Blocked while broken.** Save is refused while the build reports problems.
- **Never commits.** Saving writes the file. Committing it is a separate, deliberate step.

If an agent or another editor changes the same episode file while the studio is open, the studio replays your edits on top of the new version. An edit that no longer fits becomes a conflict that you settle by keeping yours or taking theirs. Save waits until every conflict is settled.

Render builds the saved file, renders a full MP4 to `episodes/<id>/output/<id>-studio.mp4`, streams the render's progress into the panel, and plays the result in place of the editor. Render is off while there are unsaved edits, so the MP4 always matches the file on disk.

A second studio refuses to open an episode the first one has open. That stops two windows from overwriting each other's drafts.

## Traps found while using it

<details class="tldr">
<summary>TL;DR</summary>

The first load needs the internet. If the video plays but makes no sound, the problem is usually Chrome, not the studio: fully quit Chrome and reopen it.

</details>

- **The first load needs the network.** The view loads the HyperFrames player from a public CDN. Offline, the page says the player did not load.
- **Silent playback after an audio restart.** On 10 December 2026 the studio played episode 003 with no sound at all, while the tab showed the speaker icon. The cause was outside the studio. The laptop's sound server, PipeWire, had restarted about twelve minutes after Chrome opened, and Chrome kept sending audio into a connection that no longer led anywhere. A fresh Chrome played the same page with sound. If you see the speaker icon but hear nothing, fully quit Chrome and reopen it.
- **The view is a build, not a render.** It runs the same engine as the final MP4, but in your browser with your GPU. For the final check before posting, press Render and watch the MP4 itself.

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Open the sinetron ad, nudge the first reply by two frames, move the camera on one shot, and save. Then read the git diff to see that only those numbers changed.

</details>

1. Run `studio 012`. Find the row for the daughter-in-law's first line, "Ma, dengerin aku dulu.", and press +1f twice. Play the scene and confirm the subtitle lands later.
2. Move the playhead into a face shot, turn on Free camera, orbit a little to one side, and press Camera here. Play the shot to check the new framing, then press Undo if you prefer the old one.
3. Press Save, then run `git -C ~/github/shorts diff`. The diff should show only the values you changed. Discard it with `git -C ~/github/shorts checkout -- episodes/012-sinetron/episode.json` if this was practice.
