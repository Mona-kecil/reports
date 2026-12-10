---
summary: The build loop an AI coding agent follows in the shorts repo, from a locked text script to a checked MP4, plus the gates, the parallel-draft habit, and what to do when an agent dies mid-run.
---

This chapter is the working procedure for an AI coding agent making videos in `~/github/shorts`, and for the person directing it. The repo's own rulebook, [AGENTS.md](https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/AGENTS.md), is the short version that agents read first. This chapter adds the reasons, so you can tell when a rule applies and what it protects.

## Who does what

<details class="tldr">
<summary>TL;DR</summary>

The director picks the story, approves the script, tunes timing, sound and camera in the studio, and posts. Agents write the episode file, build, render and check every frame. Agents change the shared engine only when a story needs something it cannot do.

</details>

The work splits along taste and labour.

- **The director** chooses the story or product, approves the text script before anything is built, watches rough versions, tunes timing, volume and camera by hand in the studio, approves any spending on voices, posts the final MP4 with the AI label on, and reads the analytics.
- **Agents** turn the approved script into `episodes/<id>/episode.json`, copy the assets it needs, build and render it, check every frame against the gate below, and report what they could not do.
- **The engine** is shared code. An agent changes it only when a script needs something the engine lacks, and then only as a general feature that every future episode can use.

The rulebook states the last point plainly:

```md src="https://github.com/Mona-kecil/shorts/blob/4357115520fdb5844c19174450585d842f7a0ae3/AGENTS.md#L9-L10"
- If an episode needs something the engine lacks, add it to `engine/` as a general, data-driven feature with a validator rule and a case in `engine/tools/check-errors.mjs`, then pass the engine gate below. Never write a one-off branch for one episode.
- Edit `episode.json` in place. Re-read it right before each edit and change only the values you mean to. Never rewrite the whole file with `JSON.stringify`. The owner may have it open in the studio, and a full rewrite reflows the one-line objects into a huge diff.
```

The second rule exists because two editors share one file. The director may have the episode open in the studio while an agent edits it. An agent that rewrites the whole file turns a two-number change into a diff of hundreds of lines and makes the studio's merge much harder.

## The build loop

<details class="tldr">
<summary>TL;DR</summary>

Agree on the words first. Write the episode file, build it, look at stills, render a rough cut with subtitles only, and let the director tune it. Voices come only after approval. Then render and watch the actual MP4.

</details>

Every step is free except paid voices.

1. **Lock the text script.** Write the scenes, lines and visual gags in plain text, with who does what with their body in each beat. Check every beat against the cast's limits (no face acting). Wait for the director's approval before building anything.
2. **Write the episode file.** Copy the closest existing episode as a starting point: `episodes/003-nyenggol` for a multi-scene train video with a flash-forward hook, `episodes/012-sinetron` for a living-room drama or an ad. Copy only the models, `Textures/colormap.png` and sound files the episode uses into `episodes/<id>/assets/`. Write lines as cues (subtitles with no audio) for now.
3. **Build and validate.** Run `node engine/build/build.mjs episodes/<id>`. A failed build lists every problem with its path in the file. Fix them all in one edit and build again. Shape errors such as unknown fields come first and hide the rest until fixed.
4. **Look at stills.** From `episodes/<id>/dist`, run `npx --yes hyperframes@0.9.30 snapshot --at <cut times> --no-end -o ../output/preview` and open the contact sheet. Check camera distance, title clearance, crowd contrast and colour before anything slower.
5. **Render the rough cut.** Run `node engine/build/build.mjs episodes/<id> --render`. The MP4 lands in `episodes/<id>/output/<id>.mp4`. Make a strip of frames across it and look at it yourself before showing anyone.
6. **Let the director tune it.** The director opens it with `studio <id>`, nudges timing, sets volumes, moves the camera, saves and renders. Re-read the file before your next edit, since it may have changed.
7. **Voices, with approval.** Only after the director approves the script, the scene order and the rough cut, generate voices once, on the locked lines. Replace cues with lines that point at the WAVs and write their times relative to each other, so the scene follows the measured lengths.
8. **Render and watch the MP4.** A zero exit code proves nothing about how the video looks. Pull frames from the MP4 itself at every cut and every punchline, and pass the gate below.

## The six-point gate

<details class="tldr">
<summary>TL;DR</summary>

Before handing off, check six things in frames from the real MP4: colours loaded, nobody frozen in a T-pose, camera distance, title position, subtitles clear of faces, and a live opening with a held ending. Report each as pass or fail with the frame you checked.

</details>

Every defect found in real renders was invisible in logs and obvious in three seconds of watching. The rulebook keeps a six-row table of them:

| # | Check | Fails when | Fix |
|---|---|---|---|
| 1 | Textures | Models look like flat white clay | Put `Textures/colormap.png` next to the GLBs |
| 2 | Poses | T-pose, or a body frozen mid-move | Give every visible actor a live clip |
| 3 | Camera | Lens inside a head, clipped elbows, hidden crowd | Wide two-shot at z 4.45 to 4.95; medium close-up at z 2.25 to 2.70; never closer than z 1.6 |
| 4 | Title | Under the phone's top bar, or a pill with a glowing dot | Centred two-line title at 290 to 310 px from the top, no pill |
| 5 | Subtitles | Covering eyes, the product or a poster | 44 px pill at 1310 to 1335 px from the top |
| 6 | Hook and ending | Black intro, slow open, rushed punchline | Live at 0:00, last frame held at least 2 seconds |

The build already enforces the subtitle and caption positions, the format and the actor heights. The other rows still need eyes. Fix every failure in one edit, then rebuild and render again. The handoff lists each row as pass or fail with the frame time checked, so the director can verify it in seconds.

## Changing the engine

<details class="tldr">
<summary>TL;DR</summary>

An engine change must leave the two finished reference videos identical. A script rebuilds both and compares them with their original renders. If a change is meant to alter them, the agent shows before and after frames and asks first.

</details>

When a script needs something new, such as a character handing an object to another, the agent adds it to the engine as a general feature: a field in the schema, a validation rule, a case in `engine/tools/check-errors.mjs`, and code in the runtime. Then it passes the engine gate.

```sh
engine/tools/prove.sh episodes/003-nyenggol videos/003-nyenggol-transport/build videos/003-nyenggol-transport/output/ep02-nyenggol-transport-v3-hook.mp4
engine/tools/prove.sh episodes/012-sinetron experiments/012-tonic-ad-C-sinetron/build episodes/012-sinetron/reference/tonic-C-v1.mp4
node engine/tools/check-errors.mjs
```

Pass means the pixel comparison passes, the 3D trace reports zero differences and every error case passes. Never loosen a threshold to make a check pass. A gate that is quietly weakened stops protecting the videos that already earned views.

## Drafting in parallel, and surviving dead agents

<details class="tldr">
<summary>TL;DR</summary>

When you are unsure which idea is funniest, build two or three rough versions at once in separate folders and pick by watching. Agents sometimes die from rate limits or outages, so every brief says to continue from what is already on disk.

</details>

**Parallel drafts.** When there are several story ideas, building rough versions side by side beats debating them. Each builder gets its own episode folder and the same shared brief: which files it may touch, which assets to copy, the script, the timing rules and the report it must return. Builders never touch each other's folders and never run git commands that change state. The lead agent commits once they finish. On 9 December 2026 three hair-tonic ads were built this way in one evening, and on 10 December three scalp-serum ads.

**Dead agents.** Agents stop for reasons outside the work: a Claude rate limit, a provider outage, or the parent thread being stopped by accident. All of these happened during the first two days of this pipeline. Because an episode is a file on disk, the replacement agent does not start over. Its brief says to look at what the stopped run left (a half-written episode, finished sound files, a stuck git lock) and to continue from there. Write every brief so that a fresh agent can pick it up halfway.

**Git.** Work on a branch, stage only the paths you changed, and never commit to or merge into `main` without the owner's go-ahead. Renders stay out of git, except each episode's proof reference. If `git push` fails with "could not read Username", run `gh auth setup-git` and retry.

## A brief to paste

<details class="tldr">
<summary>TL;DR</summary>

Start each new episode with a short brief that names the story, the episode folder, the closest example episode, the "subtitles first" rule, and the gate.

</details>

```text
Make episode <id> in ~/github/shorts/episodes/<id>/ on a branch, following AGENTS.md and
https://reports.monosodiums.com/faceless-affiliate/.
- Story: <paste the approved script, with what each body does in each beat>
- Start from: episodes/012-sinetron (room, ad) or episodes/003-nyenggol (train, POV hook)
- Subtitles and sound effects only. No paid voices until I approve the rough cut.
- Build, snapshot, render, and make a frame strip. Pass the six-point gate and report each row.
- If the engine cannot do a beat, tell me which one and the smallest engine feature that would.
- Touch only your episode folder. Do not commit.
```

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Run the loop once on a short new script, from text to MP4, and time each step.

</details>

1. Write a three-beat script for one room and two characters, with body directions for each beat. Paste it into the brief above.
2. Note the time each step takes: building, stills, rough render, tuning in the studio, final render and the gate.
3. Read the agent's gate report and check two of the rows yourself in the MP4. If they disagree, the gate report is the thing to fix first.
