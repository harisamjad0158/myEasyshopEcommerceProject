#!/usr/bin/env node
// Draws original illustrations (WebP) for src/data/lifestyle/catalog.json.
// These are drawings by EasyShop, not manufacturer photos or cover art.
//
//   node scripts/catalog/generate-lifestyle-images.mjs

import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const outDir = path.join(root, 'public', 'lifestyle');

const mix = (hex, target, amount) => {
  const parse = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [a, b] = [parse(hex), parse(target)];
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * amount).toString(16).padStart(2, '0')).join('')}`;
};
const lighter = (hex, amount) => mix(hex, '#ffffff', amount);
const darker = (hex, amount) => mix(hex, '#000000', amount);
const isLight = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 165;
};
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const shadow = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.09}" fill="#1f2937" opacity=".16"/>`;
const wrap = (text, max) =>
  text.split(' ').reduce((lines, word) => {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} ${word}`.length <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
    return lines;
  }, []);
const textBlock = (text, { x, y, max, size, color, weight = 700, family = 'Segoe UI, Arial, sans-serif' }) =>
  wrap(text, max)
    .map((line, i) => `<text x="${x}" y="${y + i * size * 1.15}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="middle">${escape(line)}</text>`)
    .join('');

const sneakerSole = `<path d="M120 548 Q118 600 160 604 L640 604 Q694 600 690 548 Z" fill="#f3f4f6" stroke="#c9ced6" stroke-width="4"/><path d="M130 580 H686" stroke="#c9ced6" stroke-width="5"/>`;

const DRAW = {
  perfume: (c, p) => `${shadow(400, 690, 190)}
    <rect x="345" y="120" width="110" height="105" rx="12" fill="${isLight(c) ? '#c9a24a' : '#22252b'}"/><rect x="358" y="128" width="16" height="88" rx="8" fill="#fff" opacity=".35"/>
    <rect x="365" y="222" width="70" height="34" fill="#c8ccd3"/>
    <rect x="235" y="252" width="330" height="430" rx="34" fill="url(#body)" stroke="${darker(c, 0.25)}" stroke-width="4"/>
    <rect x="258" y="278" width="284" height="380" rx="20" fill="#fff" opacity=".16"/><rect x="262" y="284" width="26" height="366" rx="13" fill="#fff" opacity=".45"/>
    <rect x="296" y="400" width="208" height="150" rx="8" fill="#fff" opacity=".9"/>${textBlock(p.brand, { x: 400, y: wrap(p.brand, 12).length > 1 ? 462 : 486, max: 12, size: 32, color: '#1f2937' })}`,
  sneaker: (c) => `${shadow(405, 618, 300)}${sneakerSole}
    <path d="M122 550 Q108 470 128 382 Q170 352 232 372 Q282 414 352 392 L520 474 Q668 490 690 550 Z" fill="url(#body)" stroke="${darker(c, 0.25)}" stroke-width="4"/>
    <path d="M250 548 Q340 540 420 440 L470 464 Q400 552 330 550 Z" fill="${isLight(c) ? darker(c, 0.3) : '#fff'}" opacity=".85"/>
    <path d="M560 550 Q560 500 610 486 Q672 500 690 550 Z" fill="${darker(c, 0.18)}"/>
    <path d="M128 382 Q170 352 232 372 L222 410 Q176 392 132 416 Z" fill="${darker(c, 0.4)}"/>
    ${[0, 1, 2, 3].map((i) => `<path d="M${345 + i * 42} ${402 + i * 20} l34 -28" stroke="#fff" stroke-width="13" stroke-linecap="round"/><path d="M${345 + i * 42} ${402 + i * 20} l34 -28" stroke="${darker(c, 0.35)}" stroke-width="3" opacity=".5"/>`).join('')}`,
  loafer: (c) => `${shadow(405, 606, 300)}<path d="M120 560 H690 V590 H470 L455 600 H130 Z" fill="${darker(c, 0.6)}"/>
    <path d="M122 562 Q112 480 136 412 Q200 392 262 420 Q330 470 440 452 Q640 470 692 562 Z" fill="url(#body)" stroke="${darker(c, 0.35)}" stroke-width="4"/>
    <path d="M136 412 Q200 392 262 420 Q300 452 350 460 L330 482 Q230 470 140 450 Z" fill="${darker(c, 0.5)}"/>
    <path d="M400 456 Q440 500 430 560 L490 560 Q505 500 470 454 Z" fill="${darker(c, 0.22)}"/><path d="M520 490 Q620 500 660 548" stroke="${lighter(c, 0.35)}" stroke-width="7" fill="none" opacity=".6"/>`,
  boot: (c) => `${shadow(410, 690, 270)}<path d="M205 640 H672 V676 H560 V664 H330 V684 H205 Z" fill="${darker(c, 0.65)}"/>
    <path d="M210 642 L222 200 Q310 178 402 200 L412 440 Q440 500 560 512 Q664 530 672 642 Z" fill="url(#body)" stroke="${darker(c, 0.35)}" stroke-width="4"/>
    <path d="M206 172 Q312 140 418 172 Q430 224 412 246 Q312 218 214 246 Q196 220 206 172 Z" fill="#f4ede2" stroke="#d6cab8" stroke-width="4"/>
    ${[0, 1, 2, 3, 4].map((i) => `<path d="M${330} ${290 + i * 48} l92 -16" stroke="#e8dcc3" stroke-width="11" stroke-linecap="round"/><circle cx="330" cy="${290 + i * 48}" r="8" fill="#c9a24a"/>`).join('')}
    <path d="M560 512 Q664 530 672 642 H560 Q590 580 560 512 Z" fill="${darker(c, 0.2)}"/>`,
  sandal: (c) => `${shadow(405, 610, 300)}<path d="M112 540 Q250 500 400 540 Q560 578 694 540 Q706 590 660 598 H150 Q106 596 112 540 Z" fill="#c79b6b" stroke="#8c6640" stroke-width="4"/><path d="M112 540 Q250 500 400 540 Q560 578 694 540" stroke="#ecd0a8" stroke-width="12" fill="none"/>
    <path d="M440 548 Q470 408 585 420 Q664 440 670 546 L610 560 Q604 486 566 480 Q520 486 508 560 Z" fill="url(#body)" stroke="${darker(c, 0.3)}" stroke-width="4"/>
    <path d="M150 528 Q150 372 250 356 Q380 352 420 540 L368 532 Q340 420 256 414 Q206 420 206 520 Z" fill="url(#body)" stroke="${darker(c, 0.3)}" stroke-width="4"/>
    <rect x="236" y="342" width="56" height="78" rx="10" fill="none" stroke="#c9a24a" stroke-width="12"/>`,
  socks: (c) => {
    const sock = (x, y, col) => `<g transform="translate(${x} ${y})"><path d="M0 0 H130 V260 Q140 310 220 350 Q276 384 240 424 Q190 446 110 400 Q10 350 0 270 Z" fill="${col}" stroke="${darker(col, 0.28)}" stroke-width="4"/><rect x="-4" y="-4" width="138" height="58" rx="10" fill="${lighter(col, 0.55)}"/><path d="M0 84 H130 M0 108 H130" stroke="#fff" stroke-width="9" opacity=".85"/><path d="M196 338 Q276 384 240 424 Q210 436 176 428 Q220 390 196 338 Z" fill="${lighter(col, 0.45)}"/></g>`;
    return `${shadow(400, 650, 240)}${sock(330, 180, darker(c, 0.18))}${sock(200, 200, c)}`;
  },
  headband: (c) => `${shadow(400, 590, 260)}<path d="M150 400 A250 130 0 0 1 650 400 L650 470 A250 130 0 0 0 150 470 Z" fill="${darker(c, 0.4)}"/><path d="M150 400 A250 130 0 0 0 650 400 L650 480 A250 130 0 0 1 150 480 Z" fill="url(#body)" stroke="${darker(c, 0.28)}" stroke-width="4"/><path d="M152 430 A250 130 0 0 0 648 430" stroke="#fff" stroke-width="12" fill="none" opacity=".75"/>`,
  wristband: (c) => [[270, 0], [530, 40]].map(([x, y]) => `${shadow(x, 560 + y, 130)}<path d="M${x - 115} ${300 + y} V${520 + y} A115 42 0 0 0 ${x + 115} ${520 + y} V${300 + y} Z" fill="url(#body)" stroke="${darker(c, 0.28)}" stroke-width="4"/><ellipse cx="${x}" cy="${300 + y}" rx="115" ry="42" fill="${darker(c, 0.45)}" stroke="${lighter(c, 0.3)}" stroke-width="9"/><path d="M${x - 113} ${410 + y} A115 42 0 0 0 ${x + 113} ${410 + y}" stroke="#fff" stroke-width="16" fill="none" opacity=".85"/>`).join(''),
  jacket: (c, p, warm) => `${shadow(400, 706, 250)}
    <path d="M258 176 Q176 208 150 330 L108 610 L196 640 L250 420 Z" fill="${darker(c, 0.15)}" stroke="${darker(c, 0.45)}" stroke-width="4"/><path d="M542 176 Q624 208 650 330 L692 610 L604 640 L550 420 Z" fill="${darker(c, 0.15)}" stroke="${darker(c, 0.45)}" stroke-width="4"/>
    <path d="M258 176 L340 146 H460 L542 176 L566 690 H234 Z" fill="url(#body)" stroke="${darker(c, 0.45)}" stroke-width="4"/>
    ${warm
      ? '<path d="M310 126 Q400 96 490 126 Q540 170 520 236 Q470 262 400 330 Q330 262 280 236 Q260 170 310 126 Z" fill="#f1e6d3" stroke="#d3c2a5" stroke-width="5"/><path d="M340 150 Q400 134 460 150 L400 268 Z" fill="#cbb693"/><rect x="230" y="660" width="340" height="34" rx="14" fill="#f1e6d3"/>'
      : `<path d="M340 146 L400 290 L460 146 L520 190 L446 330 L400 290 L354 330 L280 190 Z" fill="${lighter(c, 0.14)}" stroke="${darker(c, 0.45)}" stroke-width="4"/>`}
    <path d="M400 ${warm ? 330 : 290} V690" stroke="#c4c9d1" stroke-width="9"/><path d="M400 ${warm ? 330 : 290} V690" stroke="#7b818c" stroke-width="3" stroke-dasharray="6 6"/>
    <path d="M272 520 l74 34 M528 520 l-74 34" stroke="#c4c9d1" stroke-width="8" stroke-linecap="round"/><path d="M286 250 Q276 420 262 640" stroke="${lighter(c, 0.4)}" stroke-width="8" fill="none" opacity=".45"/>`,
  winterjacket: (c, p) => DRAW.jacket(c, p, true),
  purse: (c) => `${shadow(400, 664, 250)}<path d="M270 330 Q280 130 400 130 Q520 130 530 330" fill="none" stroke="${darker(c, 0.35)}" stroke-width="22"/>
    <path d="M190 320 H610 L650 620 Q650 656 612 656 H188 Q150 656 150 620 Z" fill="url(#body)" stroke="${darker(c, 0.35)}" stroke-width="4"/><path d="M190 320 H610 L626 440 Q400 540 174 440 Z" fill="${darker(c, 0.16)}" stroke="${darker(c, 0.4)}" stroke-width="4"/>
    <rect x="368" y="456" width="64" height="58" rx="10" fill="#d5ad54" stroke="#9c7a30" stroke-width="4"/><path d="M178 470 L168 630 H632 L622 470" fill="none" stroke="${lighter(c, 0.45)}" stroke-width="4" stroke-dasharray="12 9" opacity=".8"/>`,
  wallet: (c) => `${shadow(400, 610, 270)}<rect x="230" y="226" width="380" height="80" rx="10" fill="#8fbf9a"/><rect x="260" y="246" width="330" height="80" rx="10" fill="#e7c56b"/>
    <rect x="150" y="280" width="500" height="320" rx="30" fill="url(#body)" stroke="${darker(c, 0.35)}" stroke-width="4"/><rect x="170" y="300" width="460" height="280" rx="20" fill="none" stroke="${lighter(c, 0.45)}" stroke-width="4" stroke-dasharray="12 9" opacity=".8"/>
    <path d="M650 390 H540 Q500 390 500 440 Q500 490 540 490 H650 Z" fill="${darker(c, 0.2)}" stroke="${darker(c, 0.4)}" stroke-width="4"/><circle cx="548" cy="440" r="17" fill="#d5ad54"/>`,
  belt: (c) => `${shadow(400, 620, 260)}<ellipse cx="400" cy="410" rx="240" ry="190" fill="none" stroke="${darker(c, 0.3)}" stroke-width="74"/><ellipse cx="400" cy="398" rx="240" ry="190" fill="none" stroke="url(#body)" stroke-width="64"/><ellipse cx="400" cy="398" rx="240" ry="190" fill="none" stroke="${lighter(c, 0.45)}" stroke-width="4" stroke-dasharray="12 9" opacity=".7"/>
    <rect x="322" y="530" width="156" height="120" rx="18" fill="none" stroke="#c3c8d0" stroke-width="22"/><path d="M400 590 H486" stroke="#9aa1ac" stroke-width="16" stroke-linecap="round"/>${[210, 250, 545, 585].map((x) => `<circle cx="${x}" cy="${x < 400 ? 528 - (250 - x) * 0.7 : 545 - (x - 545) * 0.7}" r="8" fill="${darker(c, 0.65)}"/>`).join('')}`,
  console5: () => `${shadow(400, 700, 170)}<path d="M330 150 Q400 130 470 150 L484 690 H316 Z" fill="#15171c"/><path d="M300 120 Q352 122 366 170 L372 690 H292 Q270 400 300 120 Z" fill="url(#body)" stroke="#c3c8d0" stroke-width="4"/><path d="M500 120 Q448 122 434 170 L428 690 H508 Q530 400 500 120 Z" fill="url(#body)" stroke="#c3c8d0" stroke-width="4"/><path d="M382 180 V660" stroke="#3b82f6" stroke-width="6" opacity=".9"/><rect x="394" y="520" width="14" height="110" rx="7" fill="#454b57"/>`,
  console4: (c) => `${shadow(400, 560, 290)}<path d="M120 400 L170 330 H690 L660 400 Z" fill="${lighter(c, 0.2)}"/><rect x="120" y="400" width="540" height="62" fill="url(#body)"/><rect x="120" y="470" width="540" height="62" fill="${darker(c, 0.2)}"/><path d="M660 400 L690 330 V464 L660 532 Z" fill="${darker(c, 0.45)}"/><rect x="170" y="426" width="250" height="9" rx="4" fill="#0b0c0f"/><circle cx="610" cy="430" r="8" fill="#3b82f6"/>`,
  xboxx: () => `${shadow(400, 700, 190)}<rect x="260" y="130" width="280" height="560" rx="16" fill="url(#body)" stroke="#000" stroke-width="4"/><ellipse cx="400" cy="156" rx="112" ry="14" fill="#2f8f3a" opacity=".85"/><circle cx="306" cy="190" r="14" fill="none" stroke="#e5e7eb" stroke-width="5"/><rect x="286" y="460" width="10" height="150" rx="5" fill="#454b57"/>`,
  xboxs: () => `${shadow(400, 610, 270)}<rect x="150" y="230" width="500" height="370" rx="18" fill="url(#body)" stroke="#c3c8d0" stroke-width="4"/><circle cx="350" cy="415" r="140" fill="#1d1f24"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="350" cy="415" r="${20 + i * 18}" fill="none" stroke="#4b515d" stroke-width="5" stroke-dasharray="7 8"/>`).join('')}<circle cx="600" cy="276" r="12" fill="none" stroke="#6b7280" stroke-width="5"/>`,
  controller: (c) => {
    const ink = isLight(c) ? '#30343c' : '#e5e7eb';
    return `${shadow(400, 640, 260)}<path d="M240 260 Q400 226 560 260 Q650 280 684 470 Q704 620 640 630 Q584 634 540 520 Q400 496 260 520 Q216 634 160 630 Q96 620 116 470 Q150 280 240 260 Z" fill="url(#body)" stroke="${darker(c, 0.3)}" stroke-width="4"/><rect x="310" y="270" width="180" height="100" rx="18" fill="${isLight(c) ? '#fff' : darker(c, 0.35)}" stroke="${darker(c, 0.3)}" stroke-width="3"/>
    <path d="M216 330 h28 v-28 h30 v28 h28 v30 h-28 v28 h-30 v-28 h-28 Z" fill="${ink}"/>${[[560, 302], [560, 372], [525, 337], [595, 337]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="none" stroke="${ink}" stroke-width="7"/>`).join('')}
    ${[318, 482].map((x) => `<circle cx="${x}" cy="440" r="46" fill="#15171c"/><circle cx="${x}" cy="434" r="34" fill="#363b45"/>`).join('')}`;
  },
  dock: (c, p) => `<g transform="translate(150 20) scale(.62)">${DRAW.controller(c, p)}</g>${shadow(400, 660, 230)}<path d="M220 440 H580 L620 650 H180 Z" fill="url(#body)" stroke="#aeb4be" stroke-width="4"/><rect x="250" y="462" width="300" height="70" rx="20" fill="#1d1f24"/><circle cx="400" cy="600" r="9" fill="#f59e0b"/>`,
  headset: (c) => `${shadow(400, 680, 220)}<path d="M190 440 Q180 150 400 146 Q620 150 610 440" fill="none" stroke="url(#body)" stroke-width="44"/><path d="M215 330 Q240 190 400 186 Q560 190 585 330" fill="none" stroke="${lighter(c, 0.35)}" stroke-width="12"/>${[[150, 1], [540, -1]].map(([x]) => `<rect x="${x}" y="400" width="110" height="210" rx="50" fill="url(#body)" stroke="${darker(c, 0.4)}" stroke-width="4"/>`).join('')}<rect x="240" y="418" width="44" height="174" rx="22" fill="#15171c"/><rect x="516" y="418" width="44" height="174" rx="22" fill="#15171c"/><path d="M200 600 Q230 676 340 660" fill="none" stroke="#30343c" stroke-width="12"/><rect x="330" y="640" width="60" height="32" rx="16" fill="#15171c"/>`,
  cover: (c, p, { band, bandColor, spine }) => `${shadow(410, 726, 200)}<rect x="216" y="90" width="378" height="626" rx="12" fill="${spine}"/><rect x="232" y="98" width="354" height="610" rx="6" fill="url(#cover)"/>
    <circle cx="500" cy="300" r="150" fill="#fff" opacity=".12"/><path d="M232 560 L360 420 L450 520 L520 450 L586 540 V708 H232 Z" fill="#000" opacity=".22"/>
    <rect x="232" y="98" width="354" height="62" rx="6" fill="${bandColor}"/>${textBlock(band, { x: 409, y: 141, max: 30, size: 32, color: '#fff' })}
    ${textBlock(p.title.replace(/ \([^()]*\)$/, ''), { x: 409, y: 290, max: 13, size: 46, color: '#fff', weight: 800 })}`,
  game: (c, p) => {
    const platform = /\(([^()]*)\)$/.exec(p.title)[1];
    return DRAW.cover(c, p, { band: platform.replace(' Series X/S', ''), bandColor: platform.startsWith('Xbox') ? '#2f7d32' : '#1f4fa8', spine: platform.startsWith('Xbox') ? '#7fc383' : '#8fb3e8' });
  },
  movie: (c, p) => DRAW.cover(c, p, { band: 'Blu-ray', bandColor: '#1d5fb0', spine: '#7fb0e6' }),
  novel: (c, p) => {
    const [, title, author] = /^(.*) \((.*)\)$/.exec(p.title);
    return `${shadow(410, 730, 210)}<path d="M590 110 L612 128 V722 H250 L232 700 Z" fill="#efe8d8" stroke="#cfc3a8" stroke-width="3"/><rect x="212" y="90" width="380" height="612" rx="8" fill="url(#cover)"/><rect x="212" y="90" width="26" height="612" fill="#000" opacity=".22"/><rect x="262" y="126" width="304" height="540" fill="none" stroke="#ead9a6" stroke-width="5"/>
    ${textBlock(title, { x: 414, y: 270, max: 12, size: 52, color: '#fbf3da', family: 'Georgia, serif' })}<path d="M344 520 H484" stroke="#ead9a6" stroke-width="5"/>${textBlock(author, { x: 414, y: 580, max: 16, size: 32, color: '#fbf3da', weight: 400, family: 'Georgia, serif' })}`;
  },
  magazine: (c, p) => {
    const title = p.title.replace(/ \(.*$/, '');
    const size = title.length > 12 ? 42 : title.length > 6 ? 60 : 92;
    return `${shadow(410, 728, 220)}<rect x="212" y="98" width="396" height="620" fill="#dfe2e7"/><rect x="200" y="88" width="396" height="620" fill="url(#cover)"/>${textBlock(title, { x: 398, y: title.length > 12 ? 146 : 176, max: 12, size, color: '#fff', weight: 800 })}
    <circle cx="398" cy="420" r="138" fill="#fff" opacity=".25"/><path d="M230 640 L340 450 L410 550 L470 470 L566 640 Z" fill="#fff" opacity=".4"/><rect x="230" y="656" width="150" height="12" fill="#fff" opacity=".8"/><rect x="230" y="678" width="100" height="12" fill="#fff" opacity=".6"/><rect x="490" y="646" width="80" height="44" fill="#fff"/>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${498 + i * 11}" y="652" width="${i % 2 ? 3 : 6}" height="32" fill="#111"/>`).join('')}`;
  },
  speakers: (c) => [250, 550].map((x) => `${shadow(x, 660, 115)}<rect x="${x - 105}" y="210" width="210" height="440" rx="34" fill="url(#body)" stroke="${darker(c, 0.3)}" stroke-width="4"/><circle cx="${x}" cy="500" r="80" fill="#15171c"/><circle cx="${x}" cy="500" r="56" fill="#363b45"/><circle cx="${x}" cy="500" r="20" fill="#15171c"/><circle cx="${x}" cy="320" r="44" fill="#15171c"/><circle cx="${x}" cy="320" r="22" fill="#454b57"/>`).join(''),
  portable: (c) => `${shadow(400, 560, 280)}<rect x="130" y="290" width="540" height="250" rx="120" fill="url(#body)" stroke="${darker(c, 0.35)}" stroke-width="4"/><g opacity=".35" fill="${darker(c, 0.6)}">${Array.from({ length: 90 }, (_, i) => `<circle cx="${215 + (i % 18) * 22}" cy="${345 + Math.floor(i / 18) * 34}" r="6"/>`).join('')}</g><circle cx="142" cy="415" r="78" fill="#1d1f24" opacity=".9"/><circle cx="142" cy="415" r="46" fill="#454b57"/><path d="M640 320 q70 -60 60 40" fill="none" stroke="#30343c" stroke-width="14"/><rect x="340" y="382" width="120" height="56" rx="8" fill="#fff" opacity=".92"/><path d="M372 410 h56" stroke="${c}" stroke-width="10"/>`,
  printer: (c) => `${shadow(400, 660, 290)}<path d="M250 130 H550 V330 H250 Z" fill="#fff" stroke="#cfd4dc" stroke-width="4"/><path d="M150 320 Q150 290 180 290 H620 Q650 290 650 320 V600 Q650 630 620 630 H180 Q150 630 150 600 Z" fill="url(#body)" stroke="${darker(c, 0.3)}" stroke-width="4"/><rect x="150" y="372" width="500" height="10" fill="${darker(c, 0.3)}" opacity=".5"/><rect x="200" y="402" width="160" height="66" rx="10" fill="#1d4f8f"/><circle cx="420" cy="434" r="14" fill="#22c55e"/><circle cx="470" cy="434" r="14" fill="#9aa1ac"/><rect x="220" y="510" width="360" height="26" rx="8" fill="#0f1115"/><path d="M250 524 H550 L580 690 H220 Z" fill="#fff" stroke="#cfd4dc" stroke-width="4"/><path d="M290 570 H510 M284 602 H480 M278 634 H520" stroke="#b8c0cc" stroke-width="9"/>`,
  scanner: (c) => `${shadow(400, 640, 300)}<path d="M160 330 L250 150 H690 L640 330 Z" fill="${lighter(c, 0.15)}" stroke="${darker(c, 0.4)}" stroke-width="4"/><path d="M130 580 L190 360 H650 L680 580 Z" fill="url(#body)" stroke="${darker(c, 0.4)}" stroke-width="4"/><path d="M190 556 L232 384 H610 L630 556 Z" fill="#cfe6f5"/><path d="M212 470 H620" stroke="#38bdf8" stroke-width="14"/><path d="M130 580 H680 V622 H130 Z" fill="${darker(c, 0.35)}"/>${[0, 1, 2, 3].map((i) => `<circle cx="${190 + i * 42}" cy="601" r="9" fill="#d1d5db"/>`).join('')}`,
  mouse: (c) => `${shadow(400, 690, 170)}<path d="M400 140 Q560 140 566 340 L574 510 Q570 680 400 684 Q236 680 232 510 L240 340 Q244 140 400 140 Z" fill="url(#body)" stroke="${darker(c, 0.4)}" stroke-width="4"/><path d="M400 142 V360 M240 372 Q400 330 566 372" stroke="${darker(c, 0.55)}" stroke-width="6" fill="none"/><rect x="376" y="196" width="48" height="110" rx="24" fill="#b9bec7"/><path d="M382 216 H418 M382 236 H418 M382 256 H418 M382 276 H418" stroke="#6b7280" stroke-width="5"/>`,
  keyboard: (c) => `${shadow(400, 570, 310)}<rect x="80" y="260" width="640" height="290" rx="34" fill="url(#body)" stroke="${darker(c, 0.4)}" stroke-width="4"/>${Array.from({ length: 44 }, (_, i) => `<rect x="${112 + (i % 11) * 53}" y="${288 + Math.floor(i / 11) * 48}" width="44" height="38" rx="12" fill="#f3f4f6"/>`).join('')}<rect x="112" y="484" width="96" height="38" rx="12" fill="#f3f4f6"/><rect x="220" y="484" width="306" height="38" rx="12" fill="#f3f4f6"/><rect x="538" y="484" width="148" height="38" rx="12" fill="#f3f4f6"/>`,
  webcam: (c) => `${shadow(400, 650, 180)}<rect x="130" y="270" width="540" height="160" rx="80" fill="url(#body)" stroke="#000" stroke-width="4"/><circle cx="400" cy="350" r="92" fill="#0f1115" stroke="#454b57" stroke-width="10"/><circle cx="400" cy="350" r="50" fill="#1f2a44"/><circle cx="382" cy="332" r="14" fill="#93a4c3"/><circle cx="250" cy="350" r="9" fill="#3b82f6"/><path d="M340 430 H460 L500 640 H300 Z" fill="${lighter(c, 0.15)}" stroke="#000" stroke-width="4"/>`,
  hub: (c) => `${shadow(420, 560, 270)}<path d="M200 420 Q90 420 100 260" fill="none" stroke="#454b57" stroke-width="20"/><rect x="76" y="180" width="50" height="90" rx="12" fill="#b9bec7"/><rect x="190" y="330" width="490" height="210" rx="28" fill="url(#body)" stroke="${darker(c, 0.35)}" stroke-width="4"/>${[230, 330].map((x) => `<rect x="${x}" y="420" width="80" height="42" rx="5" fill="#15171c"/><rect x="${x + 8}" y="440" width="64" height="14" fill="#3b82f6"/>`).join('')}<path d="M440 420 h84 v26 l-12 16 h-60 l-12 -16 Z" fill="#15171c"/><rect x="552" y="430" width="60" height="22" rx="11" fill="#15171c"/><rect x="628" y="430" width="34" height="22" rx="6" fill="#15171c"/>`,
  stand: (c) => `${shadow(410, 680, 270)}<path d="M200 660 H620 L580 610 H250 Z" fill="${darker(c, 0.2)}"/><path d="M360 630 L300 440 L350 420 L430 630 Z" fill="url(#body)" stroke="${darker(c, 0.4)}" stroke-width="4"/><path d="M160 470 L640 400 L650 430 L170 502 Z" fill="url(#body)" stroke="${darker(c, 0.4)}" stroke-width="4"/><path d="M176 462 L632 396 L590 130 L250 170 Z" fill="#30343c" stroke="#15171c" stroke-width="4"/><path d="M208 438 L604 382 L570 156 L270 190 Z" fill="#7fb0e6"/>`,
  powerbank: (c, p) => {
    const ink = isLight(c) ? '#30343c' : '#f3f4f6';
    return `${shadow(400, 700, 180)}<rect x="240" y="120" width="320" height="570" rx="46" fill="url(#body)" stroke="${darker(c, 0.35)}" stroke-width="4"/><circle cx="400" cy="340" r="98" fill="none" stroke="${ink}" stroke-width="7" opacity=".45"/>${textBlock(p.brand, { x: 400, y: 354, max: 20, size: 46, color: ink })}${textBlock(/([\d,]+ mAh)/.exec(p.title)[1], { x: 400, y: 540, max: 20, size: 34, color: ink, weight: 400 })}${[0, 1, 2, 3].map((i) => `<circle cx="${355 + i * 30}" cy="610" r="7" fill="${i < 3 ? '#38bdf8' : '#9aa1ac'}"/>`).join('')}<rect x="372" y="660" width="56" height="18" rx="9" fill="#15171c"/>`;
  },
  cable: (c, p) => {
    const lightning = /Lightning/.test(p.title);
    const typeA = /USB-A/.test(p.title);
    return `${shadow(400, 640, 240)}<path d="M210 250 Q210 430 330 470 Q560 540 560 380 Q540 250 400 270 Q240 310 270 470 Q300 610 470 590 Q600 570 600 420 V300" fill="none" stroke="${darker(c, 0.3)}" stroke-width="28"/><path d="M210 250 Q210 430 330 470 Q560 540 560 380 Q540 250 400 270 Q240 310 270 470 Q300 610 470 590 Q600 570 600 420 V300" fill="none" stroke="${c}" stroke-width="20"/>
    <rect x="176" y="170" width="68" height="110" rx="14" fill="url(#body)" stroke="${darker(c, 0.35)}" stroke-width="4"/>${typeA ? '<rect x="180" y="96" width="60" height="78" fill="#c3c8d0" stroke="#8b929d" stroke-width="4"/><rect x="190" y="118" width="14" height="18" fill="#454b57"/><rect x="216" y="118" width="14" height="18" fill="#454b57"/>' : '<rect x="184" y="116" width="52" height="58" rx="18" fill="#c3c8d0" stroke="#8b929d" stroke-width="4"/>'}
    <rect x="566" y="210" width="68" height="110" rx="14" fill="url(#body)" stroke="${darker(c, 0.35)}" stroke-width="4"/>${lightning ? '<rect x="582" y="160" width="36" height="54" rx="8" fill="#e5e7eb" stroke="#8b929d" stroke-width="4"/><path d="M590 174 h20 M590 184 h20 M590 194 h20" stroke="#c9a24a" stroke-width="4"/>' : '<rect x="574" y="156" width="52" height="58" rx="18" fill="#c3c8d0" stroke="#8b929d" stroke-width="4"/>'}`;
  },
};

export function drawProduct(product) {
  const { kind, color } = product.illustration;
  const draw = DRAW[kind];
  if (!draw) throw new Error(`${product.id}: unknown illustration ${kind}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800"><defs>
    <linearGradient id="body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lighter(color, 0.28)}"/><stop offset=".5" stop-color="${color}"/><stop offset="1" stop-color="${darker(color, 0.22)}"/></linearGradient>
    <linearGradient id="cover" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${darker(color, 0.12)}"/><stop offset="1" stop-color="${darker(color, 0.5)}"/></linearGradient>
  </defs>${draw(color, product)}</svg>`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { products } = JSON.parse(await readFile(path.join(root, 'src', 'data', 'lifestyle', 'catalog.json'), 'utf8'));
  await mkdir(outDir, { recursive: true });
  for (const product of products) {
    await sharp(Buffer.from(drawProduct(product))).webp({ quality: 88 }).toFile(path.join(outDir, `${product.id}.webp`));
  }
  console.log(`${products.length} illustrations written to public/lifestyle`);
}
