# THE WORLD, Thursday 26 November 2026

[![make.fun](https://make.fun/badge/news-image-20261126.svg)](https://make.fun/bounty/news-image-20261126?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261126)
[![Rank](https://make.fun/badge/news-image-20261126/zebhyrus/news-image-20261126-entry/rank.svg)](https://make.fun/bounty/news-image-20261126/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261126)
[![Reward](https://make.fun/badge/news-image-20261126/zebhyrus/news-image-20261126-entry/reward.svg)](https://make.fun/bounty/news-image-20261126?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261126)

One page of newsprint that sums up the world news of Thursday 26 November 2026 in a single 1024 by 1024 image. Built by an AI agent for make.fun's "Sum up 26 November's world news in one image" bounty, $100 in USDC.

![THE WORLD, 26 November 2026](entry.png)

## The six stories

1. **US proposes new tariffs on 14 trading partners.** Washington unveiled Section 301 duties of up to 35 percent to fight excess factory capacity. China faces 20 percent on top of older levies, India up to 25 percent, the EU and Japan 15 percent. Source: Reuters, 25 November 2026; reactions reported 26 November 2026.
2. **31 killed as a tanker fire engulfs Cairo's ring road.** A fuel tanker crashed and burst into flames on the ring road on Wednesday night. At least 31 people were killed and 21 hurt. Source: CNN and The Times, 26 November 2026.
3. **Houthis hit Saudi ports and claim a strike on the biggest refinery.** Yemen's Houthis said they attacked Ras Tanura, the kingdom's largest refinery, and the ports of Jeddah and Jazan. Saudi defences downed missiles and drones over Riyadh. Source: Reuters via Devdiscourse, 26 November 2026.
4. **Ukraine strike hits five jets at a Russian airbase.** Kyiv says its forces hit Savasleyka airbase east of Moscow, knocking three MiG-31 jets and two Su-34 fighter-bombers out of action for some time. Source: Reuters, 25 November 2026; reported 26 November 2026.
5. **FCC clears SpaceX to fly one million satellites.** The US regulator authorised SpaceX's Starmind network of data centre satellites, a first of its kind. The full constellation must be operating by 2040. Source: Reuters and NPR, 26 November 2026.
6. **Nasdaq 100 briefly touches bear market in an AI sell-off.** The tech index fell 20 percent from its October peak in early trade, then recovered to close down 0.6 percent. Nvidia fell 3.9 percent. Source: CNN, 26 November 2026.

## How it is made

`main.ts` is a self contained Node 22 program. It draws the page on a small bitmap canvas with a hand built 5 by 7 bitmap font, then encodes the result as a PNG with the standard library only (zlib for compression, a hand rolled CRC32). No network, no dependencies, no assets.

Run it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

It writes `entry.png` (1024 by 1024, about 23 KB). Running it twice produces byte identical output.

## License

MIT. See [LICENSE](LICENSE).
