---
summary: Always generate real Indonesian voice acting before animating a single frame, using Gemini 3.8 Flash TTS bracketed stage directions at Rp0 and ffmpeg silence tightening.
---

Audio sets the pacing, camera cuts, and comedic timing of every short video. Building visuals first against a slow placeholder voice wastes hours because every animation cue breaks the moment real speech replaces it. This chapter documents the exact zero-cost voice workflow that produces natural Jakarta Indonesian [prosody](../glossary/#prosody) and clean sound effects.

## Rule one: lock the real audio first

<details class="tldr">
<summary>TL;DR</summary>

Generate and listen to the final voice clips before writing any camera or subtitle timing. Measure exact WAV durations with ffprobe and build the entire scene timeline directly from those numbers.

</details>

Never use `espeak-ng` or dummy durations to rough out a video. When you build around robotic speech, beats stretch to 7 seconds each and the final video feels sluggish. Generate the real voice tracks first, trim silence, listen to every clip to verify pronunciation and acting, and measure exact durations in seconds with `ffprobe`. Only then write the HTML timeline and Three.js cut points.

Keep all voice files inside `videos/<slug>/build/assets/voice/` as 48 kHz mono WAV files normalized to `-14` [LUFS](../glossary/#lufs). Matching sample rate and loudness prevents audio drift and quiet dialogue when HyperFrames assembles the MP4.

## Expressive acting with Gemini 3.8 Flash TTS

<details class="tldr">
<summary>TL;DR</summary>

Use Gemini 3.8 Flash TTS on the free Google AI Studio tier for all comedy and drama skits. Put acting directions inside square brackets, check the returned audio MIME type before decoding, and respect the burst rate limit.

</details>

Standard neural TTS reads every sentence like a news anchor. Comedy and workplace drama require sighs, sarcastic stress, and icy pauses. Google AI Studio's free tier gives access to `gemini-3.8-flash-tts`, which acts out natural Jakarta Indonesian at Rp0 when prompted properly.

Four field-tested rules prevent wasted API calls and broken audio files.

1. **Put acting directions inside `[square brackets]` only.** Do not pass `systemInstruction` to `gemini-3.8-flash-tts`, because the endpoint rejects it with HTTP 400. Do not write plain-text prefixes such as `"Say sarcastically:"` outside brackets, because the model reads the prefix aloud into the audio file. Inside brackets, stage directions such as `[sigh]`, `[sarcastic, annoyed, defensive]`, `[casual, brisk, upbeat Jakarta Indonesian]`, and `[icy calm, deadpan, firm]` control delivery without being spoken.
2. **Pick distinct prebuilt voices per speaker.** Pairing `Puck` (expressive young male) with `Kore` (calm, sharp female) separates two speakers instantly, even when viewers glance away from the screen.
3. **Inspect `inlineData.mimeType` before running `ffmpeg`.** Older Gemini TTS previews returned raw 24 kHz `audio/L16` PCM, whereas `gemini-3.8-flash-tts` can return a complete `audio/wav` container. Forcing `-f s16le -ar 24000` on a native WAV container stretches playback to half speed and ruins the voice. Branch on `mimeType` so `ffmpeg` reads native WAV headers automatically when `"wav"` is present.
4. **Avoid 429 burst limits on the free tier.** Sending three back-to-back requests in ten seconds can trigger HTTP 429. Wait 15 to 20 seconds between single-speaker calls, or combine a full dialogue into one multi-speaker request when your script does not need separate silence gaps between lines.

Never paste your Google AI Studio API key into plain chat or commit it to git. Pass it through your environment or a private secret file read at runtime.

```bash
# Inspect returned mimeType, decode cleanly, tighten long pauses, and normalize to -14 LUFS
ffmpeg -y -i raw.wav \
  -af "silenceremove=start_periods=1:start_silence=0.02:start_threshold=-42dB:stop_periods=-1:stop_duration=0.22:stop_threshold=-42dB,areverse,silenceremove=start_periods=1:start_silence=0.02:start_threshold=-42dB,areverse,atempo=1.10,loudnorm=I=-14:TP=-1.5:LRA=8" \
  -ar 48000 -ac 1 out.wav
```

Always listen to every generated WAV file before moving to the 3D step. Listening catches read-aloud instructions, clipped endings, and awkward pauses in ten seconds.

## Tightening pacing and adding clean chimes

<details class="tldr">
<summary>TL;DR</summary>

Acting models often leave slow theatrical pauses that hurt TikTok retention. Strip gaps longer than 0.22 seconds with ffmpeg, nudge speed to 1.08x to 1.20x, and synthesize clean notification chimes locally.

</details>

Even great voice acting can feel too slow on a 9:16 mobile feed. In our office drama test, the boss's raw clapback ran 19.1 seconds because of theatrical breaths between clauses. Running `silenceremove` with `stop_duration=0.18` plus `atempo=1.20` tightened it to 12.1 seconds while keeping every sigh and deadpan beat intact.

For visual punchlines like incoming chat spam, you do not need to hunt stock audio sites. Synthesize a soft two-tone notification chime directly with `ffmpeg`.

```bash
# Soft two-tone chat notification chime (0.34s, 48 kHz mono WAV)
ffmpeg -y \
  -f lavfi -i "sine=frequency=1175:duration=0.12" \
  -f lavfi -i "sine=frequency=1568:duration=0.22" \
  -filter_complex "[0:a]afade=t=in:d=0.01,afade=t=out:st=0.05:d=0.07,volume=0.22[a];[1:a]afade=t=in:d=0.01,afade=t=out:st=0.06:d=0.16,volume=0.22[b];[a][b]concat=n=2:v=0:a=1[out]" \
  -map "[out]" -ar 48000 -ac 1 ding.wav
```

Leave background music out of the rendered MP4 if you plan to pick a low-volume trending sound inside TikTok at upload (around 10% volume under the voice). Keeping the master file clean lets you reuse the same MP4 across Reels and Shorts without music copyright flags.

## Fast fallback: scriptable edge-tts for explainers

<details class="tldr">
<summary>TL;DR</summary>

When you make a fast informational product explainer that needs no acting, use edge-tts with Microsoft's Indonesian neural voices. Fix English chemical names phonetically in the TTS text while keeping proper spelling in subtitles.

</details>

For straightforward factual explainers (such as Phase 2 product mechanism clips), `edge-tts` runs with zero API key and zero rate limits through `uvx`.

```bash
uvx edge-tts \
  --voice id-ID-ArdiNeural \
  --rate=+15% \
  --text "Barber Daily pakai pirokton olamin, buat ngerem pertumbuhan jamur itu." \
  --write-media b3.mp3
```

Two Indonesian voices work reliably: `id-ID-ArdiNeural` (male) and `id-ID-GadisNeural` (female). Watch for two pronunciation traps when using Indonesian `edge-tts`:

- **Chemical and English ingredient names.** `edge-tts` reads `"niacinamide"` literally as `"nia-chi-na-mi-de"` and `"piroctone olamine"` letter by letter. Spell them phonetically in the TTS input (`"niasinamid"`, `"pirokton olamin"`) while keeping the real spelling in your on-screen subtitles.
- **Short Jakarta slang words.** `id-ID-ArdiNeural` occasionally spells `"mah"` as letters (`"M-A-H"`). Replace it with `"sih"` or `"banget"` in `edge-tts`, or use `gemini-3.8-flash-tts`, which pronounces casual Jakarta slang naturally.

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Generate one two-line test dialogue with Gemini Flash TTS, tighten its silences with ffmpeg, and listen to verify that no bracketed instructions were spoken aloud.

</details>

1. Put your two dialogue lines with `[bracketed]` acting tags into a small Python test script under `~/github/shorts/videos/<slug>/` that reads your Google AI Studio API key from a local secret file or environment variable.
2. Run the generator and post-process each WAV through the `ffmpeg` `silenceremove` + `loudnorm` command above, then measure exact durations with `ffprobe`.
3. Listen to every WAV file from start to finish. Confirm the acting matches the scene, no English direction was read aloud, and the total spoken runtime sits under 20 seconds.
