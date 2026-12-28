import { trackRecorder } from "../core/index.js";
import "./chart.css";
const round = Math.round;
// Screen north is +Z. Positive X is the pilot's left when facing north.
export function rangeChart(panel, map) {
  const {
    bounds: b,
    layout: { runway: r, runways, circuit: c, pad, lane, roads },
    stations,
  } = map;
  const button = document.createElement("button");
  button.id = "rangeChart";
  button.type = "button";
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-label", "Test grounds map");
  const rect = (x0, x1, z0, z1) =>
    '<rect x="' +
    -x1 +
    '" y="' +
    -z1 +
    '" width="' +
    (x1 - x0) +
    '" height="' +
    (z1 - z0) +
    '"/>';
  const circle = (x, z, r) =>
    '<circle cx="' + -x + '" cy="' + -z + '" r="' + r + '"/>';
  const label = (x, z, caption) =>
    '<text x="' + -x + '" y="' + -z + '">' + caption + "</text>";
  const width = b.xmax - b.xmin,
    height = b.zmax - b.zmin;
  const full = [-b.xmax - 36, -b.zmax - 36, width + 72, height + 72].join(" ");
  const local = "-570 -780 1140 1368";
  const circuitWidth = c.radius * 2;
  const patterns = [];
  for (let i = 0; i < lane.end - lane.start; i += lane.spacing)
    patterns.push(
      rect(lane.x - 6, lane.x + 6, lane.start + i, lane.start + i + 3),
    );
  button.innerHTML = `
 <div class="mapTitle"><span>Test grounds</span><span>Shift + M · Close</span></div>
 <svg role="img" aria-label="Runways at Test Grounds and North Field, circuit, skid pad and suspension lane" viewBox="${full}">
   <defs>
     <pattern id="grid100" width="100" height="100" patternUnits="userSpaceOnUse">
       <path d="M100 0H0V100" fill="none" stroke="#92bbba" stroke-width="1.8" opacity=".34"/>
     </pattern>
     <pattern id="gridKm" width="1000" height="1000" patternUnits="userSpaceOnUse">
       <path d="M1000 0H0V1000" fill="none" stroke="#92bbba" stroke-width="14" opacity=".42"/>
     </pattern>
   </defs>
   <g class="mapGrid" fill="url(#grid100)" stroke="#ffb57d" stroke-width="3" stroke-dasharray="14 12">
   ${rect(b.xmin, b.xmax, b.zmin, b.zmax)}</g>
   <g fill="#a2b3ad">${roads.map((a) => rect(...a)).join("")}
     ${circle(pad.x, pad.z, pad.radius)}
     <rect x="${-c.x - c.radius}" y="${-c.end - c.radius}" width="${circuitWidth}" height="${c.end - c.start + circuitWidth}" rx="${c.radius}" fill="none" stroke="#a2b3ad" stroke-width="${c.width}"/>
   </g>
   <g fill="#ffd68d">${patterns.join("")}</g>
   <g fill="#eef4ec">${runways.map((s) => rect(s.x - s.width / 2, s.x + s.width / 2, s.start, s.end)).join("")}</g>
   <path d="M0 ${-b.zmax}V${-b.zmin}" stroke="#8fd0cc" stroke-width="3" stroke-dasharray="14 10"/>
   <path d="${runways.map((s) => "M" + -s.x + " " + -s.end + "V" + -s.start).join(" ")}" stroke="#223839" stroke-width="5" stroke-dasharray="13 10"/>
   <g fill="#ffb954" stroke="#182521" stroke-width="3">${stations.map((s) => circle(s.terminalX, s.z, 10)).join("")}</g>
   <g class="mapNotes flightNotes">
     ${label(-1160, (runways[1].start + runways[1].end) / 2, "North Field")}
     ${label(-1310, 110, "Test Grounds")}
     ${label(480, runways[1].start, "36")}${label(480, runways[1].end, "18")}
     ${label(480, r.start - 80, "36")}${label(480, r.end + 70, "18")}
     <path d="M-2780 1730v90h1000v-90 M2630 -5100v420m-120 -210 120 -210 120 210" stroke="#aec9be" fill="none" stroke-width="20"/>
     ${label(2280, -1590, "1 km")}${label(-2630, 4420, "N")}
   </g>
   <g class="mapNotes localNotes">
     ${label(0, r.end + 42, "18")}${label(0, r.start - 60, "36")}
     ${label(277, 105, "Skid pad")}${label(-320, 116, "Circuit")}
     ${label(308, 224, "Suspension")}
     ${label(250, 25, "Sawmill")}${label(271, 326, "Radio tower")}${label(-251, 359, "Harbor")}
     <path d="M-202 -97H-114 M260 -108H215 M-201 -216H-154 M-182 -19L-91 -41 M-196 -302L-90 -192 M207 -328L75 -158" stroke="#aec9be" fill="none" stroke-width="2.5"/>
     <path d="M-443 300V314H-343V300" stroke="#a9c8bd" stroke-width="4" fill="none"/>
     ${label(392, -280, "100 m")}${label(-432, 657, "N")}
     <path d="M432 -727l-14 40 14 -8 14 8Z" fill="#ecf1e8"/>
   </g>
   <g fill="none" stroke-linecap="round" stroke-linejoin="round">
     <polyline class="trackLine" stroke="#44f2dc" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
     <polyline class="projection" stroke="#ffd076" stroke-width="2" stroke-dasharray="4 5" vector-effect="non-scaling-stroke"/>
   </g>
   <path class="mapVehicle" d="M0 -23L16 18 0 11 -16 18Z" fill="#67ffe2" stroke="#102423" stroke-width="4"/>
 </svg>
 <div class="mapKey"><span>Track</span><span>Projected path</span></div>
 <div class="mapInfo"><span></span><span></span></div>
 <div class="trackInfo" hidden><span></span><span></span></div>`;
  panel.append(button);
  const svg = button.querySelector("svg"),
    vehicle = svg.querySelector(".mapVehicle");
  const title = button.querySelector(".mapTitle span");
  const [heading, readout] = button.querySelectorAll(".mapInfo span");
  const observe = trackRecorder();
  const track = svg.querySelector(".trackLine"),
    projection = svg.querySelector(".projection");
  const info = button.querySelector(".trackInfo");
  const points = (line) =>
    line.map((p) => (-p.x).toFixed(1) + "," + (-p.z).toFixed(1)).join(" ");
  let expanded = false;
  function toggle() {
    expanded = !expanded;
    button.setAttribute("aria-expanded", String(expanded));
    button.blur();
  }
  function draw({ actor, motion }, azimuth) {
    const { seated } = actor;
    const { x, z } = seated ? motion : actor;
    const yaw = seated ? actor.yaw : azimuth;
    const sample = observe(motion);
    if (sample) {
      const { trail, preview, radius, lateralG } = sample;
      track.setAttribute("points", points(trail));
      projection.setAttribute("points", points(preview));
      const outside = preview.some(
        (p) => p.x < b.xmin || p.x > b.xmax || p.z < b.zmin || p.z > b.zmax,
      );
      projection.setAttribute("stroke", outside ? "#ff7651" : "#ffd076");
      info.hidden = !seated || preview.length === 0;
      info.firstElementChild.textContent =
        radius < 1000
          ? "R " + (radius < 10 ? radius.toFixed(1) : round(radius)) + " m"
          : "Straight";
      info.lastElementChild.textContent = Math.abs(lateralG).toFixed(2) + " g";
    }
    const span = seated ? 240 + 720 * Math.min(1, motion.y / 10) : 480;
    const wide =
      expanded &&
      ((seated && motion.y > 1) || Math.abs(x) > 500 || z > 730 || z < -530);
    if (button.classList.contains("wide") !== wide) {
      button.classList.toggle("wide", wide);
      title.textContent = wide ? "Flight chart" : "Test grounds";
    }
    svg.setAttribute(
      "viewBox",
      expanded
        ? wide
          ? full
          : local
        : [-x - span / 2, -z - span / 2, span, span].join(" "),
    );
    vehicle.setAttribute(
      "transform",
      "translate(" +
        -x +
        " " +
        -z +
        ") rotate(" +
        (-yaw * 180) / Math.PI +
        ") scale(" +
        (expanded ? (wide ? width / 1140 : 1) : span / 570) +
        ")",
    );
    const degrees = ((round((-yaw * 180) / Math.PI) % 360) + 360) % 360;
    heading.textContent = String(degrees).padStart(3, "0") + "°";
    const margin = Math.min(b.xmax - x, x - b.xmin, b.zmax - z, z - b.zmin);
    const warning =
      margin < Math.max(80, seated ? Math.hypot(motion.vx, motion.vz) * 7 : 0);
    button.classList.toggle("edge", warning);
    button.classList.toggle("airborne", seated && motion.y > 0.3);
    readout.textContent = warning
      ? "Edge " + Math.max(0, round(margin)) + " m"
      : seated && motion.y > 0.3
        ? (motion.vy >= 0 ? "+" : "") + motion.vy.toFixed(1) + " m/s"
        : "N ↑";
  }
  return {
    toggle,
    draw,
    get expanded() {
      return expanded;
    },
  };
}
