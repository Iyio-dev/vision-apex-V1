import { blocks } from "./grid";
import { periods, timing } from "./schedule";

function surface(width, height, bg) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d", { alpha: false });
  c.fillStyle = bg;
  c.fillRect(0, 0, width, height);
  c.textBaseline = "middle";
  return c;
}
function font(c, size, weight) {
  c.font = weight + " " + size + 'px "Manrope Variable", sans-serif';
}
function wrap(c, text, w) {
  const lines = [];
  let line = "";
  for (const word of text.trim().split(/\s+/u)) {
    const candidate = line ? line + " " + word : word;
    if (c.measureText(candidate).width <= w) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const ch of word) {
      if (line && c.measureText(line + ch).width > w) {
        lines.push(line);
        line = "";
      }
      line += ch;
    }
  }
  if (line) lines.push(line);
  return lines;
}
function label(
  c,
  text,
  x,
  y,
  w,
  h,
  max,
  color,
  weight = 700,
  align = "center",
) {
  if (!text) return;
  let size = max,
    lines;
  for (; ; size -= 2) {
    font(c, size, weight);
    lines = wrap(c, text, w);
    if (lines.length * size * 1.28 <= h) break;
    if (size <= 8) throw Error("Text exceeds box");
  }
  c.fillStyle = color;
  c.textAlign = align;
  lines.forEach((line, i) =>
    c.fillText(
      line,
      x + (align === "center" ? w / 2 : 0),
      y + h / 2 + (i - (lines.length - 1) / 2) * size * 1.28,
      w,
    ),
  );
}
const ink = "#26223d",
  accent = "#5434aa";
function poster(d, colors, groups) {
  const c = surface(3000, 3600, colors.base);
  const fg = colors["ink-grid"];
  const approved = groups.flat().filter((v) => v.item?.approved).length;
  label(c, "VISION64 / APEX  ·  2027", 100, 54, 2800, 80, 48, fg, 800);
  label(c, d.answers[0], 110, 158, 2780, 314, 98, fg, 800);
  const pillars = d.pillars.items;
  groups.forEach((group, b) =>
    group.forEach((v, i) => {
      const x = 102 + (b % 3) * 940 + (i % 3) * 302,
        y = 526 + Math.floor(b / 3) * 940 + Math.floor(i / 3) * 302;
      const center = v.type === "vision",
        title = v.type === "pillar",
        draft = v.item && !v.item.approved;
      const tone =
        colors["abcdefgh"[pillars.findIndex((p) => p.id === v.pillar?.id)]];
      c.fillStyle = center ? colors.center : tone;
      c.beginPath();
      c.roundRect(x, y, 294, 294, 16);
      c.fill();
      if (title) {
        c.strokeStyle = fg;
        c.lineWidth = 5;
        c.stroke();
      }
      label(
        c,
        v.text || (draft ? "Untitled" : "—"),
        x + 15,
        y + 14,
        264,
        draft ? 219 : 266,
        title ? 42 : 36,
        center ? "white" : fg,
        title || center ? 800 : 600,
      );
      if (draft) label(c, "DRAFT", x + 10, y + 239, 274, 39, 24, fg, 800);
    }),
  );
  label(
    c,
    approved +
      " / 64 confirmed     ·     " +
      (d.schedule?.finished ? "Annual plan" : "Working draft"),
    100,
    3375,
    2800,
    134,
    48,
    fg,
  );
  return c.canvas;
}
function blob(canvas, type) {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(Error())), type, 0.94),
  );
}
async function addPage(pdf, canvas) {
  const image = await pdf.embedJpg(
    await (await blob(canvas, "image/jpeg")).arrayBuffer(),
  );
  const page = pdf.addPage([595.28, 841.89]);
  const scale = Math.min(545 / canvas.width, 790 / canvas.height);
  const width = canvas.width * scale,
    height = canvas.height * scale;
  page.drawImage(image, {
    x: (595.28 - width) / 2,
    y: (841.89 - height) / 2,
    width,
    height,
  });
  canvas.width = 0;
}
async function sheets(pdf, title, rows, checklist) {
  // One A4 page holds eight rows. Reserve the header on continuation pages.
  for (let i = 0; i < Math.max(rows.length, 1); i += 8) {
    const c = surface(1650, 2360, "white");
    const left = (text, y, h, size, color = ink) =>
      label(c, text, 36, y, 1570, h, size, color, 700, "left");
    left(
      "VISION64 / 2027  ·  " + (checklist ? "CHECKLIST" : "ANNUAL PLAN"),
      20,
      65,
      34,
      accent,
    );
    left(title, 100, 125, 62);
    if (checklist)
      left("Period starting  _______________________", 235, 55, 32);
    else left("Commitments and completion criteria", 235, 55, 32);
    rows.slice(i, i + 8).forEach(({ item, pillar }, j) => {
      const y = 320 + j * 240;
      c.fillStyle = "#dad6ea";
      c.fillRect(36, y, 1570, 3);
      if (checklist) {
        c.strokeStyle = ink;
        c.lineWidth = 3;
        c.strokeRect(40, y + 28, 42, 42);
      }
      const x = checklist ? 108 : 36;
      label(
        c,
        (item.approved ? "" : "DRAFT  ·  ") + (item.text || "Untitled"),
        x,
        y + 9,
        1600 - x,
        80,
        36,
        ink,
        800,
        "left",
      );
      const schedule = item.approved ? timing(item) : item.period + " draft";
      left(
        [
          checklist ? pillar.title : null,
          item.period === "Weekly" && item.days.length
            ? "Weekly on " + schedule
            : schedule,
          item.start ? "From " + item.start : null,
          item.minutes ? item.minutes + " min" : null,
          item.cue,
        ]
          .filter(Boolean)
          .join("  ·  "),
        y + 92,
        69,
        30,
        accent,
      );
      left(item.criterion, y + 163, 68, 30);
    });
    if (!rows.length) left("No commitments added yet.", 350, 90, 40);
    left(
      "APEX / Vision64  ·  Page " + (pdf.getPageCount() + 1),
      2270,
      60,
      28,
      accent,
    );
    await addPage(pdf, c.canvas);
  }
}
export async function saveExport(d, colors, type) {
  await document.fonts.ready;
  const groups = blocks(d);
  let file;
  if (type === "png") file = await blob(poster(d, colors, groups), "image/png");
  else {
    const { PDFDocument } = await import("pdf-lib");
    const pdf = await PDFDocument.create();
    if (type !== "checklists") await addPage(pdf, poster(d, colors, groups));
    const outer = groups.filter((_, i) => i !== 4);
    if (type === "annual") {
      for (const group of outer)
        await sheets(
          pdf,
          group[4].text,
          group.filter((v) => v.item),
          false,
        );
    }
    if (type === "checklists") {
      for (const period of periods) {
        const rows = outer
          .flat()
          .filter((v) => v.item?.approved && v.item.period === period);
        if (rows.length) await sheets(pdf, period + " checklist", rows, true);
      }
    }
    file = new Blob([await pdf.save()], { type: "application/pdf" });
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.download =
    "Vision64-2027-" + (type === "png" ? "grid.png" : type + ".pdf");
  link.href = url;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
