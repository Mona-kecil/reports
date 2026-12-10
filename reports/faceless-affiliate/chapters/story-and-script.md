---
summary: Turn pre-validated viral Indonesian Threads posts into tight 20 to 26 second skits that the faceless 3D cast can actually perform, carried by dialogue, body movement, props, cuts and silence.
---

Most solo creators stall because they stare at a blank document trying to invent a funny hook from scratch. You already have a live testing lab of Indonesian humor and workplace conflict on Threads. This chapter covers how to pick a story that travels well, rewrite it into natural dialogue, and cut every obvious crutch that makes viewers swipe away.

## Using Threads as a pre-tested script engine

<details class="tldr">
<summary>TL;DR</summary>

A Threads post with thousands of likes and hundreds of replies has already proven that people care enough to argue about it. Filter for one clear twist, two or three characters, and one room.

</details>

People open TikTok to laugh, feel seen, or argue in the comments. Viral Indonesian Threads posts about offices, boarding houses, awkward dates, and unhinged online-shop buyers already trigger those exact reactions. When a post hits 10,000 likes and 500 replies in ten hours, the hook is already validated.

Before picking a post to animate, run it through a four-point filter.

| Filter | Pass | Skip |
|---|---|---|
| Conflict shape | One sharp clapback, twist, or awkward misunderstanding | Long multi-part backstory that needs two minutes of context |
| Cast size | Two or three characters maximum | Crowd scenes or five unnamed coworkers |
| Location | One main room (office, bathroom, kosan, cafe, shop counter) | Four different cities or outdoor chase scenes |
| Legal and safety line | Everyday funny, petty, or absurd life drama | Real-person scandals, crime accusations, or identifiable defamation |

Always anonymize the source. Never put the original poster's username, handle, or profile picture inside your video. Paraphrase the situation into your own tighter scene so the episode stands as an original comedy skit and stays far clear of Indonesia's UU ITE defamation risks.

## The four-beat subtle skit structure

<details class="tldr">
<summary>TL;DR</summary>

Every skit needs four quick beats in under 26 seconds. Open with a 3-second trigger, let the second character react, deliver the comeback, and end with dead silence plus a visual punchline.

</details>

Our first draft of the office boss-versus-employee skit started mid-complaint with no setup, which made the employee's anger feel random. Adding one 3-second opening line fixed the whole scene. Every episode should follow this four-beat skeleton.

1. **Setup trigger (2 to 4 seconds).** Show who has power and what sparks the conflict in one natural sentence. In our office episode, the boss walks in beside a travel suitcase and says, *"Eh, laporan tadi direvisi dulu ya, soalnya besok saya berangkat ke Jepang."* That single line establishes the boss role, explains the suitcase prop, and provokes the comeback.
2. **The spark (3 to 5 seconds).** Cut to the second character reacting emotionally or sarcastically. Keep it short, conversational Jakarta Indonesian (*"Yah, kakak mah enak, dikit-dikit ke luar negeri. Lah kita? Yang tiap hari capek kerja di sini!"*).
3. **The turn or clapback (8 to 12 seconds).** Deliver the calm counterpunch. Intercut a quick 1.5-second silent reaction shot of the other character realizing their mistake halfway through the speech so the camera stays alive.
4. **Silence plus visual punchline (3 to 5 seconds).** Hold 1.2 to 1.5 seconds of complete dead silence on the defeated character's face with zero text. Then cut to a visual aftermath, such as the boss casually walking past a taped *"DICARI STAFF BARU"* notice while three frantic WhatsApp notification banners chime in from the top, followed by a hard cut to black.

Keep total runtime between 18 and 28 seconds. If a scene drags past 30 seconds, trim pauses and redundant clauses until every second earns its place.

## What the cast can and cannot act

<details class="tldr">
<summary>TL;DR</summary>

The 3D characters have painted faces, so they cannot smile, frown or move their lips. Write every beat so the body, the dialogue, the cut or the sound carries it. If a beat needs a face, rewrite the beat.

</details>

The cast are Kenney Mini Characters. They are cheap, consistent and readable on a phone, and their faces are painted on. They cannot smile, blink, frown or lip-sync. A script that leans on an expression fails on screen no matter how good the line is. A hair-tonic test built around a disgusted face and an invisible smell fell flat for exactly that reason.

What the cast can do is plenty for comedy:

- **Big body moves.** Each model ships 32 animations, including a head shake (`emote-no`), a nod (`emote-yes`), an arm swing that reads as a slap or a shove (`attack-melee-right`), walking, sprinting, sitting, crouching and falling over.
- **Turns and leans.** A character can turn to the camera, lean over someone, sway, or bob while talking. The engine writes these as data, covered in [One engine, one data file per episode](../glb-threejs-engine/).
- **The camera and the cut.** Snap-zooms, a hard cut to a reaction, a slow push-in during silence, a freeze frame.
- **Sound.** A sting, a record scratch, a door slam, a jingle.

The channel's hit worked this way. In the KRL climax of the transit episode, two passengers yell and swing at each other in turns, a girl is squashed against the window, the camera shakes, and a third passenger pops up at the end while everyone else freezes. Conflict, chaos and timing carry it with no face acting at all.

When you write a script, add a line under each beat that says what the bodies do. If you cannot write that line without describing a face, change the beat. Keep casts small too. Three characters are plenty for one room, because the minis are wide and five in one shot overlap.

## The POV comparison format and flash-forward hook

<details class="tldr">
<summary>TL;DR</summary>

When adapting a multi-scenario Threads list (like Jakarta public transit etiquette), never open on a black title card or your quietest scene. Open on a live 1.5-second flash-forward of the loudest climax, then snap through the contrast sequence and end on the full chaotic payoff.

</details>

Single-room office dramas are not the only Threads format that works. Multi-scenario Indonesian comparison lists (such as bumping into someone on TransJakarta versus MRT, LRT, and KRL) trigger massive shares and regional comment debates if you structure the pacing right.

- **Never open on a black screen.** Black intro cards (`"Tipe-tipe orang di..."`) destroy the feed thumbnail and spike `0:00` to `0:01` swipes. Start frame `0:00` directly on the live animated 3D scene with clean centered POV typography overhead.
- **Use a 1.5-second [flash-forward hook](../glossary/#flash-forward-hook).** Opening on your quietest polite scene (such as a gentle MRT apology) loses cold scrollers before they realize it is comedy. Placing a 1.5-second teaser of the loudest climax right at `0:00.02` (train slam plus *"WOY! GILA LU YA?!"* under `POV: Nyenggol orang di Transum Jakarta`), then zip-cutting straight into `TransJakarta -> MRT -> LRT -> Full KRL`, gives you a nuclear 3-second [hook rate](../glossary/#hook-rate) while preserving the complete climax and third-character payoff for the ending.
- **Cut mid-sentence for comedic whiplash.** Letting a polite *sungkan* apology loop get interrupted mid-word (*"Enggak kak, beneran aku..."*) by a metallic KRL brake slam lands far harder than cleanly finishing every polite line.
- **Seed subtle comment bait.** Leave harmless relatable absurdities uncorrected in dialogue (such as someone yelling *"Bukan lu doang yang mau ke Bogor!"* on TransJakarta) and pin one casual question in the comments (*"Yang sering transit Manggarai pasti relate, kalian tim mana nih?"*) to trigger replies and shares without begging for engagement.

## Show, do not preach

<details class="tldr">
<summary>TL;DR</summary>

Cut narrators, giant mood labels, numbered checklists, and preachy morals. Visual props, silence, and abrupt endings invite way more comments than telling viewers what to think.

</details>

Early drafts tend to over-explain every joke because text-first writers distrust visuals. In our first pass of Episode 1, we put a fake Threads card at the top, labeled the boss `"BOS (PELAN TAPI TEGAS)"`, listed four checklist items over the character's face, and ended with a narrator preaching `"Atasan santai bukan berarti boleh seenaknya. Tim Bos atau Tim Karyawan?"`. Stripping all of that out doubled the comedic punch.

Follow five rules when rewriting any raw story into a skit.

- **Kill the narrator.** Let characters speak directly to each other. If you think you need a narrator to explain context, add a 3-second opening line or a background prop instead.
- **Plant visual props instead of explaining.** When the employee complains about overseas vacations, cut for one second to the blue rolling suitcase sitting beside the boss's desk. The viewer connects the dots themselves, which feels funnier than reading an explanation.
- **Drop emotion labels.** Never put `"BOS (TEGAS)"` or `"...langsung diem"` on screen. Good voice [prosody](../glossary/#prosody) and a silent close-up communicate tone without spoiling the joke.
- **Use small cinema subtitles and clean native headers.** Keep subtitles clean, short, and positioned in the lower-mid [safe zone](../glossary/#safe-zone) (`top: 1310px` to `1335px`) so they never block faces. For POV episode titles, use clean centered two-line typography in the upper-center safe band (`top: 290px` to `310px`), never dark AI-slop pills with glowing colored dots jammed against the top notch.
- **Leave the ending hanging.** Hard-cutting to black right after the punchline forces viewers to form their own verdict and argue in the comments. Spoon-feeding a moral kills the debate.

## Adapting the formula for Phase 2 selling

<details class="tldr">
<summary>TL;DR</summary>

Once you pass 600 followers, plug products into the exact same relatable skit format. Keep the first 12 seconds pure comedy and reveal the real product cleanly in the last 3 to 5 seconds.

</details>

When your account unlocks the [yellow cart](../glossary/#yellow-cart), you do not need to switch into stiff corporate ads. Keep the exact same character-driven humor.

- **Relatable problem hook (0 to 4 seconds).** Show the everyday annoyance, such as brushing dandruff off a dark shirt before a date or fighting over a tangled charger.
- **Absurd 3D mini-story (4 to 12 seconds).** Show the funny cause, such as tiny monsters partying on scalp oil or a mini-character panicking over a dying phone battery.
- **Clean product reveal (12 to 18 seconds).** Show the real seller product cutout (clean photo without promo banners) for 2.5 to 3.5 seconds with one honest label-backed claim and a short call to action.

Never let a sales pitch ruin the pacing. A crisp 18-second skit with a 3-second product reveal converts better than a 31-second brochure read aloud.

The strongest shape found so far goes further and makes the ad itself the joke: a soap-opera fight that stops dead for a cheesy ad starring one of the fighters. That format, and how to write new stories in it, is in [Ads where the product is the joke](../ads-as-the-joke/).

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Take one viral Threads screenshot, apply the four-beat rewrite without a narrator, write what the bodies do in each beat, and save it as a plain script for approval.

</details>

1. Browse Threads for 10 minutes and save one funny or absurd everyday post that passes the four-point filter (one twist, 2 to 3 characters, 1 room, zero defamation risk).
2. Write a plain-text script with four beats (Setup, Spark, Turn, Visual Punchline), zero narrator lines, and one line per beat saying what each body does without mentioning a face.
3. Read the entire script aloud with a stopwatch. Cut words until the spoken dialogue finishes under 20 seconds, leaving 4 to 5 seconds for silence and the visual ending.
