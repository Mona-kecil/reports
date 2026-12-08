---
summary: Use Three.js as a fast stage and compositor for premade CC0 GLB assets inside HyperFrames, following strict rules for textures, normalization, deterministic animation, and framing.
---

Three.js is a great real-time stage and compositor, and a terrible character-sculpting tool for an AI coding agent. Hand-writing geometry math for faces, limbs, and bottles burns dozens of turns and breaks on every new topic. This chapter specifies the exact premade [GLB](../glossary/#glb) architecture and engineering rules that let an agent assemble and render a 26-second 3D video in under 40 seconds.

## The shared CC0 asset library

<details class="tldr">
<summary>TL;DR</summary>

Keep one shared folder of CC0 GLB models across all videos. Pair Kenney Mini Characters 2.0 for your animated cast with Quaternius interior packs for rooms and furniture so every episode shares one clean diorama style.

</details>

Mixing random models from Sketchfab produces clashing art styles, broken rigs, and licensing risks on commercial affiliate posts. Stick to two verified [CC0](../glossary/#cc0) families stored in a shared repo folder so every future episode reuses them cleanly.

```text
~/github/shorts/
  assets/
    glb/
      kenney_mini/
        Models/GLB format/
          character-female-d.glb    (blazer boss, 32 anims)
          character-male-a.glb      (glasses employee, 32 anims)
          item-luggage-upright.glb  (travel suitcase prop)
          aid-sunglasses.glb        (glasses prop)
          Textures/
            colormap.png            (REQUIRED alongside Kenney GLBs)
      Bookshelf.glb                 (Quaternius house_interior_pack)
      Table_RoundLarge.glb
      Chair_1.glb
      Houseplant_2.glb
      Light_Desk.glb
      Door_1.glb
      Bathroom_Sink.glb
      Bathroom_Mirror1.glb
      Enemy.glb                     (animated monster, 10 anims)
      Gem_Green.glb
      Star.glb
  videos/
    002-drama-bos-karyawan/
      build/
        index.html
        hyperframes.json
        package.json
        lib/                        (three.module.js r170 + addons)
        assets/
          glb/                      (copied episode GLBs + Textures/colormap.png)
          voice-gemini/             (48 kHz mono WAV clips + ding.wav)
      output/
        ep01-kenney-v2.mp4
```

**Kenney Mini Characters 2.0** (`kenney.nl/assets/mini-characters-1`) is the primary cast pack. It includes 43 smooth, toy-like models with **32 built-in skeletal animations** each, including `static`, `idle`, `walk`, `sprint`, `jump`, `crouch`, `sit`, `die`, `emote-yes`, `emote-no`, `interact-right`, `interact-left`, and `holding-right`. Note that `kenney.nl` blocks automated `curl` downloads, so the human downloads the zip once in a browser and unpacks it into `assets/glb/kenney_mini/`.

**Quaternius packs** (accessible as CC0 `.glb` files via the `trebeljahr/quaternius-showcase` GitHub tree) provide rooms, furniture, animals, and monsters (`house_interior_pack`, `animals_pack`, `platformer_game_pack`). Scale furniture slightly down to match Kenney Mini Characters (character height `1.02`, table `0.56`, chair `0.72`, door `1.68`, suitcase `0.62`) so the room reads as one cohesive miniature diorama.

## Five non-negotiable Three.js rules for agents

<details class="tldr">
<summary>TL;DR</summary>

Copy Kenney's Textures folder beside every GLB, normalize every model to a known height, drive animations deterministically with setTime, keep real products as clean cutouts, and pin matching Three.js addon versions.

</details>

Every visual bug we hit during live builds came from violating one of these five engineering rules.

1. **Always copy `Textures/colormap.png` with Kenney GLBs.** Kenney `.glb` files reference an external URI `Textures/colormap.png` instead of embedding the texture inside the binary. If you copy only the `.glb` files into `build/assets/glb/`, Three.js loads the meshes silently as flat white clay with zero error. Always copy the `Textures/` subfolder right next to the `.glb` files.
2. **Normalize every loaded GLB on import.** Different packs ship at wildly different scales (Quaternius models often have raw vertex bounds around `0.01` with a `100x` root transform, while Kenney models use meter-like units). Wrap every loaded scene in a helper (`wrapNormalized(obj, targetH)`) that calls `obj.updateMatrixWorld(true)`, computes `THREE.Box3().setFromObject(obj)`, scales uniformly to `targetH`, centers X and Z to zero, places feet at `y = 0`, and sets `castShadow = receiveShadow = true` and `frustumCulled = false` on every mesh.
3. **Compute every frame strictly from timestamp `t`.** HyperFrames renders 1080 by 1920 frames across multiple parallel workers out of order by dispatching `hf-seek` events with `e.detail.time`. Never call incremental `mixer.update(delta)` or mutate stateful physics variables across frames. On every `renderAt(t)`, activate the exact clip needed for that beat, stop inactive clips, and call `mixer.setTime(Math.max(0, localT))`. For one-shot clips like `Death` or `die`, set `clampWhenFinished = true` and clamp `localT` to `clip.duration - 0.02`.
4. **Match `GLTFLoader` and `SkeletonUtils` to your local `three.module.js` revision.** Check `REVISION` inside `build/lib/three.module.js` (currently `170`) and download matching addons (`loaders/GLTFLoader.js`, `utils/SkeletonUtils.js`, `utils/BufferGeometryUtils.js`) from `three@0.170.0`. Use `SkeletonUtils.clone(gltf.scene)` whenever spawning multiple animated copies of the same rigged model. If you ever pose a static rig manually, remember `GLTFLoader` strips dots from bone names via `PropertyBinding.sanitizeNodeName` (`UpperArm.L` becomes `UpperArmL`).
5. **Never model real affiliate products in Three.js.** For Phase 2 affiliate videos, modeling a shampoo bottle out of `LatheGeometry` looks fake and hurts buyer trust. Swipe to the clean white-background photo on the seller listing (usually image 2/5 without promo banners), remove the background, and composite the real product PNG cleanly in the final 3 seconds.

## Camera framing, safe zones, and subtitles

<details class="tldr">
<summary>TL;DR</summary>

Chunky mini characters need wider camera distances than tall skinny rigs. Keep cinema subtitles small in the lower-mid safe band, push notification banners to the top band, and always leave generous reading time on silent punchlines.

</details>

A vertical 1080 by 1920 TikTok canvas has narrow horizontal width and heavy UI chrome at the very top, right edge, and bottom 400 pixels. Follow these proven layout numbers:

- **Camera distances for height `1.02` Kenney characters (FOV 30 to 36).**
  - Wide two-shot (characters at `x = -0.56` and `x = +0.56`): camera at `z = 4.45` to `4.95`, `y = 1.20`. This keeps both characters and side props (such as a suitcase) inside the 9:16 frame without cropping elbows.
  - Medium close-up on one speaker: camera at `z = 2.25` to `2.70`, `y = 1.00`, aiming at the character's head/chest (`y = 0.56` to `0.60`). Going closer than `z = 1.6` shoves the lens inside chunky Kenney glasses.
  - Tight silent reaction shot: camera at `z = 1.72` to `2.08` with a quick push-in over 1.2 seconds.
  - Wall notice or poster punchline (`0.76` by `1.00` plane): camera at `z = 1.05` to `1.35` so text fills the lower half cleanly below top notification banners.
- **Subtitle placement.** Place compact cinema-style subtitles (`font-size: 44px`, dark translucent rounded pill) at `top: 1310px` to `1335px` with `68px` to `80px` side margins. That sits below characters' faces and safely above TikTok's bottom caption area.
- **Anti-slop POV title placement (no pills, no glowing dots).** Never place episode headers at `top: 120px` (hidden behind phone status bars and TikTok/Reels top navigation) and never wrap them in dark rounded pills with glowing colored dots or left-aligned color bars. Place clean, centered two-line native typography down in the safe upper-center eye line (`top: 290px` to `310px`): a crisp kicker (`40px`, `font-weight: 700`) over a bold headline (`86px`, `font-weight: 900`, tight `-0.03em` tracking, clean white halo shadow over bright cabin walls). Remove any redundant 3D wall signs behind hanging rails so nothing competes with the headline.
- **Ending reading pace.** Whenever the ending relies on on-screen visual elements (such as a wall note plus three sliding chat notifications), space chimes at least `0.85` to `0.90` seconds apart and hold the final frame for at least `2.0` full seconds before cutting to black.

## Prototyping 3D setups for free with `hyperframes snapshot`

<details class="tldr">
<summary>TL;DR</summary>

Before generating voices or rendering a full MP4, run `hyperframes snapshot --at ...` to capture a 4-frame contact sheet in five seconds at Rp0. Use it to verify camera distance, crowd contrast, and header clearance up front.

</details>

Waiting 40 seconds for a full render (or burning TTS quota) just to discover that a grab rail cuts across text or a crowd hides behind foreground shoulders slows iteration down. Build the silent 3D stage first, then grab one still per scene:

```bash
cd ~/github/shorts/videos/<slug>/build
npx --yes hyperframes@0.9.30 snapshot --at 1.2,5.6,9.8,17.9 --no-end -o ../output/preview
```

Inspect `../output/preview/contact-sheet.jpg` immediately. Once framing, color-coded rooms, crowd density, and clean centered typography look right, lock the audio and wire the final timestamps.

For multi-scene POV videos (such as four Jakarta transit cabins in `003-nyenggol-transport`), construct each color-coded cutaway cabin once inside `init()`, toggle visibility via `cabin.root.visible` inside `renderAt(t)`, and reuse the exact same scene code for a 1.5-second [flash-forward hook](../glossary/#flash-forward-hook) by remapping time at the top of `renderAt(rawT)` (`const isHook = rawT < 1.50; const t = isHook ? (18.25 + rawT) : (rawT - 1.50);`).

## Rendering fast with HyperFrames

<details class="tldr">
<summary>TL;DR</summary>

Register window.__hf.buildReady["three"] before the module script finishes loading assets, register window.__timelines["main"] for GSAP text animations, and render locally with npx hyperframes render.

</details>

HyperFrames starts capturing frames only after all promises in `window.__hf.buildReady` resolve. Always initialize the promise in `<head>`, `await Promise.all(...)` on all `loadGLB()` calls and `renderer.compileAsync(sc, camera)`, call `renderAt(0)`, and then call `window.__threeResolve()`.

```bash
cd ~/github/shorts/videos/<slug>/build
npx --yes hyperframes@0.9.30 render -o ../output/<episode>.mp4
```

On a standard Linux laptop with hardware GPU acceleration, a 26.5-second 1080 by 1920 30 fps composition renders in roughly 30 to 36 seconds across four workers.

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Copy the Episode 1 build folder for a new video, swap in two different Kenney Mini Characters, render a 10-second check, and confirm colors and animations load cleanly.

</details>

1. Duplicate `~/github/shorts/videos/002-drama-bos-karyawan/build/` to `~/github/shorts/videos/003-test/build/`.
2. Copy two new characters (for example `character-male-d.glb` and `character-female-b.glb`) from `~/github/shorts/assets/glb/kenney_mini/Models/GLB format/` into `build/assets/glb/`, and confirm `build/assets/glb/Textures/colormap.png` exists.
3. Update the two `loadGLB(...)` filenames in `build/index.html`, run `npx --yes hyperframes@0.9.30 render -o ../output/test.mp4`, and open the MP4 to verify full-color textures, clean framing, and smooth built-in animations.
