import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { PDFDocument, PDFString, StandardFonts, rgb } from 'pdf-lib';

const raw = await readFile(new URL('../src/reglas.json', import.meta.url), 'utf8');
const levels = JSON.parse(raw);
const themeRaw = await readFile(new URL('../src/temas-reglas.json', import.meta.url), 'utf8');
const themes = JSON.parse(themeRaw);
const sources = JSON.parse(await readFile(new URL('../src/fuentes-fiba.json', import.meta.url), 'utf8'));
const pointsById = new Map();

for (const level of levels) {
  if (level.topics.length < 10 || level.topics.length > 15) throw new Error(`Cantidad inválida en ${level.name}`);
  for (const topic of level.topics) {
    if (pointsById.has(topic.id) || !Object.hasOwn(sources, topic.format)) throw new Error(`Punto inválido: ${topic.id}`);
    if (!topic.information || !topic.example || !topic.reference || !topic.quiz.prompt || !topic.quiz.explanation
      || new Set(topic.quiz.options).size !== 3 || !topic.quiz.options[topic.quiz.correct]) {
      throw new Error(`Falta contenido o una respuesta válida en ${topic.title}`);
    }
    pointsById.set(topic.id, { ...topic, levelId: level.id });
  }
}
if (levels.length !== 3) throw new Error('La guía requiere tres niveles.');

const themeIds = new Set();
const included = new Set();
const grouped = themes.map(theme => {
  if (themeIds.has(theme.id) || pointsById.has(theme.id) || !theme.title || !theme.description || theme.points.length < 2) {
    throw new Error(`Tema general inválido: ${theme.id}`);
  }
  themeIds.add(theme.id);
  const points = theme.points.map(id => {
    const point = pointsById.get(id);
    if (!point || included.has(id)) throw new Error(`Punto desconocido o repetido: ${id}`);
    included.add(id);
    return point;
  });
  const first = points[0];
  if (points.some(point => point.levelId !== first.levelId || point.format !== first.format)) {
    throw new Error(`Los puntos de ${theme.title} deben tener el mismo nivel y formato FIBA.`);
  }
  return { ...theme, points, levelId: first.levelId };
});
if (included.size !== pointsById.size) throw new Error('Faltan puntos de reglas en los temas generales.');

const pdf = await PDFDocument.create();
pdf.setTitle('BasketIQ · Reglas y bases');
pdf.setAuthor('BasketIQ');
pdf.setLanguage('es-CL');
pdf.setSubject('Guía de estudio del reglamento FIBA');
pdf.setKeywords(['BasketIQ', 'FIBA', 'Reglas y bases', createHash('sha256').update(raw).update(themeRaw).digest('hex')]);
const normal = await pdf.embedFont(StandardFonts.Helvetica);
const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
const palette = {
  coffee: rgb(0.17, 0.11, 0.08), burnt: rgb(0.61, 0.22, 0.11), ink: rgb(0.15, 0.11, 0.09),
  muted: rgb(0.39, 0.32, 0.28), line: rgb(0.89, 0.83, 0.77), paper: rgb(0.99, 0.97, 0.94),
  white: rgb(1, 1, 1), peach: rgb(1, 0.75, 0.58),
};
const width = 595.28;
const height = 841.89;
const margin = 47;
const column = width - 2 * margin;
const bottom = 58;
let page;
let y;

function wrap(text, font, size) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && font.widthOfTextAtSize(next, size) > column) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function text(value, options = {}) {
  const { font = normal, size = 11, leading = 15, color = palette.ink, after = 0 } = options;
  for (const line of wrap(value, font, size)) {
    page.drawText(line, { x: margin, y, font, size, color });
    y -= leading;
  }
  y -= after;
}

function newPage(level, theme, continuation = false) {
  page = pdf.addPage([width, height]);
  page.drawRectangle({ x: 0, y: 0, width, height, color: palette.paper });
  page.drawRectangle({ x: 0, y: height - 100, width, height: 100, color: palette.coffee });
  y = height - 35;
  text('BasketIQ', { font: bold, size: 12, leading: 30, color: palette.peach });
  text('Reglas y bases', { font: bold, size: 26, color: palette.white });
  y = height - 139;
  text(continuation ? `${level.name} · Continuación` : level.name, { font: bold, size: 12, leading: 20, color: palette.burnt });
  text(theme.title, { font: bold, size: 19, leading: 24 });
  if (!continuation) text(theme.description, { color: palette.muted, leading: 13, after: 14 });
  else y -= 10;
}

function drawTopic(topic, index) {
  text(`${index + 1}. ${topic.title}`, { font: bold, size: 14, leading: 18, after: 2 });
  const format = topic.format === '3x3' ? '3 contra 3' : '5 contra 5';
  sourceLink(`FIBA ${format} · ${topic.reference}`, sources[topic.format].url);
  text(topic.information, { after: 4 });
  text(topic.example, { color: palette.muted, after: 8 });
  page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, color: palette.line, thickness: 0.6 });
  y -= 13;
}

function sourceLink(label, url) {
  const rect = [margin, y - 2, margin + normal.widthOfTextAtSize(label, 9), y + 9];
  const annotation = pdf.context.register(pdf.context.obj({
    Type: 'Annot', Subtype: 'Link', Rect: rect, Border: [0, 0, 0],
    A: { Type: 'Action', S: 'URI', URI: PDFString.of(url) },
  }));
  page.node.addAnnot(annotation);
  text(label, { size: 9, leading: 12, color: palette.burnt, after: 4 });
}

for (const level of levels) {
  for (const theme of grouped.filter(item => item.levelId === level.id)) {
    newPage(level, theme);
    for (const [index, topic] of theme.points.entries()) {
      const lines = wrap(topic.information, normal, 11).length + wrap(topic.example, normal, 11).length;
      const title = `${index + 1}. ${topic.title}`;
      const space = wrap(title, bold, 14).length * 18 + lines * 15 + 50;
      if (y - space < bottom) newPage(level, theme, true);
      drawTopic(topic, index);
    }
  }
}

const pages = pdf.getPages();
for (const [index, sheet] of pages.entries()) {
  sheet.drawText('BasketIQ · Guía de estudio FIBA', { x: margin, y: 29, font: normal, size: 9, color: palette.muted });
  const number = `${index + 1} / ${pages.length}`;
  sheet.drawText(number, { x: width - margin - normal.widthOfTextAtSize(number, 9), y: 29, font: normal, size: 9, color: palette.muted });
}

const bytes = await pdf.save();
await writeFile(new URL('../assets/basketiq-reglas-y-bases.pdf', import.meta.url), bytes);
console.log(`Guía BasketIQ generada con ${grouped.length} temas, ${included.size} puntos y ${pages.length} páginas.`);
