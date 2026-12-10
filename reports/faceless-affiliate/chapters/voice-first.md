---
summary: Judge every joke with subtitles and sound effects first, spend on voices only after the rough cut is approved, then generate Indonesian voice acting with Fish Audio or Gemini and let the episode follow the measured WAVs.
---

Audio sets the pacing, camera cuts, and comedic timing of every short video. Two timing mistakes waste time or budget: animating a full final cut around robotic `espeak-ng` placeholders breaks every timestamp later, while calling paid or quota-limited TTS before the script is settled burns credits on throwaway drafts. This chapter covers the order that avoids both, the subtitles-only rough cut, and the voice workflow using Fish Audio (`s3-pro-free` / `s3-pro`), Gemini 3.8 Flash TTS, `edge-tts`, and `ffmpeg`.

## Rule zero: subtitles first, voices last

<details class="tldr">
<summary>TL;DR</summary>

Build every idea first as a rough cut with subtitles and sound effects only. It costs nothing and is enough to tell whether a joke works. Generate voices once, after the director approves, and let the episode follow the real voice lengths.

</details>

Never fire TTS API calls speculatively while the script or scene order is still changing. Follow this order:

1. **Lock the text script (Rp0).** Agree on every line, comedic beat, and scene order in plain text.
2. **Build a subtitles-only rough cut (Rp0).** Write each line as a cue, a subtitle with a start and a length but no audio, and add sound effects. Check the framing with a [snapshot preview](../glossary/#snapshot-preview), then render. The soap-opera hair-tonic ad was judged the funniest of three tests in exactly this form, with no voice at all.
3. **Generate real voices once, after approval.** Audition free catalog samples first if casting new voices, generate every approved line, listen to every WAV, and strip excess silence.
4. **Let the episode follow the WAVs.** Swap each cue for a line that points at its WAV. The build measures each file, and times written relative to a line, such as "0.092 seconds after line s1a ends", move with it. Never time a final MP4 against `espeak-ng` or guessed durations.

Keep voice files in the episode's `assets/audio/` folder as 48 kHz mono WAV files normalized to `-14` [LUFS](../glossary/#lufs). Matching sample rate and loudness prevents audio drift and quiet dialogue when HyperFrames assembles the MP4.

TTS spending needs the owner's approval in this channel. The shorts rulebook says it directly: with no approval or no key, ship subtitles and sound effects only, or use keyless `edge-tts` as a stand-in and say that it is one.

## Primary engine: Fish Audio (`s3-pro-free` and `s3-pro`)

<details class="tldr">
<summary>TL;DR</summary>

Fish Audio's `s3-pro-free` delivers explosive Indonesian shouting, authentic Jakarta community voices, and free built-in voice sample previews at $0 during Phase 1 prototyping. Switch one header to `s3-pro` (~Rp85 per 20-second video) when you enter Phase 2 commercial monetization.

</details>

For high-energy Indonesian comedy (road rage, chaotic KRL arguments, tired *bapak-bapak* snapbacks, soft SCBD whispers), Fish Audio's community Indonesian voice catalog outperforms generic neural TTS by miles.

- **Audition voices for $0 before generating.** Query `GET https://api.fish.audio/model?language=id&sort_by=task_count` (or fetch `GET https://api.fish.audio/model/<voice_id>`). Every model includes pre-recorded `samples[0].audio` preview URLs that you can download and play locally at zero cost.
- **Proven Jakarta commuter cast from the Indonesian catalog.** Skip meme/politician voices unless intentionally doing parody, and cast natural conversational profiles such as `Pria Jakarta Santai`, `Putra`, `simanjuntak v2` (explosive high-energy shouting), `Bambang` (middle-aged *bapak-bapak*), `gachee` (soft Jaksel woman), `Nora` (calm young man), `Gadis Ceria`, and `Wanita Indonesia` (friendly Bekasi/Jabodetabek tone).
- **Use inline square-bracket emotion tags carefully.** Pass tags like `[angry]`, `[shouting]`, `[calm]`, and `[friendly]` directly inside the `text` field. Always listen to every clip afterward: tags like `[embarrassed]` or `[soft]` can introduce breathy gasps or ASMR sighs on certain female models. Re-roll any breathy line with `[friendly]` or `[calm]`.
- **Know the `s3-pro-free` versus `s3-pro` terms.** The `model: s3-pro-free` header runs full S3 Pro quality at $0 (no low-latency mode, fair-use rate limits, intended for prototyping and personal use, which fits Phase 1 growth from 0 to 600 followers). The day you unlock affiliate sales in Phase 2, switch the single header to `model: s3-pro` for full commercial rights at `$15` per 1M UTF-8 bytes (about 350 bytes ≈ `$0.0053`, or **roughly Rp85 per 20-second video**).

```bash
# Fish Audio REST call (swap header s3-pro-free -> s3-pro for commercial Phase 2)
curl https://api.fish.audio/v1/tts \
  -H "Authorization: Bearer $(cat /path/to/fish-key)" \
  -H "Content-Type: application/json" \
  -H "model: s3-pro-free" \
  -d '{
    "text": "[shouting] Woy! Gila lu ya?! Nyenggol-nyenggol!",
    "reference_id": "035f1218cdd44cf2a6bf2f646e813e8d",
    "format": "wav"
  }' \
  --output raw.wav
```

## Alternative engine: Gemini 3.8 Flash and Flash-Lite TTS

<details class="tldr">
<summary>TL;DR</summary>

Use Gemini 3.8 Flash or Flash-Lite TTS when you want native multi-speaker back-and-forth banter in a single request. Put acting directions inside square brackets, pass speechMetadata.speaker on multi-speaker parts, inspect mimeType, and watch out for billed project prepayment balances.

</details>

Gemini TTS shines on tight two-person office drama where natural turn-taking and dry deadpan sighs matter most (`gemini-3.8-flash-tts` costs `$9` per 1M output audio tokens ≈ Rp100 per 25-second video; `gemini-3.8-flash-lite-tts` costs `$6` per 1M ≈ Rp65 per video, or free tier on an unbilled Google AI Studio project).

Five field-tested rules prevent wasted API calls and broken audio files.

1. **Put acting directions inside `[square brackets]` only.** Do not pass `systemInstruction` to `gemini-3.8-flash-tts`, because the endpoint rejects it with HTTP 400. Do not write plain-text prefixes such as `"Say sarcastically:"` outside brackets, because the model reads the prefix aloud into the audio file.
2. **Use `speechMetadata.speaker` for multi-speaker calls.** On `gemini-3.8-flash-tts` and `gemini-3.8-flash-lite-tts`, multi-speaker requests require separate parts in `contents[0].parts`, each with `{"text": "...", "speechMetadata": {"speaker": "A"}}` matching `multiSpeakerVoiceConfig` (for example `Puck` paired with `Kore`).
3. **Inspect `inlineData.mimeType` before running `ffmpeg`.** Older Gemini TTS previews returned raw 24 kHz `audio/L16` PCM, whereas `gemini-3.8-*` returns a complete `audio/wav` container. Forcing `-f s16le -ar 24000` on a native WAV stretches playback to half speed. Branch on `"wav" in mimeType`.
4. **Watch billing status and 429 burst limits.** Sending rapid back-to-back calls on free tier triggers HTTP 429 (space calls or fall back to `gemini-3.8-flash-lite-tts`). If a billed Google AI Studio project hits `$0.00` prepayment balance, every Gemini TTS model returns `HTTP 402` until topped up or switched to an unbilled free-tier project key.
5. **Never print or commit API keys.** Store Fish Audio and Google AI Studio keys in local secret files or environment variables read only at runtime.

```bash
# Tighten long pauses, normalize to -14 LUFS, and standardize to 48 kHz mono WAV
ffmpeg -y -i raw.wav \
  -af "silenceremove=start_periods=1:start_silence=0.02:start_threshold=-42dB:stop_periods=-1:stop_duration=0.20:stop_threshold=-40dB,loudnorm=I=-14:TP=-1.5:LRA=11" \
  -ar 48000 -ac 1 -c:a pcm_s16le out.wav
```

Always listen to every generated WAV file before moving to the render step. Listening catches breathy gasps, read-aloud instructions, and missed mid-sentence cutoffs in ten seconds.

## Tightening pacing and synthesizing clean SFX

<details class="tldr">
<summary>TL;DR</summary>

Strip dead pauses longer than 0.20 seconds with ffmpeg, trim mid-sentence interruptions precisely with `-t`, and synthesize chimes, bumps, slams, and zip transitions locally at Rp0.

</details>

Even great voice acting can feel too slow on a 9:16 mobile feed. In our office drama test, the boss's raw clapback ran 19.1 seconds until `silenceremove` plus `atempo=1.20` tightened it to 12.1 seconds. In our Jakarta transit skit, trimming the final polite LRT line cleanly to `1.82s` (`ffmpeg -t 1.82`) cut the speaker off mid-sentence right on *"beneran aku..."* straight into the KRL brake slam.

For chimes, shoulder bumps, train slams, and flash-forward cut zips, synthesize clean SFX directly with `ffmpeg` instead of hunting stock libraries:

```bash
# Soft two-tone chat notification chime (0.34s)
ffmpeg -y \
  -f lavfi -i "sine=frequency=1175:duration=0.12" \
  -f lavfi -i "sine=frequency=1568:duration=0.22" \
  -filter_complex "[0:a]afade=t=in:d=0.01,afade=t=out:st=0.05:d=0.07,volume=0.22[a];[1:a]afade=t=in:d=0.01,afade=t=out:st=0.06:d=0.16,volume=0.22[b];[a][b]concat=n=2:v=0:a=1[out]" \
  -map "[out]" -ar 48000 -ac 1 ding.wav

# Heavy KRL brake slam (0.65s) and snappy flash-forward cut zip (0.16s)
ffmpeg -y -f lavfi -i "aevalsrc=exprs='0.75*sin(2*PI*62*t)*exp(-7*t)+0.42*sin(2*PI*140*t)*exp(-11*t)+0.35*(random(0)*2-1)*exp(-6*t)':s=48000:d=0.65" -af "lowpass=f=2400,volume=1.2" -ar 48000 -ac 1 sfx_krl_slam.wav
ffmpeg -y -f lavfi -i "aevalsrc=exprs='0.45*sin(2*PI*(320+2400*t)*t)*exp(-18*t)':s=48000:d=0.16" -af "highpass=f=280,volume=0.85" -ar 48000 -ac 1 sfx_snap.wav
```

Leave background music out of the rendered MP4 if you plan to pick a low-volume trending sound inside TikTok at upload (around 10% volume under the voice). Keeping the master file clean lets you reuse the same MP4 across Reels and Shorts without music copyright flags.

## Free stand-in: edge-tts for prototypes and explainers

<details class="tldr">
<summary>TL;DR</summary>

When a rough cut needs voices to be judged, or a product explainer needs no acting, use edge-tts with Microsoft's Indonesian neural voices. It needs no key. Fix English chemical names phonetically in the TTS text while keeping proper spelling in subtitles.

</details>

`edge-tts` runs with no API key through `uvx`. It works for two jobs. One is a stand-in voice for a prototype: the helmet hair-tonic test was voiced this way for free, with pitch and speed changed per character, and it was good enough to judge the concept though flatter than Fish Audio. The other is a plain factual explainer, such as a Phase 2 product mechanism clip.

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

1. Audition two Indonesian voices from the Fish Audio catalog for $0 using their `samples[0].audio` preview URLs (or pick `Puck` and `Kore` on Gemini Flash TTS).
2. Generate two dialogue lines on `s3-pro-free` (or Gemini TTS), post-process each WAV through the `ffmpeg` `silenceremove` + `loudnorm` command above, and measure exact durations with `ffprobe`.
3. Listen to every WAV file from start to finish. Confirm the acting matches the scene, no breathy tag artifact or read-aloud direction slipped in, and the total spoken runtime fits your target cut.
