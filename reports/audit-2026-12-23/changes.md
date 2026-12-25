# Errors found and changes made

## At the start
The application was already running: HTTP 200 on the pages, API and health check; 0 type errors, 0 lint errors, 1059 of 1059 unit tests passing at the last run. There was no startup-blocking error.

## Problems found and fixed
| Problem | Fix |
|---|---|
| Product photos could not be enlarged | Full-screen viewer: buttons, wheel, click, pinch, drag, swipe, arrow keys, Escape; magnifier under the mouse on desktop |
| Branded products showed drawings | 13 products now use the manufacturer's official photo |
| No suggestions while searching | Up to six matching products below the search field |
| Security gaps | See security.md |
| English visitors downloaded the German dictionary | Sent only when German is chosen |
| Animations ignored the reduced-motion setting in script | `MotionConfig reducedMotion="user"`; the CSS already did |
| Integration test assumed a catalogue of at most 100 products | It now reads every page; the expected count is unchanged |

## Design
Cards tilt slightly and lift under the mouse, the hero pictures float, the best-seller section rises into view, and the cart number pops when it changes. All of it uses CSS transforms, so the layout does not move, and it is off with reduced motion. Three.js was not added: there are no real 3D product models, and a fake 360° view was ruled out.

The home page wording, the removed sections and the shop structure stay as the owner decided earlier.

## Product photos
`product-image-sources.csv` lists all 96 official photos with page, image address and date. Photos were rejected when they showed another model or edition: Logitech C920 and K380, GTA V, GTA VI, Crimson Desert, God of War Ragnarök, PlayStation 5 Digital. JBL, Chanel, YSL, Lancôme, Armani and Prada refuse automatic requests and were left alone; Xbox only offered 200-pixel pictures; the Anker, Epson, Boss and Calvin Klein pages were not found. Those products keep an illustration, and their description says so.
