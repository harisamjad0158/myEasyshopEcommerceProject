# Performance comparison

Measured with `scripts/quality/measure-performance.mjs` (Chrome's own performance entries, median of 3 loads, isolated or live container on the same PC). "Mobile" uses 4x CPU slowdown, 1.6 Mbit/s and 150 ms latency. Before = rc8, after = rc9.

| Page | FCP ms | LCP ms | CLS | TBT ms | JS kB |
|---|---|---|---|---|---|
| mobile / | 1232 → 1240 | 1232 → 1240 | 0 → 0 | 840 → 758 | 337 → 313 |
| mobile /shops/mobile-electronics | 1104 → 1112 | 1104 → 1112 | 0.002 → 0.002 | 567 → 653 | 349 → 327 |
| mobile /shops/shoes | 1052 → 1160 | 2104 → 1680 | 0 → 0 | 594 → 640 | 351 → 329 |
| mobile /login | 1036 → 1072 | 1036 → 1072 | 0.001 → 0.001 | 541 → 486 | 380 → 357 |
| mobile /products/[phone] | 1164 → 1164 | 1164 → 1164 | 0 → 0 | 759 → 555 | 349 → 329 |
| desktop / | 348 → 388 | 348 → 388 | 0 → 0 | 0 → 0 | 386 → 364 |
| desktop /shops/mobile-electronics | 360 → 356 | 524 → 512 | 0.004 → 0 | 0 → 0 | 401 → 379 |
| desktop /shops/shoes | 352 → 340 | 548 → 516 | 0 → 0 | 0 → 0 | 401 → 379 |
| desktop /login | 340 → 336 | 340 → 336 | 0 → 0 | 2 → 0 | 380 → 357 |
| desktop /products/[phone] | 328 → 352 | 328 → 352 | 0 → 0 | 0 → 0 | 399 → 379 |

- JavaScript is about 21-24 kB (6-7 %) smaller per page: English visitors no longer download the German dictionary, and the animation engine loads after the page.
- FCP, LCP and CLS were already good and stay good.
- Mobile blocking time (TBT) varies between runs by more than the difference between the versions (the first "before" run showed 889-1623 ms, a later one 541-840 ms). **No improvement is claimed.** The main cost is starting React and the shared components.
- Lighthouse is not installed, so there is **no Lighthouse score**. Interaction to Next Paint needs real visitors and was not measured.
