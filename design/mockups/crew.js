/* Draws the crew and their hearts. Reference only: port it to one React component per function.
   A member's place in the join order (0, 1, 2 ...) picks the shape and the color.
   10 shapes and 7 colors never line up twice before member 71, so 20 members are all different. */

const INK = "#1a1a1a";
const RED = "#ff3b45"; // hearts only
const TONGUE = "#ff7a6b";

const COLORS = [
  { body: "#ff5a36", lid: "#d63c1b" }, // tomato
  { body: "#3358ff", lid: "#2140cc", line: "#fff" }, // cobalt
  { body: "#ff8cc6", lid: "#e566a8" }, // pink
  { body: "#12a864", lid: "#0b854d" }, // green
  { body: "#ffffff", lid: "#cfd3d6", outline: true }, // white
  { body: "#1a1a1a", lid: "#4a4a4a", line: "#fff" }, // ink
  { body: "#c67a3a", lid: "#a05d25" }, // caramel
];

const round = (n) => Math.round(n * 10) / 10;

/* Polygon with rounded corners. */
function soft(points, r) {
  const n = points.length;
  let d = "";
  points.forEach((p, i) => {
    const a = points[(i + n - 1) % n];
    const b = points[(i + 1) % n];
    const toward = (q) => {
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const t = Math.min(r / len, 0.5);
      return [round(p[0] + (q[0] - p[0]) * t), round(p[1] + (q[1] - p[1]) * t)];
    };
    d += `${i ? "L" : "M"}${toward(a)}Q${p.map(round)} ${toward(b)}`;
  });
  return d + "Z";
}

function star(points, outer, inner, r, cy) {
  const list = [];
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 ? inner : outer;
    const a = (Math.PI * i) / points - Math.PI / 2;
    list.push([60 + radius * Math.cos(a), cy + radius * Math.sin(a)]);
  }
  return soft(list, r);
}

function petals(n, ring, r) {
  let d = "";
  for (let i = 0; i <= n; i++) {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2 - Math.PI / n;
    const p = `${round(60 + ring * Math.cos(a))} ${round(57 + ring * Math.sin(a))}`;
    d += i ? `A${r} ${r} 0 1 1 ${p}` : `M${p}`;
  }
  return d + "Z";
}

/* d: body. top: where a crown sits. fy: height of the face. hw: half the width at the arms. ay: height of the arms. s: face size.
   left: left edge, which touches the floor when the member lies down.
   cuts: where the first and second plaster go, as x, y and angle. */
const SHAPES = [
  { name: "bean", top: 8, left: 12, d: "M20 46C17 18 44 4 68 8c26 4 42 26 40 52-2 28-22 46-50 45C30 104 10 92 12 70c1-9 9-13 8-24Z", fy: 50, hw: 46, ay: 66, cuts: [[34, 22, -30], [88, 86, -24]] },
  { name: "square", top: 10, left: 12, d: "M24 13 95 9q10 0 11 10l2 73q0 12-12 12l-71 1q-12 0-12-11L12 25q0-12 12-12Z", fy: 50, hw: 46, ay: 66, cuts: [[31, 21, -28], [90, 86, -20]] },
  { name: "flower", top: 9, left: 9, d: petals(6, 30, 17.5), fy: 56, hw: 44, ay: 72, cuts: [[29, 34, -50], [86, 90, -30]] },
  { name: "star", top: 6, left: 8, d: star(5, 62, 34, 20, 64), fy: 64, hw: 30, ay: 82, s: 0.86, cuts: [[60, 20, 8], [80, 94, 24]] },
  { name: "rice ball", top: 16, left: 13, d: soft([[60, -6], [122, 105], [-2, 105]], 46), fy: 62, hw: 40, ay: 74, s: 0.92, cuts: [[60, 24, 6], [94, 92, 14]] },
  { name: "ball", top: 7, left: 11, d: "M60 7a49 49 0 1 1 0 98 49 49 0 0 1 0-98Z", fy: 50, hw: 46, ay: 68, cuts: [[34, 21, -34], [88, 84, -30]] },
  { name: "pill", top: 0, left: 26, d: "M60 0c20 0 34 14 34 34v37c0 20-14 34-34 34S26 91 26 71V34C26 14 40 0 60 0Z", fy: 40, hw: 33, ay: 66, s: 0.95, cuts: [[60, 11, 8], [72, 87, -18]] },
  { name: "burst", top: 0, left: 6, d: star(9, 58, 43, 13, 56), fy: 54, hw: 44, ay: 70, cuts: [[34, 23, -36], [86, 88, -26]] },
  { name: "cloud", top: 20, left: 10, d: "M32 105a24 24 0 0 1-10-45 25 25 0 0 1 24-38 27 27 0 0 1 46 12 25 25 0 0 1 9 28 23 23 0 0 1-9 43Z", fy: 60, hw: 46, ay: 80, cuts: [[60, 22, 8], [92, 90, -14]] },
  { name: "ghost", top: 8, left: 12, d: "M12 56a48 48 0 0 1 96 0v42q0 7-8 7t-12-7q-6-6-14 1-6 6-14 6t-14-6q-8-7-14-1-4 7-12 7t-8-7Z", fy: 48, hw: 46, ay: 66, cuts: [[34, 22, -34], [92, 82, -20]] },
];


const member = (place) => ({ shape: SHAPES[place % SHAPES.length], color: COLORS[place % COLORS.length] });

/* ---------- Face ---------- */

const L = { x: -14.5, y: -5, r: 15.5 };
const R = { x: 14.5, y: -7, r: 12.5 };

const eye = (e, px, py, pr) =>
  `<circle cx="${e.x}" cy="${e.y}" r="${e.r}" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` +
  `<circle cx="${e.x + px}" cy="${e.y + py}" r="${pr}" fill="${INK}"/>`;

/* An eyelid that covers the eye down to `drop` below its middle. */
function lid(e, drop, fill) {
  const r = e.r + 1.2;
  const w = round(Math.sqrt(r * r - drop * drop));
  const y = e.y + drop;
  return `<path d="M${e.x - w} ${y}A${r} ${r} 0 ${drop > 0 ? 1 : 0} 1 ${e.x + w} ${y}Z" fill="${fill}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
}

const cross = (x, y, r, c) =>
  `<path d="M${x - r} ${y - r}l${2 * r} ${2 * r}m0 ${-2 * r}l${-2 * r} ${2 * r}" stroke="${c}" stroke-width="6.5" stroke-linecap="round" fill="none"/>`;

function face(mood, place) {
  const { color } = member(place);
  const line = color.line || INK;
  const stroke = `fill="none" stroke="${line}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"`;
  switch (mood) {
    case "done":
    case "winner":
      return eye(L, 1, -4, 8) + eye(R, 0, -3, 6.5) +
        `<circle cx="-10.5" cy="-12" r="2.6" fill="#fff"/><circle cx="17" cy="-12.5" r="2.2" fill="#fff"/>` +
        `<path d="M-20 15H20C20 43.4-20 43.4-20 15Z" fill="${INK}" stroke="${line}" stroke-width="3.5" stroke-linejoin="round"/>` +
        `<path d="M-11 31.8Q0 22.4 11 31.8 0 39.8-11 31.8Z" fill="${TONGUE}"/>`;
    case "joined":
    case "hold":
      return eye(L, 2, 1, 7) + eye(R, 0, 1, 6) + `<path d="M-15 17Q0 33 15 15" ${stroke}/>`;
    case "waiting": // half the crew is sleepy, the other half looks away, so a group does not look copied
      return place % 2 === 0
        ? eye(L, 0, 8, 6) + eye(R, 0, 6, 5) + lid(L, 6, color.lid) + lid(R, 4, color.lid) +
            `<ellipse cx="2" cy="21" rx="5" ry="6" fill="${INK}" stroke="${line}" stroke-width="3"/>`
        : eye(L, 7, 4, 6.5) + eye(R, 5.5, 3, 5.5) + lid(L, -2, color.lid) + lid(R, -2, color.lid) +
            `<path d="M-10 21 12 17" ${stroke}/>`;
    case "last":
      return eye({ ...L, r: 17 }, 0, 1, 4) + eye({ ...R, r: 14 }, 0, 1, 3.5) +
        `<path d="M-17 22q5-8 10 0t10 0 10 0" ${stroke}/>`;
    case "out":
      return cross(-15, -5, 8, line) + cross(14, -7, 7, line) +
        `<path d="M-7 18V27q0 9 9 9t9-9V18Z" fill="${TONGUE}" stroke="${line}" stroke-width="3"/><path d="M-18 19q5-5 10 0t10 0 10 0 10 0" ${stroke}/>`;
  }
}

/* ---------- Body ---------- */

const limb = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;
const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="6.5" fill="${INK}"/>`;

function arms(mood, { hw, ay }) {
  const l = 60 - hw + 3;
  const r = 60 + hw - 3;
  const downL = limb(`M${l} ${ay}q-13 8-9 25`) + hand(l - 9, ay + 26);
  const downR = limb(`M${r} ${ay}q13 8 9 25`) + hand(r + 9, ay + 26);
  const upL = limb(`M${l} ${ay}Q${l - 20} ${ay - 12} ${l - 14} ${ay - 44}`) + hand(l - 14, ay - 46);
  const upR = limb(`M${r} ${ay}Q${r + 20} ${ay - 12} ${r + 14} ${ay - 44}`) + hand(r + 14, ay - 46);
  if (mood === "out") return upR;
  if (mood === "done" || mood === "winner" || mood === "hold") return upL + upR;
  if (mood === "joined") return downL + upR; // waving
  return downL + downR;
}

const shoe = (d) => `<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
const LEGS = limb("M46 98V130") + limb("M74 98V130") + shoe("M27 138c0-9 8-13 24-13v13ZM69 138v-13c16 0 24 4 24 13Z");
const FLAT_LEGS =
  limb("M46 96C46 112 36 116 34 130") + limb("M74 96C74 112 66 116 64 130") +
  shoe("M15 138c0-9 8-13 24-13v13ZM45 138c0-9 8-13 24-13v13Z");

/* One plaster for each lost life. */
const plaster = ([x, y, turn]) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="-14" y="-6" width="28" height="12" rx="6" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` +
  `<path d="M-4-6V6M4-6V6" stroke="${INK}" stroke-width="2"/></g>`;

const DROPS =
  `<path transform="translate(108 20)" d="M0-11C5-4 8 0 8 4A8 8 0 0 1-8 4C-8 0-5-4 0-11Z" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` +
  `<path transform="translate(7 34) scale(.75)" d="M0-11C5-4 8 0 8 4A8 8 0 0 1-8 4C-8 0-5-4 0-11Z" fill="#fff" stroke="${INK}" stroke-width="3"/>`;

const crown = ({ top }) =>
  `<path transform="translate(60 ${top + 7}) rotate(-6)" d="M-19 0-23-22-10-12 0-27 10-12 23-22 19 0Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;

/* mood: done, waiting, last, out, joined, winner. "hold" is joined with both arms up, under the invite sign.
   "spot" is the dotted place for someone who has not joined.
   lost: how many lives are gone. It adds plasters. */
function crew(place, mood, lost = 0) {
  const { shape, color } = member(place);
  const open = (box) => `<svg class="crew is-${mood}" viewBox="${box}" aria-hidden="true" focusable="false">`;
  if (mood === "spot") {
    return open("0 0 120 140") + `<path d="${shape.d}" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="9 8" stroke-linecap="round"/>` +
      `<path d="M46 108V136M74 108V136" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="1 9" stroke-linecap="round"/>` +
      `<path d="M47 45c0-19 27-18 27-2 0 11-13 11-13 23" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><circle cx="61" cy="81" r="6" fill="${INK}"/></svg>`;
  }
  const outline = color.outline ? ` stroke="${INK}" stroke-width="4"` : "";
  const figure =
    arms(mood, shape) + (mood === "out" ? `<g transform="translate(${Math.max(0, shape.left - 14)} 0)">${FLAT_LEGS}</g>` : LEGS) +
    `<path d="${shape.d}" fill="${color.body}"${outline}/>` +
    (mood === "out" ? "" : shape.cuts.slice(0, lost).map(plaster).join("")) +
    `<g transform="translate(60 ${shape.fy}) scale(${shape.s || 1})">${face(mood, place)}</g>` +
    (mood === "last" ? DROPS : "") + (mood === "winner" ? crown(shape) : "");
  // Someone who is out lies on their side, in a lower and wider picture.
  return mood === "out"
    ? open("-4 28 146 112") + `<g transform="translate(1 ${8 + shape.left}) rotate(-90 60 70)">${figure}</g></svg>`
    : open(mood === "winner" ? "0 -26 120 166" : "0 0 120 140") + `${figure}</svg>`;
}

/* ---------- Hearts ---------- */

const HEART = "M12 20.6C6.4 16.8 2 12.8 2 8.2 2 5 4.4 2.6 7.3 2.6c2 0 3.7 1 4.7 2.8 1-1.8 2.7-2.8 4.7-2.8C19.6 2.6 22 5 22 8.2c0 4.6-4.4 8.6-10 12.4Z";

const RED_HEART = `<path d="${HEART}" fill="${RED}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`;

const HEARTS = {
  full: RED_HEART + `<path d="M6 8.4c0-1.4.8-2.2 2-2.3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
  // The last one has eyes, like the crew.
  last: RED_HEART + `<circle cx="8" cy="9" r="3.9" fill="#fff"/><circle cx="16" cy="9" r="3.4" fill="#fff"/><circle cx="8.6" cy="9.6" r="1.9" fill="${INK}"/><circle cx="15.6" cy="9.4" r="1.7" fill="${INK}"/>`,
  lost: `<path d="${HEART}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
};

/* Three hearts. They empty from the right. */
const hearts = (left) =>
  [0, 1, 2].map((i) => `<svg viewBox="0 0 24 23" aria-hidden="true" focusable="false">${HEARTS[i >= left ? "lost" : left === 1 ? "last" : "full"]}</svg>`).join("");

/* ---------- Mockups only ---------- */

document.querySelectorAll("[data-crew]").forEach((el) => {
  el.innerHTML = crew(Number(el.dataset.crew), el.dataset.mood, Number(el.dataset.lost || 0));
});
document.querySelectorAll("[data-lives]").forEach((el) => {
  el.innerHTML = hearts(Number(el.dataset.lives));
});
