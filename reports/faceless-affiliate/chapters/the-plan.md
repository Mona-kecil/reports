---
summary: Grow from 0 to 600 followers with pure relatable 3D skits first, unlock the TikTok Shop yellow cart, and then blend engagement with affiliate selling at zero extra budget.
---

Building a faceless short-form channel from zero followers fails when you treat day one like a product commercial. On TikTok Shop Indonesia, you cannot attach a third-party [yellow cart](../glossary/#yellow-cart) until you hit 600 followers anyway. This chapter lays out the two-phase strategy that matches how TikTok actually distributes video, and explains every dead-end approach we tested and dropped.

## The two-phase growth model

<details class="tldr">
<summary>TL;DR</summary>

Spend your first two weeks posting funny, relatable 3D skits with no product pitch until you hit 600 followers. Once TikTok unlocks the yellow cart, mix pure engagement with soft-sell skits and direct product pitches.

</details>

TikTok runs on an [interest graph](../glossary/#interest-graph). Every new video gets tested on a fresh batch of strangers based on watch time, replays, and comments, regardless of how many followers you have. That changes the right order of operations for a brand new account.

| Phase | Follower count | Goal | Content mix | Success metric |
|---|---|---|---|---|
| Phase 1 (Grow) | 0 to 600 | Unlock the yellow cart and master the 15-minute build loop | 100% funny or relatable 3D skits, zero sales pitch | Followers gained, 3-second hook rate, comment count |
| Phase 2 (Monetize) | 600+ | Earn affiliate commissions without killing organic reach | 50% pure engagement, 35% soft-sell skits, 15% direct hard-sell | Cart clicks, commission per sale, completion rate |

Trying to pitch products during Phase 1 hurts you twice. Viewers swipe past ads faster than stories, and you have no cart attached to collect sales even if a video goes viral. Pure relatable skits get shared and debated in the comments, which pushes a new account past 600 followers in days instead of months.

Keep the same visual cast and everyday-life setting across both phases. Stage your skits in offices, boarding houses, cafes, and homes so the followers you attract during Phase 1 are everyday Indonesian consumers. Avoid unrelated niches like football edits or anime clips, because those audiences rarely click shopping links when you enter Phase 2.

Cross-post every rendered vertical MP4 natively to TikTok, Instagram Reels, and YouTube Shorts. Never upload a TikTok-watermarked export to Reels or Shorts. Keep the master file clean so one 15-minute build feeds three platforms. On Episode 1 (`002-drama-bos-karyawan`), posting the exact same clean 26.5-second file to brand-new zero-follower accounts pulled 1,700 views on Instagram Reels in its first nine hours (63.2% 3-second [hook rate](../glossary/#hook-rate), roughly 38% to 40% flat completion to `0:26`, 100% cold non-followers), roughly 1,000 views on YouTube Shorts, and 123 views on TikTok. Cross-posting lets one platform validate the format immediately even while another algorithm warms up.

## What we tried and threw away

<details class="tldr">
<summary>TL;DR</summary>

We dropped hand-coded 3D sculpting, slow Blender renders, rigid multi-stage director skills, robotic placeholder voices, and low-commission shampoo ads. Each one slowed production without improving retention.

</details>

Before landing on the current studio workflow, we built real test videos in `~/github/shorts` and hit five concrete traps. Any human builder or coding agent working on this channel should avoid repeating them.

- **Hand-coding 3D characters in Three.js.** Asking a coding agent to build eyes, cheeks, limbs, and shampoo bottles out of `SphereGeometry` and `BoxGeometry` took over 40 turns for a single rough draft. Procedural primitives break constantly and cannot scale across daily topics. Use premade [CC0](../glossary/#cc0) `.glb` models instead, covered in [Premade 3D assets in Three.js and HyperFrames](../glb-threejs-engine/).
- **Rendering full scenes in Blender.** On a laptop GPU, a 6-second half-resolution Blender test clip took roughly 30 minutes to render. One misplaced camera or overlapping caption cost another 30-minute wait. Three.js inside HyperFrames renders a full 26-second 1080 by 1920 video in about 35 seconds.
- **Heavy multi-stage director skills.** Agency-style director workflows force separate gates for briefs, style galleries, multi-option stills, storyboard pin-notes, and motion specs. That ceremony fits bespoke client commercials, whereas daily short-form content wins on shipping volume and reading real viewer retention.
- **Timing animation to robotic placeholder audio.** Building an entire cut around `espeak-ng` produced a dragged-out 31.5-second draft. Swapping in natural Indonesian speech broke every single timestamp because real delivery runs much faster and has uneven comedic pauses. Generate the real voice before locking final edit timings, covered in [Voice acting with Fish Audio and Gemini TTS](../voice-first/).
- **Generating TTS before locking the text script and 3D setup.** Firing voice API calls speculatively before agreeing on dialogue or scene order burns quota and prepayment credits on throwaway drafts. Lock the text script and verify a free 5-second [snapshot preview](../glossary/#snapshot-preview) of the 3D scene first, then spend TTS calls once on the final lines.
- **Starting with tiny-commission products.** Spending hours animating a Rp39,000 shampoo at 5% commission pays Rp1,750 per sale, which needs about 570 sales to earn Rp1,000,000. Once Phase 2 begins, prioritize Rp80,000 to Rp250,000 gadgets, home goods, or hygiene items paying Rp10,000 to Rp25,000 per order.

## The zero-budget studio stack

<details class="tldr">
<summary>TL;DR</summary>

Every piece of the pipeline costs Rp0 during Phase 1 prototyping. Fish Audio (`s3-pro-free`) handles explosive Indonesian voice acting at $0 while growing to 600 followers (switching one header to paid `s3-pro` costs roughly Rp85 per video once monetizing), free Kenney and Quaternius models provide the 3D cast and rooms, and HyperFrames renders fast MP4s locally.

</details>

You do not need paid subscriptions, paid stock libraries, or expensive video generation credits to ship distinctive 3D shorts.

| Stage | Tool | Phase 1 cost | Phase 2 commercial cost | Why it stays |
|---|---|---|---|---|
| Story source | Viral Indonesian Threads posts | Rp0 | Rp0 | Already tested for humor and comment arguments |
| Primary voice acting | Fish Audio (`s3-pro-free` -> `s3-pro`) | Rp0 | ~Rp85 / 20s video ($15 / 1M bytes) | Free built-in voice previews, authentic Indonesian community voices, explosive shouting [prosody](../glossary/#prosody) |
| Multi-speaker alternative | Gemini 3.8 Flash / Flash-Lite TTS | Rp0 (unbilled free tier) | ~Rp65 to Rp100 / 20s video ($6 to $9 / 1M audio tokens) | Natural multi-speaker dialogue banter in one request |
| Factual fallback | `edge-tts` (`id-ID-ArdiNeural`, `id-ID-GadisNeural`) | Rp0 | Rp0 | Unlimited scriptable voice for plain product explainers |
| 3D cast | Kenney Mini Characters 2.0 (CC0 `.glb`) | Rp0 | Rp0 | 43 smooth models, 32 built-in animations each, cohesive look |
| 3D rooms and props | Quaternius CC0 packs (`house_interior_pack`, `animals_pack`) | Rp0 | Rp0 | Instant offices, bathrooms, desks, lamps, and monsters |
| Compositor and render | Three.js inside HyperFrames + `ffmpeg` | Rp0 | Rp0 | 5-second [snapshot previews](../glossary/#snapshot-preview) and deterministic 1080 by 1920 MP4s in under 45 seconds |

Every piece in that table is replaceable later, yet nothing blocks you from posting daily right now. Keep the channel manual and copy-pasteable for your first 5 to 10 videos before writing any automation wrapper.

## How the human and agent split the work

<details class="tldr">
<summary>TL;DR</summary>

The human owns taste, story selection, posting, and reading analytics. The coding agent owns scripting, voice generation, 3D scene assembly, rendering, and visually inspecting every frame before handoff.

</details>

Clear ownership stops endless back-and-forth chat loops.

- **The human showrunner decides** which Threads story or product to pick, approves the text script and 3D snapshot preview before TTS runs, auditions free voice samples if casting new characters, downloads any gated CC0 zip packs (such as Kenney packs) into the shared library, posts the final MP4 natively to each platform, and reports 24-hour retention numbers.
- **The coding agent executes** dialogue tightening, 3D scene setup and free `hyperframes snapshot` previews, Fish Audio or Gemini TTS generation on the locked script, audio listening checks, HyperFrames rendering, and frame-by-frame visual inspection of the rendered MP4 before presenting it.

For the exact command-by-command workflow the agent follows on every episode, read [The 15-minute agent build loop](../agent-runbook/).

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Confirm your TikTok account is public, post one pure engagement skit with zero sales pitch, and track its 3-second hook rate after 24 hours.

</details>

1. Open your TikTok account on your phone and confirm it is set to Public. Check **Profil > TikTok Studio > TikTok Shop untuk Kreator** so you know your exact follower distance to 600.
2. Pick one finished engagement MP4 from `~/github/shorts/videos/` and upload it natively to TikTok, Instagram Reels, and YouTube Shorts with the [AI label](../glossary/#ai-label) enabled.
3. After 24 hours, record four numbers in a plain text log (`views`, `3-second retention`, `comments`, `new followers`) before starting Episode 2.
