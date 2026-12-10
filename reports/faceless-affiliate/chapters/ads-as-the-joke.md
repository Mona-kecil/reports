---
summary: What three fast ad tests taught about selling with faceless 3D skits, why the sinetron ad-break format works for almost any product, and how to write ad stories that stay funny and stay legal.
---

An ad that interrupts a skit gets swiped. An ad that is the skit gets watched to the end. This chapter covers three quick hair-tonic ad tests built in one evening, why one of them worked and one did not, the sinetron format that came out of them, and the rules for writing new ad stories for a real product.

## Three tests in one evening

<details class="tldr">
<summary>TL;DR</summary>

Three hair-tonic ad ideas were built in parallel as rough videos without paid voices. The helmet one was fine, the cinema one fell flat, and the soap-opera one was the funniest. Building all three cost an evening and told more than any amount of discussion.

</details>

On 9 December 2026 the owner asked whether the channel's style could do product ads, using a made-up hair tonic as the product. Three scripts went to three agents at once, each building its own rough video in the shorts repo:

| Test | Premise | Result |
|---|---|---|
| A, "Lepas Helm" | Riders pull off their helmets in a parking lot. One rider has steam rising from the head, one has flattened hair, and one looks fresh and gets asked about it. | Worked as a concept. Voiced for free with `edge-tts`, flatter than paid voices. |
| B, "Nyender" | On a cinema date, a girl leans on the date's shoulder after an hour in a helmet, then slowly lifts away. | Fell flat. |
| C, "Sinetron" | A soap-opera fight between a mother-in-law and the son's wife stops dead for an ad, then snaps back to the drama. | The funniest of the three, with subtitles only. |

All three are kept as reference folders: [experiments/010-tonic-ad-A-lepas-helm](https://github.com/Mona-kecil/shorts/tree/4357115520fdb5844c19174450585d842f7a0ae3/experiments/010-tonic-ad-A-lepas-helm), [experiments/011-tonic-ad-B-nyender](https://github.com/Mona-kecil/shorts/tree/4357115520fdb5844c19174450585d842f7a0ae3/experiments/011-tonic-ad-B-nyender) and [experiments/012-tonic-ad-C-sinetron](https://github.com/Mona-kecil/shorts/tree/4357115520fdb5844c19174450585d842f7a0ae3/experiments/012-tonic-ad-C-sinetron).

The method matters as much as the result. Nobody argued about which idea was best. All three were built cheaply, side by side, and judged by watching them. A rough video with subtitles and sound effects is enough to tell whether a joke lands.

## Why the soap opera worked and the cinema did not

<details class="tldr">
<summary>TL;DR</summary>

The soap-opera joke lives in the structure, so subtitles and body movement carry it. The cinema joke needed a disgusted face and a smell, and Kenney characters have neither. Write jokes the cast can perform.

</details>

The cinema test asked the characters to show disgust, horror, and a dreamy closed-eyes moment, all about a smell. Those are face acting. Kenney Mini Characters have painted faces that cannot change, and a smell is invisible, so the bodies had nothing to perform.

The soap-opera joke lives in the structure instead. The drama runs, a record scratch cuts it, the colours turn bright, the mother-in-law faces the camera with the product and talks like a sales host, the daughter-in-law whispers that they are in the middle of a scene, and the drama snaps back. The viewer gets it from the cuts, the colour change, the subtitles and the body turning to the lens. No face has to move.

The channel's biggest hit worked the same way. In the KRL scene of the 221K transit episode, two passengers yell and swing at each other in turns while a girl is squashed against the window and the camera shakes. That is conflict, chaos and timing carried by bodies and voices.

The rule that came out of this is now written into the shorts rulebook, [AGENTS.md](https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/AGENTS.md): jokes come from the dialogue, body movement, cuts and the format, never from a facial expression. When you write an ad, check each beat against that rule before anything gets built.

## The sinetron ad-break format

<details class="tldr">
<summary>TL;DR</summary>

Start a loud family fight, cut to a cheesy ad starring one of the fighters, have someone point out that the scene is still going, snap back to the drama, end on a twist and a freeze frame, then show the product. The product is the punchline, so viewers stay for it.

</details>

The sinetron ad is now an engine episode, [episodes/012-sinetron](https://github.com/Mona-kecil/shorts/tree/4357115520fdb5844c19174450585d842f7a0ae3/episodes/012-sinetron). Its whole script fits in nine cues:

```json src="https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/episodes/012-sinetron/episode.json#L127-L137"
"cues": [
  { "id": "s0a", "at": 0, "for": 0.7, "text": "KAMU...", "tone": "m", "fade": false },
  { "id": "s0b", "at": 0.7, "for": 0.7, "text": "KAMU... ITU...", "tone": "m" },
  { "id": "s0c", "at": 1.4, "for": 1, "text": "KAMU... ITU... MANTU...", "tone": "m" },
  { "id": "s1", "at": 2.45, "for": 1.55, "text": "Ma, dengerin aku dulu.", "tone": "n" },
  { "id": "s2", "at": 5.15, "for": 3.45, "text": "Kalau lagi emosi gini, kepala suka panas ya, Bu-ibu.", "tone": "ad" },
  { "id": "s3", "at": 8.75, "for": 2.35, "text": "Tonik Rimba, bikin kulit kepala seger.", "tone": "ad" },
  { "id": "s4", "at": 11.15, "for": 1.55, "text": "Ma... adegannya...", "tone": "n" },
  { "id": "s5", "at": 12.85, "for": 1.1, "text": "Bentar, ini iklan.", "tone": "m" },
  { "id": "s6", "at": 15.85, "for": 2.05, "text": "MA, ITU TONIK AKU!", "tone": "s" }
],
```

The beats, in order:

1. **The hook (0 to 2.4 seconds).** Three snap-zooms on the mother-in-law, each with a sting and a white flash, building "KAMU... ITU... MANTU...". The payoff is a let-down, which is the first laugh.
2. **The fight starts (2.4 to 4.2 seconds).** The daughter-in-law pleads.
3. **The ad break (4.2 to 11 seconds).** A record scratch, a jingle, and a bright ad look. The mother-in-law turns to the camera holding the product and pitches it in a sweet host voice. The anger becomes the reason the scalp feels hot.
4. **The callout (11 to 14 seconds).** "Ma... adegannya..." and "Bentar, ini iklan." The characters notice the format.
5. **Back to the drama, then the twist (14 to 18 seconds).** The snap-zooms return, the door slams, and the husband runs in shouting "MA, ITU TONIK AKU!" (the tonic is the husband's).
6. **Freeze and packshot (18 to 24 seconds).** The frame freezes in a faded tableau, then the end card shows the product, its name and "cek keranjang kuning".

This format fits almost any product. The ad host can pitch a scalp serum, a deodorant or a phone charger, and the joke stays the same because the joke is the ad itself. That is the strongest kind of [brand integration](../glossary/#brand-integration): the punchline does not work without the product.

## Writing new ad stories for a real product

<details class="tldr">
<summary>TL;DR</summary>

Pick a fight the buyer recognises, and let that fight carry all the way through, so the ad line and the ending come out of it. Swapping only the opening of one template makes three versions of the same ad. Draft several, build them rough, and keep the one that makes you laugh.

</details>

On 10 December 2026 the same format was used for a real product, a scalp serum whose buyers are mostly students aged 18 to 24 who spend a lot of time outdoors, many of them wearing a hijab. The first round of drafts taught three things.

- **A longer fight needs its own story.** The brief was "the sinetron ad, with a longer debate at the start". The first draft kept the original frame and only swapped a seven-second opening. The owner noticed that three openings in one template read as one ad. The second round gave each fight its own ad line and its own ending, and all three premises were approved.
- **The fight should come from the buyer's life.** The approved premises were a student coming home late after a day outdoors in a hijab, a hunt for whose hair is in the bathroom drain, and a work-from-home meeting where the mother-in-law does not know the camera is on. Each one makes the product's reason to exist part of the conflict.
- **Let the drama show the problem, and keep the promise cosmetic.** Hair in the drain is a fine setup for a fight. The product line then talks about caring for the scalp the way you care for your face. It never says the product stops anything.

The owner's corrections also show how small details sell the scene. The mother-in-law's line in the meeting version was changed from "pegang HP" to "main laptop", because the meeting is on a laptop. A good test for every line is whether the character would say it in that room, holding that object.

## Product, claims and the end card

<details class="tldr">
<summary>TL;DR</summary>

Never build the product in 3D. Use a clean photo as a flat card in a character's hand and on the end card. Say only what a cosmetic label may say. The build blocks medical words, and a person still checks the meaning.

</details>

The product never becomes a 3D model, because a homemade bottle looks fake and costs trust. Use the seller's clean white-background photo, remove the background, and use it twice:

- **The card.** A flat image hung on a character's hand bone, always facing the camera. The sinetron episode shows it from 4.95 seconds with a short pop-in, through `"cards": [{ "who": "mertua", "from": 4.95, "pop": 0.35 }]`.
- **The packshot.** A plain end card drawn over the video, with a soft background, the product popping in, its name, and a yellow-cart call to action.

Claims stay cosmetic under BPOM regulation 3/2022. An ad may say how the product feels or what it does to the look, such as "seger", "wangi" or "lembut", and nothing medical. The engine enforces the word list. In any episode with a product card or a packshot, [engine/build/house-rules.mjs](https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/engine/build/house-rules.mjs) rejects words such as tumbuh, rontok, botak, obat and sembuh in every form, including slang like "numbuhin". A word list cannot catch a medical promise made with innocent words, so a person still reads every line for what it implies.

Two engine limits shape ad scripts today. A character can hold only one flat object, and once it appears it stays in the hand. So a scene where the product is handed over, or grabbed from someone, needs a workaround or a new engine feature. Plan the product's path through the scene before you write the jokes around it.

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Write the sinetron format for a product you know, run every line past the "can the body do it" test, and build a subtitles-only version before spending anything on voices.

</details>

1. Pick one product with a clear everyday annoyance behind it. Write a six-beat sinetron script in plain text: hook, fight, ad break, callout, twist, freeze. Under each beat, write what the bodies do, without mentioning a face.
2. Copy `~/github/shorts/episodes/012-sinetron/` to a new episode folder on a branch, replace the cues and the product image, and run `node engine/build/build.mjs episodes/<id>`. Fix anything the house rules flag.
3. Open it with `studio <id>`, watch it end to end, and note the first second where you stop laughing. That is the beat to rewrite.
