---
summary: The tools you already pay for, the one you might buy, what each finished video costs, and the licensing traps in AI video for affiliate marketing.
---

You already pay for Gemini Pro, ChatGPT Plus with Codex, and Claude Pro. This chapter shows that those cover almost everything, names the one tool you might add, and works out what a video costs. Prices and models change fast, so every number here carries its date.

## What you already have

<details class="tldr">
<summary>TL;DR</summary>

Claude and Codex write scripts and code. Gemini Pro gives you images and about 330 seconds of generated video a month. HyperFrames renders the animation for free. ChatGPT Plus no longer has video, because Sora shut down in 2026.

</details>

| Job | Tool | Notes |
| --- | --- | --- |
| Scripts, code, pipeline | Claude Pro, Codex | Write and fix the HyperFrames code |
| Animation, captions, render | [HyperFrames](https://github.com/heygen-com/hyperframes) | Apache 2.0, no per-render fees |
| Images for keyframes and carousels | Nano Banana Pro in Gemini | Included in your plan |
| Generated video clips | Gemini Omni Flash in Flow | About 330 seconds a month on Pro |
| Video from ChatGPT | None | [Sora was discontinued](https://help.openai.com/en/articles/20001152-what-to-know-about-the-sora-discontinuation) in 2026 |

HyperFrames writes each video as an HTML page and renders it frame by frame in a headless browser, so the same input always gives the same video. It ships skills that teach coding agents to plan, write, lint, and render videos.

## Your video budget on Gemini Pro

<details class="tldr">
<summary>TL;DR</summary>

Pro gives 1,000 Flow credits a month. Omni Flash costs 3 credits a second at 720p. That is about 330 seconds of video, or about five videos built mostly from generated clips once you count retries.

</details>

[Google's current video model, Gemini Omni Flash](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-omni/), is available on the Plus, Pro, and Ultra plans in the Gemini app and in Flow. It supports character, image, motion, and style references, and adds an invisible SynthID watermark.

The Pro plan includes 1,000 Flow credits a month, and credits do not roll over. Omni Flash costs 3 credits per second at 720p, according to [a third-party pricing tracker](https://costgoat.com/pricing/google-flow) updated on 1 December 2026. The math is 1,000 divided by 3, which gives about 333 seconds.

Generated clips often need retries. If a quarter to a third of clips get regenerated, a 45-second video built mostly from generated clips uses around 60 seconds of budget. That leaves you about five such videos a month. This is an estimate.

So generated video is for hero shots. A code-animated video uses none of this budget.

## Voice

<details class="tldr">
<summary>TL;DR</summary>

Test Indonesian voices from ElevenLabs, Gemini TTS, and Google Chirp 3 HD with one script and pick by ear. No independent comparison exists. ElevenLabs Starter costs $6 a month with a commercial license and gives timing data for captions.

</details>

Your whole channel depends on one voice, so choose it carefully. No independent test of Indonesian AI voices turned up in this research. The answer is a ten-minute listening test of your own.

| Option | Indonesian | Price | Timing for captions |
| --- | --- | --- | --- |
| ElevenLabs | [Supported](https://elevenlabs.io/text-to-speech/indonesian) | Starter $6 a month, commercial use included ([pricing](https://elevenlabs.io/pricing)) | Character-level timestamps |
| Gemini TTS | Supported | Pay per use, cents per video | Not documented |
| Google Chirp 3 HD | [Supported](https://docs.cloud.google.com/text-to-speech/docs/chirp3-hd) | Pay per use | Likely none |

If your chosen voice gives no timing data, run the finished audio through forced alignment with [WhisperX](https://github.com/m-bain/whisperX). Forced alignment matches a known script to the audio and returns the start time of every word, which is what captions and animation beats need.

## Cost per video

<details class="tldr">
<summary>TL;DR</summary>

A code-animated video costs cents and one to two hours at first. A video built from generated clips costs about $3 of credits. A microdrama episode costs hours of work. All of these are estimates.

</details>

| Format | Money | Time |
| --- | --- | --- |
| Code-animated explainer, 30 to 60 seconds | Cents for the voice | 1 to 2 hours at first, less once the template exists |
| Mostly generated clips, 45 seconds | About $3 at Google's API price, or a fifth of your monthly credits | 1 to 3 hours |
| Microdrama episode, 1 to 2 minutes | A production vendor estimates $15 to $80 in generation | A vendor estimates 4 to 8 hours |

The API price for Omni Flash is about $0.07 per second, per [Google's pricing page](https://aistudio.google.com/docs/pricing). The time figures are estimates, except the microdrama numbers, which come from a vendor.

## Licensing traps

<details class="tldr">
<summary>TL;DR</summary>

You are using AI outputs to sell products, which is commercial use. Read Google's terms for Flow output, avoid tools whose terms say personal use only, and pay for any voice tool whose free tier excludes commercial use.

</details>

- **Google Flow and Gemini output.** This research could not open Google's primary terms on commercial use of consumer-plan output. Read them yourself before you rely on generated clips for sales.
- **ElevenLabs.** The free tier has no commercial license. Starter and up include it.
- **Dreamina and some Seedance access.** Reports say the terms describe the service as for personal, non-commercial use in principle. Skip it unless you confirm otherwise.
- **Kling.** Reports say commercial use needs a paid plan and Kling may train on your inputs and outputs. Its direct API is sold in prepaid packages from $500.
- **Remotion.** Free for individuals and companies of up to three people, then paid. You do not need it, since HyperFrames covers the same job under Apache 2.0.
