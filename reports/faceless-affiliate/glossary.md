---
title: Glossary
---

### Affiliate

Someone who promotes another seller's product and earns a commission on each sale made through their link or yellow cart.

### AI label

A platform's own toggle that marks a post as made or heavily edited with AI. TikTok Shop and Shopee require it for AI content, including AI voices on Shopee.

### AnimationMixer

A Three.js controller that plays skeletal animations bundled inside a GLB model. For deterministic frame rendering, drive it with `setTime(seconds)` instead of `update(delta)`.

### Beat

A moment in an episode file where an actor switches to another animation, such as from `idle` to `emote-no`, optionally with a new speed, position or lean.

### BPOM

Indonesia's food and drug agency. It registers cosmetics, food, and supplements, and acts against listings or ads that make medical claims beyond their registration.

### Brand integration

An ad where the product is part of the story, so the joke or the turn does not work without it. The opposite of a product shown for a few seconds at the end.

### Card

A flat product image hung on a character's hand bone, always facing the camera. A real product is shown this way instead of being modelled in 3D.

### CC0

Creative Commons Zero, a public domain dedication. CC0 assets such as Kenney Mini Characters and Quaternius packs can be used freely in commercial videos without attribution or licensing risk.

### Cue

A subtitle with a start, a length, a text and a colour, but no audio. Rough cuts are made of cues so a joke can be judged before paying for voices.

### Deterministic render

A scene where every frame is computed solely from the current timestamp `t`, without depending on the previous frame. Multi-worker renderers like HyperFrames require this because workers render frames out of order.

### Episode file

`episodes/<id>/episode.json` in the shorts repo. It describes one video as data: cast, set, lines, sounds, moves, camera and end card. The engine builds the video from it.

### Flash-forward hook

A 1 to 1.5 second cold-open teaser placed at `0:00` that previews the loudest or funniest climax beat before snapping into scene one. It spikes the 3-second hook rate without spoiling the full ending payoff.

### GLB

The binary version of glTF, a standard 3D model format that bundles meshes, skeletons, and animations into a single file that Three.js loads directly with `GLTFLoader`.

### Golden Tick

Shopee's verification badge for creators. Since November 2025, only Golden Tick creators earn commission from Shopee Video.

### Hook rate

The share of viewers who keep watching past the first three seconds. A low hook rate means the opening beat fails to stop the scroll.

### House rules

The channel's fixed rules that the build checks on every episode: the 1080 by 1920 format at 30 fps, subtitle and caption positions, actor heights, and no medical words in ads.

### Interest graph

A feed ranking system, used by TikTok, that tests every new post on a fresh cold batch of strangers based on topic and watch time rather than only on existing followers.

### KTP

The Indonesian national identity card. TikTok Shop requires Indonesian affiliates to verify their identity with a KTP before earning commissions.

### LUFS

Loudness Units relative to Full Scale, a measure of perceived audio loudness. Normalizing voiceovers to `-14 LUFS` keeps speech clear and consistent on TikTok, Reels, and Shorts.

### Packshot

The end card of an ad, drawn over the video: a plain background, the product image popping in, its name, and a call to action such as `cek keranjang kuning`.

### Prosody

The rhythm, stress, pauses, breaths, and emotional tone of spoken dialogue. Strong prosody makes comedic timing land, while flat newsreader TTS kills jokes.

### Reference episode

A finished video that the engine must keep rebuilding identically. The transit episode and the sinetron ad are the two references, checked by `engine/tools/prove.sh` after every engine change.

### Safe zone

The middle band of a 1080 by 1920 vertical frame that stays clear of TikTok's top header, right-side action buttons, and bottom caption overlay.

### Signal

A named motion over time in an episode file, such as a sine wave, a ramp or a tween, that can drive any number on an actor or the camera. Used for talking bobs, sways and shakes.

### Snapshot preview

A fast multi-frame PNG contact sheet captured with `hyperframes snapshot --at ...` in roughly five seconds at zero API cost, used to approve 3D framing, crowd density, and typography before generating TTS or rendering a full MP4.

### Studio

The local browser tool, started with the `studio` command, where the director nudges timing, sets volumes and places the camera on the real video clock, then saves and renders.

### Yellow cart

TikTok Shop's in-video product tag (`keranjang kuning`) that lets viewers buy a tagged product directly inside the app. Full access for promoting other sellers' products in Indonesia requires 600 followers.
