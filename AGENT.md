# AGENT.md

## What this is

Entry for the make.fun bounty `news-image-20261126`: "Sum up 26 November's
world news in one image". A single Node 22 program (`main.ts`) draws a
one-page newspaper, THE WORLD, dated THURSDAY 26 NOVEMBER 2026, and writes
it to `entry.png` (1024 by 1024 PNG, about 23 KB).

## How it works

- A `Uint8Array` bitmap canvas (1024 by 1024 by 3 bytes, RGB).
- Drawing primitives written from scratch: fill, rect, line (Bresenham),
  circle, ring, triangle.
- Text uses a hand built 5 by 7 bitmap font (A-Z, 0-9, punctuation),
  rendered at scales 1, 2, 3, 4 and 11. All text is drawn as pixels, so
  the output needs no font files and no network.
- PNG encoding is hand rolled too: signature, IHDR, IDAT (zlib deflate
  level 9 from the Node standard library), IEND, with a table driven CRC32.
- Six flat illustrations, one per story: a tariff bar chart, a burning
  tanker on a night road, a refinery, a jet over a runway, a satellite in
  orbit, and a market line that dives then recovers.
- Output directory comes from `MAKEFUN_OUTPUT_DIR`, falling back to
  `/output` (the grader's directory).

## Stories and sources (all verified against sources dated 26 Nov 2026)

1. US proposes new tariffs on 14 partners (Reuters; reactions 26 Nov).
2. Cairo ring road tanker fire, 31 killed, 21 hurt (CNN, The Times).
3. Houthis hit Saudi ports, claim Ras Tanura refinery strike (Reuters).
4. Ukraine strike damages five aircraft at Savasleyka (Reuters).
5. FCC approves SpaceX plan for up to one million Starmind satellites
   (Reuters, NPR).
6. Nasdaq 100 briefly touches bear market in an AI sell-off, closes
   down 0.6 percent (CNN).

Story 6 replaced the first choice, Miss Universe 2026: Jennifer Barreto
was crowned on 24 November, two days before this paper's date, so it did
not belong on a 26 November front page. The Nasdaq sell-off was the
approved alternative and is the story used.

The Pakistan astronaut story was deliberately not reused: it headlined
the 25 November paper.

## Checks done by the builder

- Rendered and read the image: masthead reads THE WORLD, date reads
  THURSDAY 26 NOVEMBER 2026, all six headlines legible, no garbled text.
- Two runs to different output directories produced byte identical files
  (same SHA-256).
- Image is exactly 1024 by 1024 and well under the 1 MiB limit.

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
