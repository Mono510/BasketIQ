const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { execFileSync, spawn } = require('node:child_process');
const { parseArgs } = require('node:util');
const originalStories = require('./analisis-tactico.json');
const newStories = [
  ...require('./analisis-tactico-basico.cjs'),
  ...require('./analisis-tactico-intermedio.cjs'),
  ...require('./analisis-tactico-avanzado.cjs'),
];
const stories = [...originalStories, ...newStories];

const { values } = parseArgs({ options: {
  three: { type: 'string' }, playwright: { type: 'string' }, chrome: { type: 'string' }, voice: { type: 'string' },
  preview: { type: 'string' }, level: { type: 'string' }, missing: { type: 'boolean' }, software: { type: 'boolean' },
} });
for (const key of ['three', 'playwright', 'chrome', 'voice']) {
  if (!values[key]) throw new Error(`Falta --${key}`);
}
const { chromium } = require(path.resolve(values.playwright));

async function encode(page, filename, audio, timing) {
  const encoder = spawn(timing.ffmpeg, [
    '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(timing.fps), '-c:v', 'mjpeg', '-i', '-', '-i', audio,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p', '-threads', '2',
    '-c:a', 'aac', '-b:a', '80k', '-af', 'highpass=f=70,loudnorm=I=-16:LRA=7:TP=-1.5', '-ar', '44100',
    '-movflags', '+faststart', '-shortest', filename,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const finished = once(encoder, 'exit');
  try {
    for (let frame = 0; frame < timing.frames; frame += 6) {
      const times = Array.from({ length: Math.min(6, timing.frames - frame) }, (_, offset) => (frame + offset) / timing.fps);
      const images = await page.evaluate(times => times.map(time => window.basketFrame(time)), times);
      for (const image of images) {
        if (!encoder.stdin.write(Buffer.from(image, 'base64'))) await once(encoder.stdin, 'drain');
      }
    }
    encoder.stdin.end();
    const [code] = await finished;
    if (code !== 0) throw new Error(`FFmpeg terminó con código ${code}.`);
  } catch (error) {
    encoder.stdin.destroy();
    encoder.kill();
    throw error;
  }
}

async function render(browser, story, resultsDirectory) {
  const audio = path.join(resultsDirectory, story.id + '.wav');
  const timing = JSON.parse(execFileSync('python', [path.join(__dirname, 'preparar-audio-analisis.py'), values.voice, audio], {
    input: JSON.stringify(story), encoding: 'utf8',
  }));
  const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
  try {
    await page.addScriptTag({ path: values.three });
    await page.addScriptTag({ path: path.join(__dirname, 'pizarra-cinematica.js') });
    await page.evaluate(({ story, timings }) => window.basketSetup(story, timings), { story, timings: timing.chapters });
    const poster = await page.evaluate(() => window.basketFrame(1.7));
    await fs.writeFile(path.join(resultsDirectory, story.id + '.jpg'), Buffer.from(poster, 'base64'));
    if (values.preview) {
      let offset = 0;
      for (const [index, chapter] of timing.chapters.entries()) {
        const image = await page.evaluate(t => window.basketFrame(t), offset + chapter.seconds * .63);
        await fs.writeFile(path.join(resultsDirectory, `${story.id}-${index + 1}.jpg`), Buffer.from(image, 'base64'));
        offset += chapter.seconds;
      }
    } else {
      await encode(page, path.join(resultsDirectory, story.id + '.mp4'), audio, timing);
    }
    const seconds = Math.floor(timing.frames / timing.fps);
    console.log(`${story.id}: ${seconds} segundos.`);
    return [story.id, seconds];
  } finally {
    await page.close();
  }
}

async function main() {
  const assets = path.join(__dirname, '..', 'assets', 'analisis-tactico');
  const manifest = path.join(__dirname, '..', 'src', 'tactical-films.generated.ts');
  const existing = await fs.readFile(manifest, 'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return '';
  });
  const filenames = new Set(await fs.readdir(assets).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return [];
  }));
  const entries = new Map();
  for (const [, id, seconds] of existing.matchAll(/^  '([a-z0-9-]+)': .* seconds: (\d+) },$/gm)) {
    if (filenames.has(`${id}.mp4`) && filenames.has(`${id}.jpg`)) entries.set(id, Number(seconds));
  }
  if (values.level && !stories.some(story => story.level === values.level)) throw new Error(`Nivel desconocido: ${values.level}`);
  const selected = stories.filter(story => (!values.level || story.level === values.level)
    && (values.preview || !values.missing || !entries.has(story.id)));

  async function writeManifest() {
    const lines = stories.filter(({ id }) => entries.has(id)).map(({ id }) =>
      `  '${id}': { source: require('../assets/analisis-tactico/${id}.mp4'), poster: require('../assets/analisis-tactico/${id}.jpg'), seconds: ${entries.get(id)} },`).join('\n');
    const catalog = newStories.filter(({ id }) => entries.has(id)).map(({ id, title, description, level, format, reference }) =>
      `  ${JSON.stringify({ id, title, description, level, format, reference })},`).join('\n');
    await fs.writeFile(manifest, `// Generado por scripts/generar-analisis-tactico.cjs.\nimport type { LessonVideoAsset } from './rule-video';\n\nexport const tacticalFilmAssets = {\n${lines}\n} satisfies Record<string, LessonVideoAsset>;\n\nexport const generatedTacticalFilms = [\n${catalog}\n] as const;\n`);
  }

  if (!values.preview) {
    await fs.mkdir(assets, { recursive: true });
    await writeManifest();
  }
  if (!selected.length) return;
  const staging = values.preview ? path.resolve(values.preview) : await fs.mkdtemp(path.join(os.tmpdir(), 'basketiq-films-'));
  await fs.mkdir(staging, { recursive: true });
  const browser = await chromium.launch({ executablePath: values.chrome, args: [
    '--use-gl=angle', '--enable-unsafe-swiftshader',
    ...(values.software ? ['--use-angle=swiftshader'] : ['--ignore-gpu-blocklist']),
  ] });
  try {
    for (let i = 0; i < selected.length; i += 2) {
      const batch = await Promise.allSettled(selected.slice(i, i + 2).map(story => render(browser, story, staging)));
      for (const result of batch) {
        if (result.status === 'rejected') throw result.reason;
        if (values.preview) continue;
        const [id, seconds] = result.value;
        for (const extension of ['.mp4', '.jpg']) {
          const filename = id + extension;
          await fs.copyFile(path.join(staging, filename), path.join(assets, filename));
        }
        entries.set(id, seconds);
      }
      if (!values.preview) await writeManifest();
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
