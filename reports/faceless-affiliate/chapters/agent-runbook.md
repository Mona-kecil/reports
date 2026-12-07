---
summary: The exact six-step build loop and five-point visual verification gate an AI coding agent follows to ship a finished 3D short video in roughly 15 minutes.
---

This chapter is the executable runbook for an AI coding agent working on `~/github/shorts`. When the owner drops a Threads screenshot, a rough story idea, or a product listing, follow these six steps in order without adding extra planning stages or waiting on unnecessary approvals.

## The six-step episode build loop

<details class="tldr">
<summary>TL;DR</summary>

Write a four-beat subtle script, generate and listen to real Gemini Flash TTS audio first, copy premade Kenney and Quaternius GLBs into the episode folder, wire the deterministic Three.js scene to exact audio durations, render the MP4, and watch every second before shipping.

</details>

Do not install heavy multi-stage director skills or spend turns creating separate brief documents, style galleries, and static storyboards. Execute the whole loop directly.

1. **Draft the subtle four-beat dialogue (2 minutes).** Strip any real usernames or handles. Write a 2 to 4 second scene setup (so the conflict has a clear trigger), the emotional spark, the counterpunch, and a silent visual punchline. Keep total spoken words under 55 words so final runtime lands between 18 and 26 seconds. Zero narrator lines, zero emotion banners, zero preachy ending.
2. **Generate real voice audio first (2 minutes).** Call `gemini-3.8-flash-tts` with `[bracketed]` acting tags (`Puck` for young male, `Kore` for female). Space calls by 15 to 20 seconds to avoid free-tier HTTP 429 bursts, or use a single multi-speaker call. Inspect `mimeType` (`audio/wav` vs raw `L16` PCM), strip internal pauses longer than 0.22 seconds with `ffmpeg`, normalize to `-14` [LUFS](../glossary/#lufs) at 48 kHz mono, and measure exact WAV durations with `ffprobe`. For pure factual explainers, `edge-tts` (`id-ID-ArdiNeural` or `id-ID-GadisNeural`) is an acceptable fallback if you fix English ingredient names phonetically.
3. **Listen to every WAV clip (1 minute).** Actually inspect every generated WAV file before writing HTML. Confirm no bracketed instruction was read aloud, no Indonesian slang was spelled out letter by letter, and the pacing feels brisk and natural. Fix and re-generate any weak line immediately.
4. **Copy premade CC0 assets (1 minute).** Copy `build/lib/`, `package.json`, and `hyperframes.json` from an existing working episode (`~/github/shorts/videos/002-drama-bos-karyawan/build/`). Copy only the 2 to 4 needed `.glb` files from `~/github/shorts/assets/glb/kenney_mini/Models/GLB format/` and `~/github/shorts/assets/glb/` into `build/assets/glb/`. Always copy `Textures/colormap.png` alongside Kenney `.glb` files.
5. **Write `build/index.html` locked to measured audio timestamps (5 minutes).** Use `wrapNormalized(obj, targetH)` for every model and deterministic `mixer.setTime(localT)` inside `renderAt(t)`. Keep camera cuts lively (new angle or reaction cut every 2 to 5 seconds), plant at least one background prop that pays off the joke visually, place small cinema subtitles in the lower-mid [safe zone](../glossary/#safe-zone) (`top: 1310px`), and hold any ending visual punchline for at least 2.0 full seconds after the final chime.
6. **Render and watch the actual MP4 (3 minutes).** Run `npx --yes hyperframes@0.9.30 render -o ../output/<slug>.mp4`. Immediately watch the rendered MP4 end-to-end with a multimodal video reader and check all five items in the gate below before handing the file to the owner.

## The five-point visual verification gate

<details class="tldr">
<summary>TL;DR</summary>

Never hand off a render without watching the actual MP4. Check full-color textures, natural animations with zero T-poses, clean character framing, subtitles clear of faces and wall notes, and comfortable reading pace at the end.

</details>

Code compiling and `hyperframes render` exiting with status 0 proves nothing about how a video looks. Every defect we caught across real renders was invisible in logs and obvious within three seconds of watching the video.

| Check | Failure mode to catch | Standard fix |
|---|---|---|
| Textures loaded | Kenney models appear flat white clay | Copy `Textures/colormap.png` into `build/assets/glb/Textures/` |
| Poses and animations | Character stands in T-pose or freezes mid-air | Play built-in Kenney clips (`idle`, `walk`, `emote-no`, `emote-yes`, `interact-right`) via `mixer.setTime()`; if posing a static rig, strip dots from bone names |
| Camera distance | Lens clips inside glasses or chops elbows off 9:16 edges | Wide two-shot at `z = 4.45` to `4.95`; medium close-up at `z = 2.25` to `2.70`; reaction zoom at `z = 1.72` to `2.08` |
| Text clearance | Subtitles or chat banners cover eyes or wall posters | Keep subtitles at `top: 1310px`, notification stacks at `top: 255px`, and wall posters framed cleanly below the notifications |
| Ending pace | Final visual punchline cuts to black before a viewer can read it | Space chimes by 0.85 to 0.90 seconds and hold 2.0 seconds after the last notification before fading to black |

Fix every failing item in a single combined edit and re-render (about 35 seconds) before presenting the final video.

## Copy-pasteable agent prompt template

<details class="tldr">
<summary>TL;DR</summary>

Hand any new agent session a four-line brief pointing at this playbook, the story or product, the desired cast vibe, and the existing episode folder to clone.

</details>

When starting a fresh session with a coding agent for a new episode, paste this short brief along with your Threads screenshot or product link:

```text
Build Episode <NNN> in ~/github/shorts/videos/<nnn-slug>/ following the Faceless Short-Form Playbook (https://reports.monosodiums.com/faceless-affiliate/).
- Story/topic: <paste screenshot or 3-sentence summary>
- Tone: subtle Jakarta Indonesian dialogue, show-don't-tell, 20 to 26 seconds, zero narrator, zero preachy ending.
- Stack: Gemini 3.8 Flash TTS ([bracketed] acting tags) + Kenney Mini Characters in ~/github/shorts/assets/glb/kenney_mini/ + Three.js/HyperFrames cloned from videos/002-drama-bos-karyawan/build/.
- Listen to every WAV and watch the rendered MP4 to pass the 5-point visual gate before showing me the result.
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
2. Time each phase (script, TTS + listening, Three.js assembly, render + watching, final fix) in `~/github/shorts/videos/<nnn-slug>/notes.txt`.
3. Verify the finished MP4 passes all five checks in the visual gate and upload it natively to TikTok, Reels, and YouTube Shorts within the same hour.
