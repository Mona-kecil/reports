---
summary: How to work without a writer, director, editor, or audio mixer, by turning each role into a checklist an agent follows and keeping the taste decisions for yourself.
---

Every step of making a video looks like it needs a specialist. A writer for the script, a director for the shots, an editor for the cut, a mixer for the audio. You are none of them, and that can make the whole thing feel impossible to start. This chapter shows how to split each role into rules that an agent can follow and taste that stays with you, and how to borrow taste from people who already have it.

## Rules and taste

<details class="tldr">
<summary>TL;DR</summary>

Each role has two parts. Rules are written craft that a checklist can enforce. Taste is choosing what is interesting. Hand the rules to agents, keep the taste, and automate the roles with the most rules first.

</details>

Your job is closer to a showrunner than to any one specialist. A showrunner decides what is good and what ships. They do not need to do every craft themselves.

| Role | Rules an agent can follow | Taste you keep |
| --- | --- | --- |
| Audio mixer | Even loudness, music lowered under the voice, no noise | The music mood |
| Editor | Cuts and animations land on the spoken words, smooth easing, no dead air, consistent transitions | When to slow down and let a moment land |
| Director | One idea per shot, show instead of tell, follow the style guide | The visual metaphor for each idea |
| Script writer | A hook in the first seconds, one question driving the video, written for the ear | Which product and which angle |

The table runs from most rules to most taste. Automate in that order. Audio is almost all rules, so a script can handle it early. The script and the visual metaphor are where your taste matters, so keep those in your hands longest.

## The script and the hook

<details class="tldr">
<summary>TL;DR</summary>

Show the problem or the product in the first three seconds. Lead with the problem. Then follow a fixed shape: hook, problem, how it works, product, call to action.

</details>

A TikTok guide for advertisers, [Auction Ads Creative Tips](https://ads.tiktok.com/business/library/Auction_Ads_Creative_Tips.pdf), says over 63% of the highest click-through videos show their key message or product in the first three seconds. The document is undated and this research read it only through a summary, so treat it as a rough guide.

Marketing agencies agree on the shape after the hook. [AdCreativeKit](https://adcreativekit.com/tiktok-ad-templates-ecommerce/) and others describe it as hook, problem, product, proof, and call to action. For a mechanism explainer, the proof is the animation of how it works.

Hooks that agencies list include a problem the viewer has, a surprising claim you can back up, a question the video answers, and an unexpected visual. Lead with the problem, not the product.

A script for a 30 second video is short. Write it for the ear, with one idea per sentence, and read it aloud before you generate the voice.

## The shots

<details class="tldr">
<summary>TL;DR</summary>

Write a style guide once: colors, fonts, motion, and how many visuals each sentence gets. Every video follows it. Copy it from two or three videos you admire by breaking them down shot by shot.

</details>

The director's knowledge can live in a file. A style guide says which colors and fonts you use, how things move, how long a shot lasts, and how many visuals each sentence gets. Every agent that builds a scene reads it, and every video looks like it belongs to your channel.

You do not have to invent the style guide. Pick two or three short videos you admire and break them down:

- How long does each shot last?
- How many visuals does each sentence get?
- Where does the music change, and where are the pauses?
- What visual stands in for each idea?

HyperFrames ships a skill that rebuilds a video as an editable project you can study, and another that makes new videos in proven explainer styles. Both are listed in the [HyperFrames README](https://github.com/heygen-com/hyperframes).

## The edit and the audio

<details class="tldr">
<summary>TL;DR</summary>

Time every animation to the word it illustrates, using word timestamps from the voice. Normalize loudness so every video plays at the same level, and lower the music under the voice. Both can be scripted.

</details>

The edit is mostly timing. When the voice says "the blade spins", the blade should start spinning on that word. Word timestamps from your voice tool, or from forced alignment with [WhisperX](https://github.com/m-bain/whisperX), give you the exact time of each word. Your template can then place each animation beat on its word automatically.

The audio is mostly levels. Every video should play at the same loudness, the music should drop when the voice speaks, and there should be no silence longer than a beat. FFmpeg can do all of that in a script, which is why audio is the first role to automate.

## Volume and testing

<details class="tldr">
<summary>TL;DR</summary>

Make many genuinely different videos instead of polishing a few. Marketers expect roughly one winner in ten to twenty creatives. Track how many people stay past three seconds and how long they watch, then reuse winning hooks on new videos.

</details>

Performance marketers rarely find a winner by polishing one video. They make many different ones and keep what works. Meta says its ad system now treats ads that look alike as variations of one creative and rewards concepts that really differ, as [Jon Loomer summarizes](https://www.jonloomer.com/meta-andromeda/). A vendor, [upload.ad](https://upload.ad/blog/meta-ads-creative-testing), expects about one winner in ten to twenty creatives.

Those are paid ad practices, but the lesson carries over to organic posting. Make different concepts, not small variations of one.

Track two numbers for every video:

- **[Hook rate](../glossary/#hook-rate).** The share of viewers who watch past three seconds. A low hook rate means the opening fails.
- **Watch time.** How long people stay on average. A good hook rate with low watch time means the body fails.

When a hook works, reuse it with a new product. That is the fastest way to learn what your audience responds to.
