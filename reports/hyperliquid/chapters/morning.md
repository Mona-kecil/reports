---
summary: Follow a reader in Jakarta through a sample briefing, then see which parts Hyperliquid supplies and which decisions belong to the person building the app.
---

You check bitcoin at 11 pm in Jakarta. It trades near $70,000. At breakfast the price is $70,350. Your price alert never went off. Do you close the app?

Maybe. First you might like to know that the amount of bitcoin in open contracts grew by a third while you slept. A price chart alone would have given you very little reason to look.

## The first screen at breakfast

<details class="tldr">
<summary>TL;DR</summary>

Start the clock when the reader last checked. Give them the biggest change, show the numbers behind it, and let them get on with the day.

</details>

Here is a fictional morning on Hyperliquid, a venue where people trade assets and contracts tied to their prices. All the numbers in this example are invented. The first screen could read like this.

> **Since 11 pm yesterday · Jakarta · 8 hours**
>
> **Open bitcoin positions grew by a third. The price barely moved.**
>
> Open positions on Hyperliquid grew from 30,000 to 40,000 BTC. Bitcoin finished 0.5% higher. Traders betting on a rise now face a higher hourly cost to hold that position.
>
> **Ether** stayed within your usual range.
>
> **HYPE** last updated at 3 am. We can't compare it through breakfast.

That is the whole first screen. You can put your phone down. If the first sentence sounds surprising, tap it to inspect what the app counted.

| Bitcoin | 11 pm | 7 am |
| --- | ---: | ---: |
| Mark price | $70,000 | $70,350 |
| Open interest | 30,000 | 40,000 |
| Hourly rate | +0.001% | +0.008% |

The exchange calls the first number a [mark price](../glossary/#mark-price). It uses that price to value positions. The second row is [open interest](../glossary/#open-interest), the amount of contracts still open, measured here in BTC. Divide the increase of 10,000 BTC by the starting 30,000 to get one third. Divide the $350 price increase by $70,000 to get 0.5%.

The last row is the rate for a payment between traders. A [perpetual](../glossary/#perpetual) is a contract without an expiry date. Someone holding a long position gains when its price rises. Someone holding a short gains when it falls. Under [Hyperliquid's funding rules](https://hyperliquid.gitbook.io/hyperliquid-docs/trading/funding), a positive rate means longs pay shorts. Payments happen hourly. The two rates shown here describe two moments. You would need all the payments in between to calculate the cost of holding a position overnight.

Notice what the headline leaves open. Every new contract pairs a long with a short. The increase alone tells you neither which side will profit nor how much money either side borrowed. Someone might even be using the contract to offset risk on another exchange. A reader who comes away convinced that bitcoin is about to rise has learned something the numbers cannot support.

## The clock changes the story

<details class="tldr">
<summary>TL;DR</summary>

A daily percentage can include a move you already saw. A useful catch-up tells you what happened after you closed the app.

</details>

Imagine bitcoin rose from $65,000 to $70,000 before bed. The next morning a 24-hour report might still lead with the rally. You already watched it happen. A friend who last checked two days ago might be grateful for exactly that headline.

Now imagine the price fell sharply at 2 am and recovered by breakfast. The two prices in the table would look identical to the uneventful night. A useful briefing keeps the high and low during the interval alongside the change from start to finish. If the app missed the middle of the night, it has to say which parts it actually saw.

That makes curation a concrete engineering problem. Choose the reader's time window, decide which measurements deserve attention and set a standard of evidence for each sentence. Try three rules first.

1. **Start with the watchlist.** A reader who picked BTC, ETH and HYPE has already told you what to cover. A spectacular move in an unrelated token can wait.
2. **Compare like with like.** Compare an eight-hour move in ether with other eight-hour moves in ether. A move that feels ordinary for one asset might be exceptional for another.
3. **Allow an empty morning.** When the data is complete and nothing crosses the reader's threshold, say so. If the feed failed, name the missing market instead.

The third rule may be the most valuable. Think of the time someone spends opening five tabs to confirm that nothing needs attention. Can one sentence earn enough trust to replace that ritual?

## What Hyperliquid supplies

<details class="tldr">
<summary>TL;DR</summary>

Hyperliquid runs the market and shares observations about it. You choose the questions, keep enough history to answer them and explain the limits of each answer.

</details>

The starting point was [Bizyugo's post about Portals](https://x.com/bizyugo/status/2131415336016880032). It describes a division of work. Hyperliquid operates the order book and settlement infrastructure. A team building a consumer app decides which markets to feature and how people explore them.

Portals concerns [HIP-4 outcome markets](https://hyperliquid.gitbook.io/hyperliquid-docs/hyperliquid-improvement-proposals-hips/hip-4-outcome-markets). These contracts have a bounded payout and can express questions about future events. Imagine two markets asking whether a central bank will cut rates, one at the next meeting and one by December. A reader needs to see the deadline and the exact settlement rule before comparing the prices. Put those facts next to the question and you have already made an important design decision.

The same principle applies to a morning report on perpetuals. [HyperCore](https://hyperliquid.gitbook.io/hyperliquid-docs/hypercore/overview) handles matching orders and tracking the funds that back positions. Hyperliquid's [public information interface](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/info-endpoint/perpetuals) lets an app fetch prices, open interest and funding. Its [live feeds](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/websocket/subscriptions) can deliver changes as they happen.

None of those observations tells you when someone went to bed, which move they have already seen or whether a news story explains the change. You can start answering the first two questions with a watchlist and one saved timestamp. The last question might require reporting, independent sources and a decision to leave the cause open.

## Four products you could build

<details class="tldr">
<summary>TL;DR</summary>

Start with the question you would ask even on a day when you have no plans to trade. Each extra question adds work and a different way to get the answer wrong.

</details>

**A morning briefing.** What changed since my last visit? You need public observations, a comparison window and a way to show your work. You can hand a first version to someone who has never opened a trading account. This is the experiment I would run first.

**A public account tracker.** How did a group of large accounts change its positions? You need to decide which accounts qualify, when the group was chosen and how to treat members that leave. A public address can show part of someone's activity. It rarely tells you the purpose behind a trade. An address with impressive past results makes a tempting headline and a poor substitute for that context.

**A personal trading journal.** What happened to my returns after fees and funding? You need to reconstruct trades, separate transfers from gains and reconcile your answer with the account statement. A reader who learns that frequent small trades consume much of a month's gains has a reason to come back even after losing interest in everyone else's positions.

**An event reader.** What changed in expectations ahead of a decision? You need precise event wording, a resolution source and a sense of how easy it is to trade at the displayed price. A single old trade can give a surprisingly authoritative appearance to a market with little activity.

All four could share a design language. Their standards of proof differ enough to justify separate experiments. The [app guide](../apps/) pairs each question with a product you can study.

## What Pay teaches about trust

<details class="tldr">
<summary>TL;DR</summary>

A payment link and a market report both ask people to trust a short sentence. Work out exactly what the system can promise before deciding how few words to use.

</details>

[Pay](https://pay.monosodiums.com/) explores a similar design question from the other side of finance. A sender enters an amount of USDC, a [stablecoin](../glossary/#stablecoin) designed to track the dollar. The person receiving a link wants to know whether the money is theirs and how to use it. They might ultimately care about the amount that reaches an Indonesian bank account in rupiah.

Look at what the public contract can establish. [PayVault records a deposit](https://github.com/Mona-kecil/pay-contracts/blob/e865ec0309d9db012c8f213719a64fced838a353/src/Vault.sol#L191-L206) with a sender, amount, token, key, expiry and status. [A claim](https://github.com/Mona-kecil/pay-contracts/blob/e865ec0309d9db012c8f213719a64fced838a353/src/Vault.sol#L144-L163) checks the deposit is open, checks any expiry and verifies a signature covering the deposit and destination. [A refund](https://github.com/Mona-kecil/pay-contracts/blob/e865ec0309d9db012c8f213719a64fced838a353/src/Vault.sol#L165-L174) lets the original sender take back an open deposit. That last detail matters. A link with time left can already have been refunded.

The recipient needs the current status before acting. If the link contains everything needed to claim, forwarding it may also pass along that ability. A proposed embedded wallet unlocked with a passkey could spare a first-time recipient a separate wallet setup. It still leaves practical questions about a lost phone, a forwarded link and the cost of cashing out. Before attempting payroll, test whether a freelancer can explain each of those outcomes and verify the applicable payment rules in the target country.

A market reader faces a much smaller risk. It can begin without a wallet, a signature or any funds. The design lesson still travels. A payment screen should distinguish an open deposit from a completed transfer. A briefing should distinguish a quiet market from a broken feed. Both distinctions fit in a sentence once the system knows which is true.

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Give someone a minute with the sample. Ask what changed, what they still don't know and whether they would have opened another app.

</details>

1. Copy the fictional briefing into a new file called `morning.md`. Show just the first screen to someone who follows markets. After a minute, hide it. Ask which asset moved, which measurement changed most and which data was stale. Rewrite the headline if they remember a price surge.
2. In a second draft called `quiet.md`, give all three assets complete data and ordinary changes. Ask the reader when the app last checked and whether they feel finished. If they reach for a second app, ask what they expected to find there. That answer is a better feature request than a list of charts.
