---
summary: The exact seven-step zero-waste build loop and six-point visual verification gate an AI coding agent follows to ship a finished 3D short video in roughly 15 minutes.
---

This chapter is the executable runbook for an AI coding agent working on `~/github/shorts`. When the owner drops a Threads screenshot, a rough story idea, or a product listing, follow these seven steps in order so you never waste TTS credits on unapproved drafts or ship visual defects.

## The seven-step zero-waste build loop

<details class="tldr">
<summary>TL;DR</summary>

Lock the text script and scene settings first, capture a free 5-second 3D snapshot contact sheet before calling TTS, audition and generate Fish Audio (or Gemini TTS) voices once on the locked lines, listen to every WAV, sync the deterministic Three.js timeline to exact durations, render the MP4, and watch every second before shipping.

</details>

Do not install heavy multi-stage director skills, and never burn TTS API calls before the text script and 3D setup are aligned.

1. **Lock the text script and scene settings first (2 minutes, Rp0).** Strip real usernames or handles. Propose the scene order, dialogue, and visual gags in plain text (under 55 spoken words for single-room drama, or tight punchy turns for multi-scene POV comparisons). Zero narrator lines, zero emotion banners, zero black intro screen. Wait for the owner's quick green light before calling TTS.
2. **Stage the 3D scene and run a free [snapshot preview](../glossary/#snapshot-preview) (3 minutes, Rp0).** Clone `build/lib/`, `package.json`, and `hyperframes.json` from an existing working episode (`002-drama-bos-karyawan` or `003-nyenggol-transport`). Copy only the needed `.glb` files plus `Textures/colormap.png` into `build/assets/glb/`. Build the 3D stage with draft subtitle timing and run `npx --yes hyperframes@0.9.30 snapshot --at ... --no-end -o ../output/preview`. Inspect the contact sheet to verify camera distance, crowd density, and clean centered typography (`top: 290px` to `310px`) before touching TTS.
3. **Audition voices for $0 and generate locked TTS + SFX (2 minutes).** For explosive Indonesian comedy, download built-in Fish Audio catalog preview samples (`samples[0].audio`) for $0 if casting new voices, then generate all locked lines on `s3-pro-free` (Phase 1 prototyping) or `s3-pro` (Phase 2 commercial). Use Gemini 3.8 Flash / Flash-Lite TTS when you prefer single-call multi-speaker banter. Synthesize chimes, bumps, slams, and cut zips locally with `ffmpeg`, strip pauses longer than `0.20s`, normalize to `-14` [LUFS](../glossary/#lufs) at 48 kHz mono, and measure exact WAV durations with `ffprobe`.
4. **Listen to every WAV clip (1 minute).** Inspect every generated WAV file before editing final HTML timestamps. Catch breathy tag artifacts (like Fish Audio `[embarrassed]`/`[soft]` gasps), read-aloud brackets, or missed mid-sentence trims, and re-roll only the weak line immediately.
5. **Sync `build/index.html` to measured audio durations (4 minutes).** Wire every `<audio>` clip, SFX hit, subtitle pop, and deterministic `mixer.setTime(localT)` animation to the exact `ffprobe` timings. Add a 1.5-second [flash-forward hook](../glossary/#flash-forward-hook) at `0:00` for multi-scene POV videos so the loudest moment opens the video while preserving the full climax for the end.
6. **Render the full MP4 (1 minute).** Run `npx --yes hyperframes@0.9.30 render -o ../output/<slug>.mp4`.
7. **Watch the actual MP4 end-to-end (2 minutes).** Watch the rendered MP4 with a multimodal video reader and verify all six checks in the gate below before handing the file to the owner.

## The six-point visual verification gate

<details class="tldr">
<summary>TL;DR</summary>

Never hand off a render without watching the actual MP4. Check full-color textures, natural animations with zero T-poses, clean character framing, anti-slop centered typography clear of phone chrome, subtitles clear of faces, and comfortable ending pace.

</details>

Code compiling and `hyperframes render` exiting with status 0 proves nothing about how a video looks. Every defect we caught across real renders was invisible in logs and obvious within three seconds of watching the video.

| Check | Failure mode to catch | Standard fix |
|---|---|---|
| Textures loaded | Kenney models appear flat white clay | Copy `Textures/colormap.png` into `build/assets/glb/Textures/` |
| Poses and animations | Character stands in T-pose or freezes mid-air | Play built-in Kenney clips (`idle`, `walk`, `emote-no`, `emote-yes`, `attack-melee-right`) via `mixer.setTime()`; strip dots if posing static bones |
| Camera distance | Lens clips glasses, chops elbows, or hides the background crowd | Wide shot at `z = 4.45` to `4.95`; medium close-up at `z = 2.25` to `2.70`; tight reaction zoom at `z = 1.72` to `2.08` |
| Header design and safe zone | Header hides under phone top bar (`top: 120px`) or looks like AI-slop dark pill with glowing dot | Center clean two-line native typography at `top: 290px` to `310px` with zero dark pill or colored dot; drop redundant 3D signs behind rails |
| Subtitle clearance | Subtitles or chat banners cover eyes or wall posters | Keep compact cinema subtitles at `top: 1310px` to `1335px`, notification stacks at `top: 255px`, clear of faces |
| Hook and ending pace | Black intro card, slow quiet opening, or rushed punchline cutoff | Open live at `0:00` (use a 1.5s flash-forward hook on multi-scene POVs), hold silent endings 0.5s to 2.0s before fading to black |

Fix every failing item in a single combined edit and re-render (about 40 seconds) before presenting the final video.

## Copy-pasteable agent prompt template

<details class="tldr">
<summary>TL;DR</summary>

Hand any new agent session a concise brief pointing at this playbook, the story or product, the text-and-3D-first gate, and the existing episode folder to clone.

</details>

When starting a fresh session with a coding agent for a new episode, paste this short brief along with your Threads screenshot or product link:

```text
Build Episode <NNN> in ~/github/shorts/videos/<nnn-slug>/ following the Faceless Short-Form Playbook (https://reports.monosodiums.com/faceless-affiliate/).
- Story/topic: <paste screenshot or 3-sentence summary>
- Tone: punchy Jakarta Indonesian dialogue, show-don't-tell, 20 to 28 seconds, zero narrator, zero black screen at 0:00.
- Workflow gate: align the text script and show me a free `hyperframes snapshot` 3D preview FIRST before calling any TTS API.
- Stack: Fish Audio (`s3-pro-free` for Phase 1, `s3-pro` for Phase 2) or Gemini Flash TTS + Kenney Mini Characters in ~/github/shorts/assets/glb/kenney_mini/ + Three.js/HyperFrames cloned from videos/003-nyenggol-transport/build/.
- Typography: clean centered native POV title at top: 310px (no dark pills or colored dots), low subtitles at top: 1335px.
- Listen to every WAV and watch the rendered MP4 to pass the 6-point visual gate before showing me the result.
```

## When to build a real pipeline (and when not to)

<details class="tldr">
<summary>TL;DR</summary>

Do not write a generalized video compiler until you have shipped at least 5 to 10 videos and checked real TikTok retention numbers. Automate only the exact repetitive glue you copy-pasted three times.

</details>

Every coding agent is tempted to design a YAML scene schema, a multi-agent critic framework, or a custom CLI generator before Episode 3 exists. Resist that trap.

1. **Episodes 1 through 5:** Copy-paste `videos/002-drama-bos-karyawan/build/`, swap dialogue, audio, characters, and props, and post daily.
2. **After Episode 5:** Review your actual TikTok 3-second hook rate, average watch time, and comments. Note which two or three mechanical steps stayed identical on every single episode (almost certainly Gemini TTS generation + `ffmpeg` silence tightening, `wrapNormalized`, and the subtitle CSS shell).
3. **Episodes 6 onward:** Extract only those proven identical helpers into a small shared `~/github/shorts/lib/` script. Follow one hard rule: every tooling change ships alongside a posted video.

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Run the full six-step build loop on a brand-new Threads story from start to finished MP4 and time how many minutes it takes.

</details>

1. Pick one new funny or relatable Threads post and pass it to your coding agent using the copy-pasteable prompt template above.
2. Time each phase (text + 3D snapshot preview, voice generation + listening, timeline sync, render + watching, final fix) in `~/github/shorts/videos/<nnn-slug>/notes.txt`.
3. Verify the finished MP4 passes all six checks in the visual gate and upload it natively to TikTok, Reels, and YouTube Shorts within the same hour.
