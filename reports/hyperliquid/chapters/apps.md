---
summary: Use Hyperdash, CoinGlass, MarketReader and other products to study how a market app chooses, explains and supports a headline.
---

If you have fifteen minutes, open [Hyperdash Cohorts](https://hyperdash.com/explore/cohorts), [CoinGlass's Hyperliquid tracker](https://www.coinglass.com/hyperliquid) and [CoinMarketCap's bitcoin analysis](https://coinmarketcap.com/cmc-ai/bitcoin/price-analysis/). Give each five minutes. Try to write one sentence about bitcoin that a reader could verify tomorrow.

The three products give you different pieces of that sentence. Hyperdash helps you choose whose positions count. CoinGlass shows how much the counting method matters. CoinMarketCap turns a set of observations into a story. Your job is to see what survives the trip from data to headline.

## Start with the closest competitor

<details class="tldr">
<summary>TL;DR</summary>

Hyperdash already answers detailed questions about traders. See how quickly you can explain one change to a friend who missed the market overnight.

</details>

[Hyperdash](https://hyperdash.com/) is the first place I would spend real time. Its [market intelligence overview](https://hyperdash.com/products/explore/market-intelligence) describes completed trades, time held, funding paid and net profit or loss. Its [trader positioning page](https://hyperdash.com/products/explore/trader-positioning) shows how groups of traders differ in their exposure to a market.

Start on the [live groups page](https://hyperdash.com/explore/cohorts). A group formed by a rule is called a cohort. Look at accounts grouped by realized profit, the money made or lost on positions they have closed. Then look at accounts grouped by size. Ask whether the same label would describe both groups. A large account can have a poor record. A small one can have an excellent recent month.

Now try to answer a harder question. Did the profitable group change its mind about bitcoin overnight? To answer that well, you need the positions at both ends of the night. You also need to know whether the same addresses remained in the group.

Imagine ten accounts in a group. Six hold positions that gain if bitcoin rises. By breakfast two of those six have dropped out of the ranking. Two accounts betting on a fall have taken their places. The share betting on a rise drops from six in ten to four in ten. Nobody had to place a new trade for that to happen.

A product can handle this in two useful ways. Freeze group membership at bedtime to measure what those accounts did. Rebuild the ranking at breakfast to describe the current leaders. The first answers a question about behavior. The second answers one about membership. Look for where an app makes that choice visible.

Keep [HypurrScan](https://hypurrscan.io/) nearby as an explorer. Try following one public address from a summary to a specific event. Note which identifiers and timestamps you need to carry between tabs. If a reader has to copy an address, hunt for the right day and guess which action produced a claim, you have found a useful place for a direct evidence link.

## Change the way you count

<details class="tldr">
<summary>TL;DR</summary>

A few large positions can outweigh many small ones. Check whether a percentage describes people, accounts or dollars before you repeat it.

</details>

The [CoinGlass Hyperliquid Whale Tracker](https://www.coinglass.com/hyperliquid) brings together large positions, recent activity and a comparison with smaller accounts. Its labels distinguish counting by position value from counting by address. Look closely at the labels under the bars before comparing them.

Here is a small test case you can work through on paper. Nine accounts each hold a $1,000 long position in bitcoin. A tenth holds a $91,000 short. Consider only these ten accounts, which are a sample of the wider market.

| Question | Answer |
| --- | --- |
| How many accounts are long? | 9 of 10 |
| What share of the position value is long? | $9,000 of $100,000 |
| Which side has more dollars in this sample? | The short side |

The same group is 90% long by address count and 9% long by value. Both answers are correct. A headline such as “90% of traders are bullish” would add two assumptions. Each address would have to stand for a separate person, and each position would have to express that person's view of the price. Neither follows from the table.

Next open the [CoinGlass bitcoin liquidation heatmap](https://www.coinglass.com/LiquidationHeatMap/BTC). A liquidation is a forced reduction or closure when the funds backing a trade fall short. The heatmap estimates where positions might be liquidated if the market reaches a given price. A brighter patch can draw your eye before you read the legend.

Compare the wording you would use for that patch with the wording for a completed liquidation. One is conditional. The other happened. Try covering the chart and reading only the headline. If you can't tell which kind of statement it makes, add a verb such as “could” or “recorded” and test it again.

## Study how a number becomes a story

<details class="tldr">
<summary>TL;DR</summary>

Read a summary, then trace each sentence to a number or source. Pay particular attention to the first sentence that claims to know why something happened.

</details>

**[MarketReader](https://marketreader.com/)** is the most useful reference outside crypto. It describes a service for explaining price moves in US stocks and exchange-traded funds during the trading day. Look at how the product brings an individual asset, the wider market and news onto the same timeline. For Hyperliquid, a comparable question would be whether ether moved on its own or followed bitcoin and the rest of your watchlist.

**[CoinMarketCap AI](https://coinmarketcap.com/cmc-ai/bitcoin/price-analysis/)** puts a short answer above a deeper explanation. Read the short answer first. Write down the cause you think it proposes. Then open the [bitcoin news update](https://coinmarketcap.com/cmc-ai/bitcoin/latest-updates/) and compare the times of the events with the price move. A story published after the move might describe earlier events. Find the event time before you treat the article as an explanation.

**[CryptoPanic](https://cryptopanic.com/)** is a useful second tab for that exercise. It collects headlines from multiple outlets. Pick a busy story and count how many articles lead back to the same announcement. Five articles about one release give you five editorial choices and possibly only one original source. A briefing could link the original and collapse the repetition.

**[CoinStats' 24-hour report](https://coinstats.app/market-report/)** offers a different reading rhythm. It leads with market-wide figures and continues into individual assets, trading volume, winners and losers. Open it twice on the same day. Underline everything you had already learned on the first visit. Those repeated items show what a personal time window could remove. Also mark anything you were glad to see twice. A daily overview may give readers useful orientation even when nothing changed.

**[Alva](https://www.alva.xyz/)** starts with an idea someone wants to follow. Try describing a question you would want monitored for a week. For example, “Has interest in bitcoin contracts kept growing while the price stayed near Monday's level?” Then write the exact conditions that would produce a useful answer. See how much control you want over the definition of “near” before you trust a notification.

These products suggest three legitimate starting points for a reader. One person opens a familiar list of assets. Another opens a question saved yesterday. A third arrives because a specific market moved. Test which describes the people you can reach before building all three entry points.

For a separate design exercise, try [Apple Stocks](https://apps.apple.com/us/app/stocks/id1069512882) for the watchlist and [Linear](https://linear.app/) for moving between a list and its details. Pick an item halfway down the screen, open it and come back. Do you still know where you were? Try the same interaction with a headline and its evidence. A reader who loses their place every time they check a source may soon stop checking.

## When the reader wants to study their own history

<details class="tldr">
<summary>TL;DR</summary>

A journal earns trust when someone can trace a monthly result back to individual trades, transfers and costs.

</details>

[Coin Market Manager](https://coinmarketman.com/features/tracking-and-analytics/) describes an automated journal with trade history, performance by time, comparisons between long and short trades, fees and funding. Funding is a recurring payment between the two sides of a [perpetual contract](../glossary/#perpetual). It can be income or an expense.

Start with the question “Where did this month's gain go?” Sketch a statement that separates deposits, withdrawals, closed trades, changes in the value of open positions, fees and funding. Imagine a deposit halfway through the month. If that deposit makes the performance line jump as if someone had earned a return, the chart needs another measure.

The same team links to [HyperTracker](https://app.coinmarketman.com/hypertracker). Use it as a candidate for a second session. Check what is available with a public address and what requires an account. Record where the app asks for permission and what you get in exchange. Skip any step that asks for credentials or trading access during this study.

A personal journal could be a worthwhile second product. Watch for a specific sign during interviews. If people read the market summary, then immediately open their account history to see what the move cost them, the next question is already visible. Ask them to show you the first number they look for.

## A week of product research

<details class="tldr">
<summary>TL;DR</summary>

Give each app the same small task. Time how long it takes to reach an answer you can defend, and write down the one thing you still had to look up elsewhere.

</details>

This guide draws on public pages and product descriptions available on 13 December 2026. It does not rate the accuracy of proprietary data or features behind a login. The following schedule is a proposed study. No usability scores have been collected.

| Day | Task |
| --- | --- |
| 1 | Use Hyperdash to describe one group of bitcoin traders. |
| 2 | Count the same position two ways in CoinGlass. |
| 3 | Follow one market explanation back to the original news. |
| 4 | Read CoinStats twice and mark what repeated. |
| 5 | Write a monitoring question precise enough to test. |
| 6 | Reconstruct a fictional account statement after costs. |
| 7 | Repeat day one with a one-screen briefing of your own. |

Keep the questions consistent across the week. What changed while I was away? Which change was unusual? Whose positions moved? Did it affect something I follow? Which piece of evidence would make me change my mind?

For a fairer comparison, save the observation time and use the same asset and interval wherever possible. Live pages update while you read. If two screens disagree, check the exchange, clock, units and account group before you call either one wrong.

Count a task as complete when you can say the answer aloud and point to its evidence. Time spent checking a definition counts. Write down any useful hesitation. Someone pausing to check whether a number is an estimate may be making a better decision than someone who accepts a quick explanation uncritically.

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Keep the first research session small. One asset, one question and two screens are enough to expose a confusing label or a missing source.

</details>

1. Create `study.csv` with columns for product, asset, start time, end time, question, answer, seconds, taps, evidence link and remaining doubt. Fill one row each for Hyperdash and CoinGlass. Hand the rows to a friend. Can they tell how the accounts were counted without opening either app?
2. Create `brief.md` with a headline, two observations and one unanswered question drawn from the rows. Give a reader one minute with it. Ask them to explain the change and point to the evidence. If they can do both, try the [two-weekend prototype](../prototype/) with a second morning of data.
