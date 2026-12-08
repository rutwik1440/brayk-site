/*
 * Brayk's robot, drawn as SVG. This is the same drawing as the app's mascot
 * (app/src/main/java/com/brayk/app/ui/art/Mascot.kt), with the app's units (0 to 1) times 100.
 *
 * Use it in the page like this:  <span data-robot="happy"></span>
 * Moods: wave, happy, ok, worried, sleepy, sad, cheer, calm.
 */
(function () {
  "use strict";

  var C = {
    shellTop: "#FFFFFF", shellBottom: "#D3C9FA", outline: "#2B1B63",
    trim: "#8B5CF6", trimLight: "#B9A2FF", trimDark: "#5B21B6",
    screenTop: "#231A55", screenBottom: "#0B0822", face: "#67E8F9",
    cheek: "#F9A8D4", star: "#FDE68A", sky: "#7DD3FC"
  };

  // The antenna light: green while the day goes well, orange near the target, red over it.
  var LIGHT = { worried: "#FB923C", sad: "#F87171", sleepy: "#8B7FD6", calm: "#5EEAD4" };
  function light(mood) { return LIGHT[mood] || "#4ADE80"; }

  var counter = 0;
  var LINE = 1.6;

  function draw(mood) {
    mood = (mood || "happy").toLowerCase();
    var id = "rb" + (++counter);
    var out = [];
    var g = function (name) { return "url(#" + id + name + ")"; };

    // Gradients, shared by the parts of this one robot.
    out.push(
      "<defs>",
      '<linearGradient id="' + id + 'shell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + C.shellTop + '"/><stop offset="1" stop-color="' + C.shellBottom + '"/></linearGradient>',
      '<linearGradient id="' + id + 'trim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + C.trimLight + '"/><stop offset="1" stop-color="' + C.trimDark + '"/></linearGradient>',
      '<linearGradient id="' + id + 'shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0.55" stop-color="' + C.outline + '" stop-opacity="0"/><stop offset="1" stop-color="' + C.outline + '" stop-opacity="0.14"/></linearGradient>',
      '<linearGradient id="' + id + 'screen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + C.screenTop + '"/><stop offset="1" stop-color="' + C.screenBottom + '"/></linearGradient>',
      '<radialGradient id="' + id + 'hand" cx="0.3" cy="0.3" r="0.8"><stop offset="0" stop-color="' + C.trimLight + '"/><stop offset="1" stop-color="' + C.trimDark + '"/></radialGradient>',
      '<radialGradient id="' + id + 'glow"><stop offset="0" stop-color="' + light(mood) + '" stop-opacity="0.6"/><stop offset="1" stop-color="' + light(mood) + '" stop-opacity="0"/></radialGradient>',
      '<radialGradient id="' + id + 'bulb" cx="0.33" cy="0.33" r="0.65"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="' + light(mood) + '"/></radialGradient>',
      '<clipPath id="' + id + 'clip"><rect x="21.5" y="23.5" width="57" height="29" rx="10"/></clipPath>',
      "</defs>"
    );

    // A soft shadow on the ground.
    out.push('<ellipse cx="50" cy="94" rx="23" ry="2.5" fill="#000" fill-opacity="0.22"/>');

    // Arms first, so the body covers the shoulders.
    var hands = handsFor(mood);
    out.push(arm(34, 69, hands[0][0], hands[0][1], g), arm(66, 69, hands[1][0], hands[1][1], g));

    // Feet, neck and body.
    out.push(
      part(34, 85, 46, 94, 3.5, g("trim")),
      part(54, 85, 66, 94, 3.5, g("trim")),
      part(44, 57, 56, 65, 2, g("trim")),
      part(31, 62, 69, 89, 11, g("shell"), g("shade"))
    );

    // The shield badge on the chest, with a tick.
    out.push(
      '<path d="M50 68.5C53 70 55 70.5 57 70.5C57 76.5 54.5 79.5 50 81.5C45.5 79.5 43 76.5 43 70.5C45 70.5 47 70 50 68.5Z" fill="' + g("trim") + '" stroke="' + C.outline + '" stroke-width="' + LINE * 0.8 + '" stroke-linejoin="round"/>',
      '<path d="M47.2 74.8L49.4 77L53 72.8" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>'
    );

    // Ears.
    [13.5, 86.5].forEach(function (x) {
      out.push(
        '<circle cx="' + x + '" cy="38" r="5.5" fill="' + g("trim") + '" stroke="' + C.outline + '" stroke-width="' + LINE + '"/>',
        '<circle cx="' + x + '" cy="38" r="2" fill="' + C.trimLight + '"/>'
      );
    });

    // Antenna, its light glowing in the mood's colour (no glow when sleepy).
    out.push('<line x1="50" y1="17" x2="50" y2="9.5" stroke="' + C.outline + '" stroke-width="2" stroke-linecap="round"/>');
    out.push(part(45.5, 13, 54.5, 18, 2, g("trim")));
    if (mood !== "sleepy") out.push('<circle class="robot-glow" cx="50" cy="7.5" r="10.4" fill="' + g("glow") + '"/>');
    out.push('<circle cx="50" cy="7.5" r="4" fill="' + g("bulb") + '" stroke="' + C.outline + '" stroke-width="' + LINE + '"/>');

    // Head.
    out.push(part(14, 16, 86, 60, 17, g("shell"), g("shade")));

    // The face screen, with a soft reflection across it.
    var dim = mood === "sleepy";
    out.push(
      '<rect x="21.5" y="23.5" width="57" height="29" rx="10" fill="' + g("screen") + '"/>',
      '<path d="M31 23.5L42 23.5L30 52.5L19 52.5Z" fill="#fff" fill-opacity="' + (dim ? 0.03 : 0.07) + '" clip-path="url(#' + id + 'clip)"/>',
      '<rect x="21.5" y="23.5" width="57" height="29" rx="10" fill="none" stroke="#4C3D99" stroke-width="1.2"/>'
    );

    out.push('<g class="robot-face">' + face(mood) + "</g>");
    out.push(extras(mood));

    return '<svg class="robot" viewBox="0 0 100 100" overflow="visible" aria-hidden="true" focusable="false">' + out.join("") + "</svg>";
  }

  function handsFor(mood) {
    var down = [[22, 81], [78, 81]];
    if (mood === "wave") return [down[0], [90, 47]];
    if (mood === "cheer") return [[10, 47], [90, 47]];
    if (mood === "sad" || mood === "sleepy") return [[26, 86], [74, 86]];
    return down;
  }

  function part(l, t, r, b, radius, fill, shade) {
    var box = 'x="' + l + '" y="' + t + '" width="' + (r - l) + '" height="' + (b - t) + '" rx="' + radius + '"';
    var s = "<rect " + box + ' fill="' + fill + '"/>';
    if (shade) s += "<rect " + box + ' fill="' + shade + '"/>';
    return s + "<rect " + box + ' fill="none" stroke="' + C.outline + '" stroke-width="' + LINE + '"/>';
  }

  function arm(sx, sy, hx, hy, g) {
    var line = 'x1="' + sx + '" y1="' + sy + '" x2="' + hx + '" y2="' + hy + '" stroke-linecap="round"';
    return "<line " + line + ' stroke="' + C.outline + '" stroke-width="' + (7 + LINE * 2) + '"/>' +
      "<line " + line + ' stroke="' + C.shellBottom + '" stroke-width="7"/>' +
      '<circle cx="' + hx + '" cy="' + hy + '" r="4.7" fill="' + g("hand") + '" stroke="' + C.outline + '" stroke-width="' + LINE + '"/>';
  }

  // ------------------------------------------------------------------ the face

  function glowPath(d, color, width, opacity) {
    width = width || 2;
    opacity = opacity == null ? 1 : opacity;
    var common = 'd="' + d + '" fill="none" stroke="' + color + '" stroke-linecap="round" stroke-linejoin="round"';
    return "<path " + common + ' stroke-width="' + width * 2.6 + '" stroke-opacity="' + 0.25 * opacity + '"/>' +
      "<path " + common + ' stroke-width="' + width + '" stroke-opacity="' + opacity + '"/>';
  }

  function pillEye(x, y, color, opacity, w, h) {
    w = w || 5; h = h || 7.5;
    var pad = 1.8;
    return '<rect x="' + (x - w / 2 - pad) + '" y="' + (y - h / 2 - pad) + '" width="' + (w + pad * 2) + '" height="' + (h + pad * 2) + '" rx="' + (w / 2 + pad) + '" fill="' + color + '" fill-opacity="' + 0.22 * opacity + '"/>' +
      '<rect x="' + (x - w / 2) + '" y="' + (y - h / 2) + '" width="' + w + '" height="' + h + '" rx="' + w / 2 + '" fill="' + color + '" fill-opacity="' + opacity + '"/>' +
      '<circle cx="' + (x - w * 0.15) + '" cy="' + (y - h * 0.22) + '" r="1.1" fill="#fff" fill-opacity="0.9"/>';
  }

  function arcEye(x, y, up, color, opacity, width, depth) {
    width = width || 7; depth = depth || 3.5;
    var h = width / 2;
    var d = up
      ? "M" + (x - h) + " " + (y + depth / 2) + "Q" + x + " " + (y - depth * 1.5) + " " + (x + h) + " " + (y + depth / 2)
      : "M" + (x - h) + " " + (y - depth / 2) + "Q" + x + " " + (y + depth * 1.5) + " " + (x + h) + " " + (y - depth / 2);
    return glowPath(d, color, 2.2, opacity);
  }

  function curve(x, y, width, depth, color, opacity) {
    return glowPath("M" + (x - width / 2) + " " + y + "Q" + x + " " + (y + depth * 2) + " " + (x + width / 2) + " " + y, color, 2, opacity);
  }

  function openMouth(y, width, depth, color) {
    var d = "M" + (50 - width / 2) + " " + y + "L" + (50 + width / 2) + " " + y + "Q50 " + (y + depth * 2.4) + " " + (50 - width / 2) + " " + y + "Z";
    return glowPath(d, color, 1.2) + '<path d="' + d + '" fill="' + color + '"/>';
  }

  function cheeks(alpha) {
    alpha = alpha == null ? 0.55 : alpha;
    return '<circle cx="31" cy="43" r="2.2" fill="' + C.cheek + '" fill-opacity="' + alpha + '"/>' +
      '<circle cx="69" cy="43" r="2.2" fill="' + C.cheek + '" fill-opacity="' + alpha + '"/>';
  }

  function teardrop(x, y, r) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + C.sky + '"/>' +
      '<path d="M' + (x - r * 0.9) + " " + (y - r * 0.36) + "L" + (x + r * 0.9) + " " + (y - r * 0.36) + "L" + x + " " + (y - r * 2.7) + 'Z" fill="' + C.sky + '"/>';
  }

  function face(mood) {
    var f = C.face, o = mood === "sleepy" ? 0.6 : 1;
    var eyeY = 36.5, L = 40.5, R = 59.5, m = 45;
    switch (mood) {
      case "wave":
        return pillEye(L, eyeY, f, o) + pillEye(R, eyeY, f, o) + openMouth(m, 10, 3.5, f) + cheeks();
      case "ok":
        return pillEye(L, eyeY, f, o) + pillEye(R, eyeY, f, o) + curve(50, m, 8, 2.5, f, o);
      case "worried":
        return pillEye(L + 1.2, eyeY + 0.5, f, o, 5, 6.5) + pillEye(R + 1.2, eyeY + 0.5, f, o, 5, 6.5) +
          glowPath("M36 30.5L44 28.5", f) + glowPath("M64 30.5L56 28.5", f) +
          glowPath("M44 " + (m + 1) + "Q47 " + (m - 1.2) + " 50 " + (m + 1) + "Q53 " + (m + 3.2) + " 56 " + (m + 1), f);
      case "sleepy":
        return arcEye(L, eyeY + 1, false, f, o, 7, 1.4) + arcEye(R, eyeY + 1, false, f, o, 7, 1.4) +
          '<circle cx="50" cy="' + (m + 1) + '" r="1.7" fill="none" stroke="' + f + '" stroke-opacity="' + o + '" stroke-width="1.2"/>';
      case "sad":
        return pillEye(L, eyeY + 1.4, f, o, 5, 6) + pillEye(R, eyeY + 1.4, f, o, 5, 6) +
          glowPath("M35.5 31L44 28", f) + glowPath("M64.5 31L56 28", f) +
          curve(50, m + 3, 9, -2.5, f, o) + teardrop(L - 1, eyeY + 7, 1.6);
      case "cheer":
        return arcEye(L, eyeY, true, f, o, 8) + arcEye(R, eyeY, true, f, o, 8) + openMouth(m - 0.5, 14, 5, f) + cheeks();
      case "calm":
        return arcEye(L, eyeY, false, f, o) + arcEye(R, eyeY, false, f, o) + curve(50, m, 7, 2, f, o) + cheeks(0.35);
      default: // happy
        return arcEye(L, eyeY, true, f, o) + arcEye(R, eyeY, true, f, o) + curve(50, m, 12, 4, f, o) + cheeks();
    }
  }

  // ------------------------------------------------------------------ around the robot

  function sparkle(x, y, r, color) {
    return '<path class="robot-spark" d="M' + x + " " + (y - r) + "Q" + x + " " + y + " " + (x + r) + " " + y + "Q" + x + " " + y + " " + x + " " + (y + r) +
      "Q" + x + " " + y + " " + (x - r) + " " + y + "Q" + x + " " + y + " " + x + " " + (y - r) + 'Z" fill="' + color + '"/>';
  }

  function zee(x, y, s) {
    return '<path d="M' + x + " " + y + "L" + (x + s) + " " + y + "L" + x + " " + (y + s) + "L" + (x + s) + " " + (y + s) +
      '" fill="none" stroke="#C4B5FD" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>';
  }

  function waveArc(r) {
    var cx = 90, cy = 47, a = -80 * Math.PI / 180, b = -10 * Math.PI / 180;
    return '<path d="M' + (cx + r * Math.cos(a)) + " " + (cy + r * Math.sin(a)) + "A" + r + " " + r + " 0 0 1 " + (cx + r * Math.cos(b)) + " " + (cy + r * Math.sin(b)) +
      '" fill="none" stroke="#fff" stroke-opacity="0.6" stroke-width="1.4" stroke-linecap="round"/>';
  }

  function extras(mood) {
    switch (mood) {
      case "happy": return sparkle(7, 20, 4, C.star) + sparkle(93, 26, 3, C.star);
      case "worried": return teardrop(89, 20, 3);
      case "sleepy": return '<g class="robot-zzz">' + zee(66, 3, 7) + zee(80, 0, 4.5) + "</g>";
      case "wave": return '<g class="robot-wave">' + waveArc(6) + waveArc(8.5) + "</g>";
      case "cheer":
        var bits = [[6, 30, "#2DD4BF"], [95, 33, "#FDE047"], [4, 62, "#F472B6"], [96, 64, "#2DD4BF"], [33, 5, "#F472B6"], [68, 4, "#FDE047"]];
        return bits.map(function (b, i) {
          return '<rect x="' + (b[0] - 2) + '" y="' + (b[1] - 1) + '" width="4" height="2" fill="' + b[2] + '" transform="rotate(' + 35 * i + " " + b[0] + " " + b[1] + ')"/>';
        }).join("") + sparkle(20, 10, 3.5, C.star) + sparkle(82, 12, 3, C.star);
      default: return "";
    }
  }

  function paint(el) {
    var mood = el.getAttribute("data-robot");
    el.innerHTML = draw(mood);
    el.setAttribute("data-mood", mood);
  }

  window.BraykRobot = { draw: draw, light: light, paint: paint };

  function paintAll() {
    var els = document.querySelectorAll("[data-robot]");
    for (var i = 0; i < els.length; i++) paint(els[i]);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", paintAll);
  else paintAll();
})();
