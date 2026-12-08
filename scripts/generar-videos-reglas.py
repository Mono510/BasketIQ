import argparse
import io
import json
import math
import os
import re
import subprocess
import textwrap
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory

from imageio_ffmpeg import get_ffmpeg_exe
from PIL import Image, ImageDraw, ImageFont
from piper import PiperVoice, SynthesisConfig


ROOT = Path(__file__).resolve().parents[1]
SIZE = (960, 540)
FPS = 24
MIN_SECONDS = 30
COFFEE, PANEL, BOARD = "#251913", "#38271D", "#302118"
CREAM, MUTED, ORANGE, PEACH = "#FFF5E8", "#DFC4AB", "#F59356", "#FFC097"
WOOD, CHALK, INK, LINE = "#CE9667", "#FFE7CF", "#2B1C15", "#644933"
BAR, GOLD = "#4E3628", "#FFE1AB"


def clamp(value):
    return max(0, min(1, value))


def ease(value):
    value = clamp(value)
    return value * value * (3 - 2 * value)


def mix(a, b, amount):
    return a + (b - a) * amount


def point_on(points, fraction):
    if len(points) == 1:
        return points[0]
    index = clamp(fraction) * (len(points) - 1)
    start = min(int(index), len(points) - 2)
    return tuple(mix(a, b, index - start) for a, b in zip(points[start], points[start + 1]))


class Graphics:
    def __init__(self, font_dir):
        sizes = (12, 15, 16, 18, 19, 21, 22, 23, 24, 26, 29, 31, 32, 34, 36, 39, 47, 68)
        self.fonts = {
            (weight, n): ImageFont.truetype(str(font_dir / name), n)
            for weight, name in (("regular", "segoeui.ttf"), ("bold", "segoeuib.ttf"))
            for n in sizes
        }

    def font(self, size, bold=False):
        return self.fonts["bold" if bold else "regular", size]

    def fitted(self, draw, value, max_width, sizes, bold=False):
        for size in sizes:
            font = self.font(size, bold)
            if draw.textlength(value, font=font) <= max_width:
                return font
        raise ValueError(f"No cabe en una línea: {value}")

    @staticmethod
    def wrap(draw, value, font, width):
        lines = []
        current = ""
        for word in value.split():
            candidate = f"{current} {word}" if current else word
            if current and draw.textlength(candidate, font=font) > width:
                lines.append(current)
                current = word
            else:
                current = candidate
        return [*lines, current] if current else lines

    def chapter(self, topic, level, part, caption, index, count):
        frame = Image.new("RGB", SIZE, COFFEE)
        draw = ImageDraw.Draw(frame)
        draw.rounded_rectangle((37, 23, 127, 49), radius=8, fill=ORANGE)
        draw.text((82, 35), "BasketIQ", font=self.font(15, True), fill=INK, anchor="mm")
        mode = "3 contra 3" if topic["format"] == "3x3" else "5 contra 5"
        draw.text((140, 36), topic.get("heading", f"Reglas FIBA · {mode}"), font=self.font(18, True), fill=PEACH, anchor="lm")
        draw.text((925, 36), level["name"], font=self.font(18, True), fill=MUTED, anchor="rm")
        title_font = self.fitted(draw, topic["title"], 886, (39, 36, 34, 31), True)
        draw.text((38, 56), topic["title"], font=title_font, fill=CREAM)
        draw.line((37, 112, 923, 112), fill=LINE, width=1)
        draw.rounded_rectangle((37, 128, 595, 398), radius=16, fill=BOARD, outline=LINE, width=1)
        draw.rounded_rectangle((612, 128, 923, 398), radius=16, fill=PANEL, outline=LINE, width=1)
        labels = ("La regla", "En la jugada", "Caso práctico", "Para recordar", "Lectura de la jugada")
        draw.text((635, 153), part.get("label", labels[index]), font=self.font(18, True), fill=PEACH)
        y = 189
        for size in (34, 31, 29, 26):
            heading_font = self.font(size, True)
            heading = self.wrap(draw, part["title"], heading_font, 264)
            if len(heading) <= 3:
                break
        for line in heading:
            draw.text((635, y), line, font=heading_font, fill=CREAM)
            y += size + 5
        y += 12
        for line in self.wrap(draw, part["note"], self.font(22), 264):
            draw.text((635, y), line, font=self.font(22), fill=MUTED)
            y += 28
        if y > 400:
            raise ValueError(f"La tarjeta supera su altura: {part['title']}")
        for number in range(count):
            x = 637 + number * 26
            draw.rounded_rectangle((x, 373, x + 16, 377), radius=2, fill=ORANGE if number == index else BAR)
        draw.rounded_rectangle((37, 412, 923, 499), radius=13, fill="#17100D", outline=LINE, width=1)
        rendered_caption = None
        for size in (26, 24, 23):
            font = self.font(size)
            lines = self.wrap(draw, caption, font, 824)
            if len(lines) <= 2:
                rendered_caption = (font, lines)
                break
        if not rendered_caption:
            raise ValueError(f"Subtítulo muy largo en {topic['id']}")
        font, lines = rendered_caption
        for row, line in enumerate(lines):
            draw.text((480, 456 + (row - (len(lines) - 1) / 2) * 31), line, font=font, fill=CREAM, anchor="mm")
        draw.rounded_rectangle((38, 512, 923, 517), radius=2, fill=BAR)
        return frame

    def art(self, draw, scene, progress):
        kind = scene["kind"]
        if kind == "cancha":
            self.court(draw, scene, progress)
        elif kind == "marcador":
            self.score(draw, scene, progress)
        elif kind == "secuencia":
            self.steps(draw, scene, progress)
        elif kind == "arbitro":
            self.referee(draw, scene, progress)
        elif kind == "tiro":
            self.shot(draw, scene, progress)
        else:
            raise ValueError(f"Escena desconocida: {kind}")

    def court(self, draw, scene, progress):
        half = scene["space"] == "half"
        end = 11 if half else 28
        scale = 15.25 if half else 16.5
        dx = 231 if half else 83
        dy = 141 if half else 140
        hoop = end - 1.575
        mark = scene["mark"]

        def xy(pos):
            return (dx + pos[0] * scale, dy + pos[1] * scale)

        def line(points, color=CHALK, width=2):
            draw.line([xy(pos) for pos in points], fill=color, width=width, joint="curve")

        def rect(a, b, color=None, outline=CHALK, width=2):
            draw.rectangle((*xy(a), *xy(b)), fill=color, outline=outline, width=width)

        def circle(x, y, radius, color=CHALK, width=2):
            draw.ellipse((*xy((x - radius, y - radius)), *xy((x + radius, y + radius))), outline=color, width=width)

        rect((0, 0), (end, 15), WOOD)
        for stripe in range(1, math.ceil(end / 1.5)):
            x = stripe * 1.5
            line([(x, 0.05), (x, 14.95)], "#BF885D", 1)
        for x, sign in ([(end, -1)] if half else [(0, 1), (end, -1)]):
            free = x + sign * 5.8
            box = sorted([x, free])
            if sign == -1 and mark == "paint":
                rect((box[0], 5.05), (box[1], 9.95), "#A55631", GOLD, 3)
            else:
                line([(x, 5.05), (free, 5.05), (free, 9.95), (x, 9.95)])
            target = x + sign * 1.575
            arc = [(target + sign * math.sqrt(max(0, 6.75 ** 2 - (y - 7.5) ** 2)), y)
                   for y in (0.9 + 13.2 * i / 60 for i in range(61))]
            path = [(x, 0.9), *arc, (x, 14.1)]
            line(path, GOLD if sign == -1 and mark == "arc" else CHALK, 4 if sign == -1 and mark == "arc" else 2)
            line([(x + sign * 1.2, 6.6), (x + sign * 1.2, 8.4)])
            circle(target, 7.5, 0.33)
            if mark in ("ends", "rim") and (sign == -1 or mark == "ends"):
                circle(target, 7.5, 0.88 + 0.16 * math.sin(progress * math.tau * 2), GOLD, 3)
        if not half:
            center = GOLD if mark == "center" else CHALK
            line([(14, 0), (14, 15)], center, 4 if mark == "center" else 2)
            circle(14, 7.5, 1.8, center)
        if mark == "sideline":
            line([(0, 0), (end, 0)], GOLD, 4)
            line([(0, 15), (end, 15)], GOLD, 4)
        if mark == "baseline":
            line([(end, 0), (end, 15)], GOLD, 4)
        if mark == "entry":
            line([(0, 0), (0, 15)], GOLD, 4)
        if mark == "free":
            line([(end - 5.8, 5.05), (end - 5.8, 9.95)], GOLD, 4)
        if half:
            draw.text((396, 158), "Un solo aro", font=self.font(18, True), fill=PEACH)
            draw.text((396, 186), "FIBA 3 contra 3", font=self.font(16), fill=MUTED)

        travel = ease((progress - 0.10) / 0.71)
        ball = scene["ball"]
        if len(ball) > 1:
            for n in range(1, 25):
                x, y = xy(point_on(ball, n / 25))
                draw.ellipse((x - 1.35, y - 1.35, x + 1.35, y + 1.35), fill=GOLD)
        actors = []
        for name, x, y, *target in scene["actors"]:
            pos = (mix(x, target[0], travel), mix(y, target[1], travel)) if target else (x, y)
            actors.append((name, xy(pos)))
        radius = 7.7 if mark == "close" else 10.6
        if mark == "close":
            for _, (x, y) in actors[:2]:
                draw.ellipse((x - 16, y - 16, x + 16, y + 16), outline=GOLD, width=2)
        for name, (x, y) in actors:
            defender = name.startswith("D")
            color = CREAM if defender else INK
            draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=color, outline=INK, width=1)
            draw.text((x, y - 0.5), name, font=self.font(12, True), fill=INK if defender else CREAM, anchor="mm")
        if ball:
            x, y = xy(point_on(ball, travel))
            draw.ellipse((x - 6, y - 6, x + 6, y + 6), fill="#F78B33", outline=INK, width=2)
        if mark in ("sideline", "baseline", "entry") and (not actors or progress >= 0.66):
            anchor = (end / 2, 15) if not actors else (
                actors[0][1][0] - dx, actors[0][1][1] - dy
            )
            if actors:
                anchor = (anchor[0] / scale, anchor[1] / scale)
            focus_x = 0 if mark == "entry" else end if mark == "baseline" else min(end, max(0, anchor[0]))
            focus_y = 15 if mark == "sideline" else min(14.5, max(0.5, anchor[1]))
            x, y = xy((focus_x, focus_y))
            radius = 7 + 5 * (1 + math.sin(progress * math.tau * 2)) / 2
            draw.ellipse((x - radius, y - radius, x + radius, y + radius), outline=GOLD, width=2)

    def score(self, draw, scene, progress):
        tiles = scene["tiles"]
        available_width = 510
        width = (available_width - (len(tiles) - 1) * 12) / len(tiles)
        for i, (label, start, *end) in enumerate(tiles):
            x = 61 + i * (width + 12)
            active = progress > 0.18 + i * 0.18
            draw.rounded_rectangle((x, 173, x + width, 352), radius=14,
                                   fill=PANEL, outline=ORANGE if active else LINE, width=2)
            for row, line in enumerate(self.wrap(draw, label, self.font(18, True), width - 14)):
                draw.text((x + width / 2, 194 + row * 23), line, font=self.font(18, True), fill=MUTED, anchor="mt")
            value = end[0] if end and progress >= 0.54 else start
            if end and start.isdigit() and end[0].isdigit() and abs(int(start) - int(end[0])) <= 5:
                tick = round(mix(int(start), int(end[0]), clamp((progress - 0.24) / 0.54)))
                value = str(tick).zfill(len(start))
            font = self.fitted(draw, value, width - 14, (68, 47, 39, 32, 26, 21, 18), True)
            draw.text((x + width / 2, 273), value, font=font, fill=GOLD if active else CREAM, anchor="mm")
            if end:
                draw.text((x + width / 2, 326), f"Antes: {start}", font=self.font(16), fill=MUTED, anchor="mm")

    def steps(self, draw, scene, progress):
        steps = scene["steps"]
        gap = 510 / len(steps)
        centers = [61 + (i + 0.5) * gap for i in range(len(steps))]
        current = min(len(steps) - 1, max(0, int(progress * (len(steps) + 0.45))))
        reaching = min(len(steps) - 1, progress * (len(steps) + 0.45))
        line_end = mix(centers[0], centers[-1], reaching / (len(steps) - 1)) if len(steps) > 1 else centers[0]
        draw.line((centers[0], 218, centers[-1], 218), fill=LINE, width=4)
        draw.line((centers[0], 218, line_end, 218), fill=ORANGE, width=4)
        for index, ((title, note), cx) in enumerate(zip(steps, centers)):
            visible = index <= current
            fill = ORANGE if visible else PANEL
            draw.ellipse((cx - 22, 196, cx + 22, 240), fill=fill, outline=ORANGE if visible else LINE, width=2)
            draw.text((cx, 218), str(index + 1), font=self.font(22, True), fill=INK if visible else MUTED, anchor="mm")
            for row, line in enumerate(self.wrap(draw, title, self.font(22, True), gap - 12)):
                draw.text((cx, 258 + row * 25), line, font=self.font(22, True), fill=CREAM, anchor="mt")
            for row, line in enumerate(self.wrap(draw, note, self.font(18), gap - 14)):
                draw.text((cx, 312 + row * 22), line, font=self.font(18), fill=MUTED, anchor="mt")

    def referee(self, draw, scene, progress):
        pose = scene["pose"]
        t = ease((progress - 0.1) / 0.5)
        shoulders = ((283, 249), (344, 249))
        neutral = (((271, 284), (261, 317)), ((356, 284), (366, 317)))
        poses = {
            "saque": (((267, 276), (260, 305)), ((404, 247), (466, 247))),
            "triple": (((250, 219), (238, 180)), ((377, 219), (389, 180))),
            "tecnica": (((312, 229), (312, 197)), ((363, 205), (278, 197))),
        }
        targets = poses[pose]
        draw.rounded_rectangle((281, 242, 347, 326), radius=16, fill="#BCA499")
        for x in (294, 312, 330):
            draw.rounded_rectangle((x, 251, x + 5, 313), radius=2, fill="#45332C")
        draw.rounded_rectangle((286, 322, 307, 370), radius=7, fill="#766055")
        draw.rounded_rectangle((321, 322, 342, 370), radius=7, fill="#766055")
        draw.ellipse((290, 192, 338, 240), fill=PEACH)
        for shoulder, rest, target in zip(shoulders, neutral, targets):
            elbow, hand = [tuple(mix(a, b, t) for a, b in zip(orig, dest)) for orig, dest in zip(rest, target)]
            draw.line((shoulder, elbow, hand), fill=PEACH, width=13, joint="curve")
            x, y = hand
            draw.ellipse((x - 7, y - 7, x + 7, y + 7), fill=PEACH)
            if pose == "triple" and t > 0.9:
                for offset in (-5, 0, 5):
                    draw.line((x + offset, y, x + offset, y - 13), fill=PEACH, width=3)
        if pose == "saque" and t > 0.9:
            draw.line((481, 247, 532, 247), fill=ORANGE, width=5)
            draw.polygon(((532, 247), (515, 236), (515, 258)), fill=ORANGE)

    def shot(self, draw, scene, progress):
        draw.line((67, 349, 565, 349), fill=LINE, width=2)
        draw.line((481, 191, 481, 300), fill=CHALK, width=5)
        draw.ellipse((421, 255, 478, 270), outline=ORANGE, width=4)
        draw.line((424, 269, 435, 300, 463, 300, 473, 269), fill=MUTED, width=2)
        points = [(115, 308), (160, 247), (214, 200), (278, 177), (335, 179), (385, 196), (423, 221), (450, 260)]
        stop = 0.84 if scene["touch"] else 1
        for i in range(35):
            x, y = point_on(points, i / 35 * stop)
            draw.ellipse((x - 1.5, y - 1.5, x + 1.5, y + 1.5), fill=MUTED)
        x, y = point_on(points, ease((progress - 0.08) / 0.72) * stop)
        draw.ellipse((x - 11, y - 11, x + 11, y + 11), fill=ORANGE, outline=INK, width=2)
        if scene["touch"] and progress >= 0.62:
            draw.line((374, 330, 411, 225), fill=PEACH, width=10)
            draw.ellipse((402, 211, 422, 232), outline=GOLD, width=3)
        draw.text((508, 255), "Aro", font=self.font(19, True), fill=PEACH, anchor="lm")


def caption_chunks(value):
    for sentence in re.split(r"(?<=[.!?])\s+", value):
        yield from textwrap.wrap(sentence, width=118, break_long_words=False, break_on_hyphens=False)


def with_application(topic, parts):
    return [
        *parts,
        {
            "say": topic["example"], "title": "Qué debes observar",
            "note": parts[-1]["note"],
            "scene": {
                "kind": "secuencia",
                "steps": [["Mira", parts[-1]["title"]], ["Decide", parts[-1]["note"]]],
            },
        },
    ]


def speak(voice, topic, parts, destination, *, rules=True):
    audio_chunks = []
    chapters = []
    rate = voice.config.sample_rate

    def read_part(part):
        sequence = []
        for index, caption in enumerate(caption_chunks(part["say"])):
            buffer = io.BytesIO()
            spoken = caption.replace("FIBA", "Fiba").replace("check-ball", "chek bol")
            with wave.open(buffer, "wb") as wav:
                voice.synthesize_wav(spoken, wav, syn_config=SynthesisConfig(length_scale=1.07))
            buffer.seek(0)
            with wave.open(buffer, "rb") as wav:
                if wav.getframerate() != rate or wav.getsampwidth() != 2 or wav.getnchannels() != 1:
                    raise ValueError("Formato de audio inesperado.")
                samples = wav.readframes(wav.getnframes())
            head = round(rate * (0.18 if index == 0 else 0.07))
            tail = round(rate * (0.38 if caption[-1] in ".!?" else 0.12))
            seconds = (len(samples) // 2 + head + tail) / rate
            frames = math.ceil(seconds * FPS)
            total_samples = round(frames * rate / FPS)
            audio_chunks.append(bytes(head * 2) + samples + bytes((total_samples - head - len(samples) // 2) * 2))
            sequence.append((caption, frames))
        chapters.append((part, sequence))

    for part in with_application(topic, parts) if rules else parts:
        read_part(part)
    if rules and sum(frames for _, sequence in chapters for _, frames in sequence) < (MIN_SECONDS + 1) * FPS:
        read_part({
            "say": topic["quiz"]["explanation"], "title": "La decisión arbitral",
            "note": parts[1]["note"], "scene": parts[1]["scene"],
        })
    if sum(frames for _, sequence in chapters for _, frames in sequence) < MIN_SECONDS * FPS:
        raise ValueError(f"{topic['id']} debe durar por lo menos {MIN_SECONDS} segundos.")
    with wave.open(str(destination), "wb") as wav:
        wav.setparams((1, 2, rate, 0, "NONE", "not compressed"))
        wav.writeframes(b"".join(audio_chunks))
    return chapters


def render(art, ffmpeg, output, level, topic, audio, chapters):
    slug = topic["id"]
    video = output / f"{slug}.mp4"
    pending = output / f"{slug}.tmp.mp4"
    poster = output / f"{slug}.jpg"
    frame_count = sum(frames for _, sequence in chapters for _, frames in sequence)
    command = [
        ffmpeg, "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{SIZE[0]}x{SIZE[1]}", "-r", str(FPS), "-i", "pipe:0", "-i", str(audio),
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "24", "-pix_fmt", "yuv420p", "-threads", "2",
        "-c:a", "aac", "-b:a", "64k", "-af", "loudnorm=I=-17:LRA=7:TP=-1.5",
        "-movflags", "+faststart", "-ar", "44100", "-shortest", str(pending),
    ]
    completed = 0
    with subprocess.Popen(command, stdin=subprocess.PIPE, stderr=subprocess.PIPE) as encoder:
        try:
            for index, (part, sequence) in enumerate(chapters):
                chapter_frames = sum(count for _, count in sequence)
                chapter_elapsed = 0
                for subtitle_index, (caption, count) in enumerate(sequence):
                    base = art.chapter(topic, level, part, caption, index, len(chapters))
                    if index == 0 and subtitle_index == 0:
                        cover = base.copy()
                        art.art(ImageDraw.Draw(cover), part["scene"], 0.63)
                        cover.save(poster, quality=86, optimize=True)
                    for frame_index in range(count):
                        frame = base.copy()
                        draw = ImageDraw.Draw(frame)
                        art.art(draw, part["scene"], (chapter_elapsed + frame_index) / chapter_frames)
                        end = 38 + round(885 * (completed + frame_index + 1) / frame_count)
                        draw.rounded_rectangle((38, 512, max(40, end), 517), radius=2, fill=ORANGE)
                        encoder.stdin.write(frame.tobytes())
                    completed += count
                    chapter_elapsed += count
        except BaseException:
            encoder.kill()
            pending.unlink(missing_ok=True)
            raise
        finally:
            encoder.stdin.close()
        if encoder.wait() != 0:
            pending.unlink(missing_ok=True)
            raise RuntimeError(encoder.stderr.read().decode(errors="replace"))
    pending.replace(video)
    seconds = math.floor(frame_count / FPS)
    print(f"{slug}: {seconds} s · {video.stat().st_size // 1024} KB", flush=True)
    return slug, seconds


def write_manifest(results):
    entries = []
    for topic_id, seconds in results:
        quoted = json.dumps(topic_id)
        entries.append(
            f"  {quoted}: {{ source: require('../assets/reglas-videos/{topic_id}.mp4'), "
            f"poster: require('../assets/reglas-videos/{topic_id}.jpg'), seconds: {seconds} }},"
        )
    target = ROOT / "src" / "rule-videos.generated.ts"
    target.write_text(
        "// Generado por scripts/generar-videos-reglas.py.\n"
        "export type RuleVideoAsset = { source: number; poster: number; seconds: number };\n\n"
        "export const ruleVideos: Partial<Record<string, RuleVideoAsset>> = {\n"
        + "\n".join(entries) + "\n};\n",
        encoding="utf-8",
    )


def main():
    parser = argparse.ArgumentParser(description="Genera las microlecciones FIBA de BasketIQ.")
    parser.add_argument("--voice", required=True, type=Path, help="Modelo Piper localizado (.onnx).")
    parser.add_argument("--fonts", type=Path, default=Path(os.getenv("WINDIR", "C:/Windows")) / "Fonts")
    parser.add_argument("--only", nargs="+", help="Genera estos temas sin reemplazar el manifiesto.")
    args = parser.parse_args()

    curriculum = json.loads((ROOT / "src" / "reglas.json").read_text(encoding="utf-8"))
    boards = json.loads(Path(__file__).with_name("storyboards-reglas.json").read_text(encoding="utf-8"))
    topics = [(level, topic) for level in curriculum for topic in level["topics"]]
    if {topic["id"] for _, topic in topics} != boards.keys():
        raise ValueError("Los guiones deben cubrir los mismos temas que Reglas y bases.")
    output = ROOT / "assets" / "reglas-videos"
    output.mkdir(exist_ok=True)
    voice = PiperVoice.load(str(args.voice))
    ffmpeg = get_ffmpeg_exe()
    with TemporaryDirectory(prefix="basketiq-media-", dir=output.parent) as directory, ThreadPoolExecutor(max_workers=4) as encoders:
        staging = Path(directory)
        jobs = []
        for level, topic in topics:
            slug = topic["id"]
            if args.only and slug not in args.only:
                continue
            parts = boards[slug]
            audio = staging / f"{slug}.wav"
            chapters = speak(voice, topic, parts, audio)
            jobs.append(encoders.submit(render, Graphics(args.fonts), ffmpeg, staging, level, topic, audio, chapters))
        if not jobs:
            raise ValueError("La selección no coincide con ningún tema.")
        results = [job.result() for job in jobs]
        for slug, _ in results:
            for extension in (".mp4", ".jpg"):
                name = slug + extension
                (staging / name).replace(output / name)
    if not args.only:
        write_manifest(results)


if __name__ == "__main__":
    main()
