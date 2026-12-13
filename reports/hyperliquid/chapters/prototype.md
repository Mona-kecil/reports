---
summary: Build a read-only BTC, ETH and HYPE briefing from public data, test it on two very different mornings and decide whether to keep going.
---

Give someone a minute with your app. Close the screen and ask what changed on Hyperliquid since they last looked. If they can name one important change and explain how they know, you have a promising prototype. If they remember a confident prediction you never intended to make, you have a writing problem.

Set aside two weekends. Use the days between them to collect observations. The proposed schedule, thresholds and tests below are design choices you can change. The links point to what the exchange actually offers.

## Friday night on paper

<details class="tldr">
<summary>TL;DR</summary>

Pick three markets and sketch the same screen on a busy morning, a quiet morning and a morning with missing data. Ask a reader to tell the three apart.

</details>

Start with BTC, ETH and HYPE. Follow one market for each on Hyperliquid's main [perpetuals](../glossary/#perpetual) exchange. That restriction saves you from mixing the price of a contract with the price someone paid for the underlying asset elsewhere.

Draw one headline, a line for the comparison window and a way to inspect the evidence. Leave room for a data warning. Use the same layout for three fictional mornings.

- **A busy morning.** The number of outstanding bitcoin contracts grew by a third while the price rose half a percent. Tapping the headline shows both starting values, both ending values and the calculation.
- **A quiet morning.** All three markets reported throughout the night. No change met the reader's chosen thresholds. The screen names the last observation and says the watchlist was quiet.
- **A partial morning.** Bitcoin and ether came through. HYPE stopped updating at 3 am. The reader can still inspect the other two and see when HYPE was last observed.

Take the sketches to someone who checks prices before breakfast. Ask which one they would trust enough to close. If every version sends them to a second source, find out what they wanted to verify. That is the first evidence view to build.

Leave sign-in, wallet access, payments, orders and push notifications out of this experiment. A watchlist stored on the device is enough to learn whether the comparison window helps. Someone on a new phone gets the first-visit experience again. Make that trade explicit when you recruit testers.

## Weekend one, collect a trustworthy history

<details class="tldr">
<summary>TL;DR</summary>

Save a small set of public readings with the time and units attached. Check that you can still explain an old headline after the market changes.

</details>

[HyperCore](https://hyperliquid.gitbook.io/hyperliquid-docs/hypercore/overview) is the part of Hyperliquid that matches orders and keeps track of the funds backing positions. You can ask the exchange for public information without handling an order. Start with the [perpetuals information endpoint](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/info-endpoint/perpetuals). The request called `metaAndAssetCtxs` returns the market list and current readings including mark price, open interest and funding.

Try one scheduled request every five minutes for the prototype. Share the result across readers. Match markets to their entries in the metadata for that response, then store the three you follow by stable market identity. Reject an incomplete pairing. A market moving to another row should never silently turn an ether reading into a bitcoin reading.

Keep the first data model small.

| Field | Why keep it |
| --- | --- |
| Venue, market and symbol | Separate contracts that share a familiar ticker. |
| Observation time in UTC | Compare instants consistently across time zones. |
| Source time, when supplied | Detect a delayed reading even if the request just finished. |
| Mark price and quote unit | Identify which price the comparison used. |
| Open interest and unit | Separate changes in contract quantity from changes in price. |
| Funding rate and period | Compare payments over the same length of time. |
| Collection status | Distinguish missing readings from zero values. |

Keep a few original responses alongside the normalized rows during development. Replaying a saved response should produce the same values each time. Treat a duplicate as the same observation. Keep a later correction distinguishable from the original if it changes a published result.

A small local database is enough for this trial. A collector running on your laptop also sleeps when the laptop closes. If you want an uninterrupted overnight trial, run the collector somewhere that stays awake or use recorded examples for the gaps. Mark simulated data wherever it appears. A first morning with no history is a legitimate result.

Review the [request limits](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/rate-limits-and-user-limits) before adding more calls. The exchange assigns different costs to different requests. If you eventually need live updates, [WebSocket subscriptions](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/websocket/subscriptions) can deliver them. Follow the [reconnection guidance](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/websocket) and verify which gaps you can actually fill. Price history alone cannot reconstruct missing observations of open interest.

## Give the reader control of the clock

<details class="tldr">
<summary>TL;DR</summary>

Save the last briefing someone finished. Keep it available if the app reloads, a background tab wakes up or the network fails halfway through.

</details>

Suppose a reader finishes a briefing at 11 pm in Jakarta. Its newest complete observation was at 10:55 pm. The next comparison should start with the data the reader actually saw. Otherwise a move in those final five minutes could disappear from both reports.

One way to implement this is to keep a small record for each market. It contains the observation shown, the last time the reader acknowledged it and the identifier for that briefing. Acknowledgment could be a tap on “Caught up.” Test the extra tap. If it feels like unnecessary work, try saving progress when the final item comes into view and offer a way to reopen the previous briefing.

Work through four awkward cases before adding charts.

1. **First visit.** Offer a clearly labeled window such as the last eight hours if those observations exist. Otherwise show the current values and say when collection began.
2. **Background refresh.** A new observation arrives while the reader is halfway down the page. Keep the briefing stable. Offer the new interval when the reader is ready.
3. **One missing market.** Keep the previous starting point for that market. When it recovers, show its longer comparison window openly.
4. **A new watchlist entry.** Start its clock independently. Someone adding HYPE today has no previous HYPE briefing to compare with.

Save absolute times and format the start and end in the reader's time zone. Show dates when a range crosses midnight. Use the time a reading arrived only if you label it as such. A recent fetch can still return an old value.

## Weekend two, decide what makes the headline

<details class="tldr">
<summary>TL;DR</summary>

Calculate the change first. Choose what deserves attention next. Write only what the saved observations can support.

</details>

Begin with two measurements. Price change tells you how far the reference price moved. [Open interest](../glossary/#open-interest) tells you how much contract exposure remained open. For each, subtract the old value from the new value, then divide by the old value to get the relative change. If the old value is zero or missing, skip the percentage and show the available values.

Use a simple test to catch a misleading headline. In a fictional market, 100 BTC remain outstanding all night. The reference price rises from $60,000 to $66,000. Multiplying quantity by price gives $6 million at bedtime and $6.6 million at breakfast. The dollar value grew 10% while contract quantity stayed flat. A headline claiming that traders opened 10% more contracts would be wrong.

[Funding](https://hyperliquid.gitbook.io/hyperliquid-docs/trading/funding) needs different treatment. A change from negative to positive reverses who pays whom. Show both rates with their period and explain the change in direction. Avoid a relative percentage change across zero. Use historical payments and actual position sizes if you later want to calculate a person's cost.

For a first ranking rule, let testers choose how much price movement would catch their eye. Compare the absolute size of each move with its threshold. Give the largest crossing the headline. Show other crossings underneath. Keep incomplete coverage visible even if another market has a big move.

Once you have history, compare equivalent windows for each market. Eight hours overnight in Jakarta may have a different pattern from eight hours during the local afternoon. Keep the number of comparable windows visible. A week of readings gives you only a handful of comparable nights. Until you have enough history, show the raw change and let the reader judge how unusual it is.

Keep estimates separate from direct observations. Five-minute samples tell you the highest price you observed at those times. The true peak may have happened in between. Say “highest sampled price” or use a source that captures the full interval and label which price it tracks.

A language model is optional. Start with fixed sentences filled from tested calculations. If you later use a model to shorten them, compare every number, direction and time period with the source record. Leave an explanation of cause out unless you can back it up independently.

## Decide whether a third weekend is worth it

<details class="tldr">
<summary>TL;DR</summary>

Let readers use their usual apps as the comparison. Keep building if they understand the change faster, trust the evidence and come back on their own.

</details>

Use the [field guide](../apps/) to choose a comparison product each participant already understands. Save two equivalent examples so readers can try both experiences without simply memorizing the first answer. Alternate which app they see first.

After a minute, hide the screen. Ask what changed most, when the comparison began and what the data leaves uncertain. Let them reopen the app and find the evidence. Record their actual words alongside elapsed time. “Bitcoin went up a third” is an important failure if the increase was in open interest.

Offer another briefing the next morning. Track whether anyone returns without a reminder and which detail they check first. Ask what they stopped doing as a result. A person who skips three routine tabs has shown you a specific benefit. A person who keeps the tabs and uses your app only to check funding has suggested a smaller product.

Costs matter even for a read-only tool. A subscription for longer history or saved questions is one possible experiment after repeat use appears. [Hyperliquid builder codes](https://hyperliquid.gitbook.io/hyperliquid-docs/trading/builder-codes) apply to eligible orders routed with user approval. Reading a briefing generates no such fees. Adding trading would change both the permissions you need and the incentive behind a headline. A quiet morning should remain a successful outcome.

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Test the app with a false alarm, a missing reading and an interrupted visit. Each should leave the reader with a clear account of what happened.

</details>

1. In a new prototype, save the constant 100 BTC example in `fixtures/flat-quantity.json`. Write a test in `briefing.test.ts` that expects a 10% increase in dollar value and zero change in quantity. It should fail if the headline confuses the two.
2. In `fixtures/partial-night.json`, stop HYPE at 3 am and let the other two markets continue. Check that the app reports the gap and advances only the two complete markets when you finish reading.
3. In `study.csv`, add a row for each timed session and a column for the reader's explanation. Before writing another feature, find one misunderstanding you can reproduce. Change the wording or evidence view and repeat the task with a fresh example.
