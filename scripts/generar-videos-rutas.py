import argparse
import json
import math
import os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from runpy import run_path
from tempfile import TemporaryDirectory

from imageio_ffmpeg import get_ffmpeg_exe
from piper import PiperVoice


COMMON = run_path(str(Path(__file__).with_name("generar-videos-reglas.py")))
Graphics, speak, render = (COMMON[name] for name in ("Graphics", "speak", "render"))
clamp, ease, point_on, mix = (COMMON[name] for name in ("clamp", "ease", "point_on", "mix"))
ROOT = COMMON["ROOT"]
CREAM, INK, MUTED, ORANGE = (COMMON[name] for name in ("CREAM", "INK", "MUTED", "ORANGE"))
PANEL, GOLD, LINE = (COMMON[name] for name in ("PANEL", "GOLD", "LINE"))
LEVELS = {"basico": "Básico", "intermedio": "Intermedio", "avanzado": "Avanzado"}
MODULES = {"tecnica": "Técnica", "tactica": "Táctica", "psicologia": "Psicología deportiva"}


# Locations are expressed as percentages of the diagram. A indicates attack and D defense.
FIVE = {"A1": (19, 52), "A2": (36, 19), "A3": (60, 88), "A4": (73, 13), "A5": (79, 71),
        "D1": (29, 53), "D2": (43, 28), "D3": (66, 77), "D4": (78, 25), "D5": (78, 58)}
THREE = {"A1": (25, 52), "A2": (66, 15), "A3": (66, 87),
         "D1": (34, 42), "D2": (71, 28), "D3": (71, 74)}

# A chapter lists changes to the starting alignment, movement paths and the path of the ball.
TACTICS = {
    "espacios-tres": [
        ({}, {}, [(25, 52), (25, 52)]),
        ({}, {"A1": [(41, 51), (61, 51)], "D1": [(39, 45), (50, 46)], "D3": [(64, 61)]}, [(25, 52), (43, 54), (61, 54)]),
        ({"A1": (61, 51), "D1": (50, 46), "D3": (64, 61)}, {"A3": [(51, 84)]}, [(62, 51), (62, 51), (51, 84)]),
    ],
    "pase-y-corte": [
        ({}, {"D1": [(35, 48)]}, [(19, 52), (36, 19)]),
        ({"D1": (32, 47)}, {"A1": [(43, 55), (77, 49)], "D1": [(40, 51), (58, 53)]}, [(36, 19), (36, 19), (51, 36), (77, 49)]),
        ({"A1": (53, 54), "D1": (59, 49)}, {"A1": [(78, 51), (86, 86)], "D1": [(71, 49), (77, 75)]}, [(36, 19), (36, 19)]),
    ],
    "ayuda-y-recuperacion": [
        ({}, {"A1": [(39, 50)], "D1": [(33, 42)], "D3": [(63, 72)]}, [(19, 52), (39, 51)]),
        ({"A1": (39, 50), "D1": (33, 42), "D3": (63, 72)}, {"A1": [(52, 54)], "D3": [(60, 56)], "D1": [(47, 43)]}, [(39, 50), (52, 54)]),
        ({"A1": (52, 54), "D1": (47, 43), "D3": (60, 56)}, {"D3": [(59, 78)]}, [(52, 54), (60, 88)]),
    ],
    "bloqueo-directo": [
        ({"D1": (28, 50)}, {"A2": [(25, 38)], "D2": [(38, 32)]}, [(19, 52), (19, 52)]),
        ({"A2": (25, 38), "D1": (28, 50), "D2": (38, 32)}, {"A1": [(21, 34), (44, 24)], "A2": [(25, 38), (63, 49)], "D1": [(32, 42), (34, 33)], "D2": [(51, 28)]}, [(19, 52), (22, 32), (44, 24)]),
        ({"A1": (44, 24), "A2": (63, 49), "D1": (34, 33), "D2": (51, 28)}, {"A2": [(76, 49)]}, [(44, 24), (44, 24), (76, 49)]),
    ],
    "leer-ayuda-lado-debil": [
        ({"A3": (86, 88), "A5": (55, 79), "D3": (81, 78), "D5": (59, 77)}, {"A1": [(49, 43)]}, [(19, 52), (49, 43)]),
        ({"A1": (49, 43), "A3": (86, 88), "A5": (55, 79), "D3": (81, 78), "D5": (59, 77)}, {"A1": [(62, 45), (62, 45)], "D3": [(75, 55)]}, [(49, 43), (62, 45), (86, 88)]),
        ({"A1": (62, 45), "A3": (86, 88), "A5": (55, 79), "D3": (75, 55), "D5": (59, 77)}, {"D5": [(65, 82), (78, 85)]}, [(86, 88), (86, 88), (55, 79)]),
    ],
    "cambio-defensivo-bloqueo": [
        ({"D1": (28, 50)}, {"A2": [(25, 38)], "D2": [(37, 29)]}, [(19, 52), (19, 52)]),
        ({"A2": (25, 38), "D1": (28, 50), "D2": (37, 29)}, {"A1": [(20, 31), (39, 22)], "A2": [(25, 38), (64, 51)], "D1": [(37, 47), (66, 56)], "D2": [(37, 28), (49, 28)]}, [(19, 52), (20, 31), (39, 22)]),
        ({"A1": (39, 22), "A2": (64, 51), "D1": (66, 56), "D2": (49, 28)}, {"A1": [(27, 26)], "D2": [(35, 31)], "A2": [(73, 54)], "D1": [(76, 61)]}, [(39, 22), (27, 26)]),
    ],
}


class RouteGraphics(Graphics):
    def art(self, draw, scene, progress):
        if scene["module"] == "tactica":
            self.play(draw, scene, progress)
        elif scene["module"] == "tecnica":
            self.technique(draw, scene, progress)
        else:
            self.situation(draw, scene, progress)

    def line(self, draw, points, color, width=3):
        draw.line(points, fill=color, width=width, joint="curve")

    def dot(self, draw, position, radius, fill, outline=None, width=1):
        x, y = position
        draw.ellipse((x-radius, y-radius, x+radius, y+radius), fill=fill, outline=outline, width=width)

    def arrow(self, draw, points, color):
        a, b = points[-2:]
        distance = math.dist(a, b)
        if distance < 6:
            return
        self.line(draw, points, color)
        dx, dy = ((b[0] - a[0]) / distance, (b[1] - a[1]) / distance)
        draw.polygon([b, (b[0]-10*dx-4*dy, b[1]-10*dy+4*dx),
                      (b[0]-10*dx+4*dy, b[1]-10*dy-4*dx)], fill=color)

    def play(self, draw, scene, progress):
        changes, paths, ball = TACTICS[scene["id"]][scene["stage"]]
        three = scene["id"] == "espacios-tres"
        positions = {**(THREE if three else FIVE), **changes}
        t = ease((progress - 0.12) / 0.71)

        def xy(point):
            return (60 + point[0] * 5.1, 147 + point[1] * 2.06)

        draw.rounded_rectangle((60, 147, 570, 353), radius=8, fill="#975C3D", outline="#F3BD96", width=2)
        for x in range(88, 570, 28):
            self.line(draw, [(x, 150), (x, 350)], "#A76B48", 1)
        draw.rectangle((409, 211, 569, 289), outline="#E7BD9F", width=2)
        draw.arc((376, 210, 444, 290), 90, 270, fill="#E7BD9F", width=2)
        draw.arc((300, 155, 774, 345), 90, 270, fill="#E7BD9F", width=2)
        self.line(draw, [(552, 235), (552, 265)], CREAM, 3)
        self.dot(draw, (540, 250), 7, None, CREAM, 2)

        for name, route in paths.items():
            self.arrow(draw, [xy(positions[name]), *map(xy, route)], "#E9CEB6" if name[0] == "D" else "#522917")
        if ball[0] != ball[-1]:
            for n in range(20):
                self.dot(draw, xy(point_on(ball, n / 20)), 2, GOLD)
        for name, start in positions.items():
            x, y = xy(point_on([start, *paths.get(name, [])], t))
            attack = name[0] == "A"
            self.dot(draw, (x, y), 10 if three else 9, INK if attack else CREAM, INK)
            draw.text((x, y - 1), name, font=self.font(12, True), fill=CREAM if attack else INK, anchor="mm")
        self.dot(draw, xy(point_on(ball, t)), 5, ORANGE, INK, 2)
        draw.text((64, 376), "A  Ataque     D  Defensa     •  Balón", font=self.font(16), fill=MUTED, anchor="lm")
        draw.text((567, 376), "3 contra 3" if three else "5 contra 5", font=self.font(16, True), fill=GOLD, anchor="rm")

    def athlete(self, draw, x, floor, *, crouch=0, lean=0, stride=0, reach=0, spread=0, jump=0, gear=ORANGE, facing=1):
        """Draw side or three-quarter pose; return the front hand for the ball path."""
        hip = (x, floor - 71 + crouch - jump)
        shoulder = (x + lean, hip[1] - 54)
        head = (shoulder[0] + 3, shoulder[1] - 20)
        front_foot = (x + 20 + stride, floor - jump + 5 * (jump > 0))
        back_foot = (x - 18 - stride, floor - jump - (5 if jump else 0))
        elbow = (shoulder[0] + 25, shoulder[1] + 29 - reach / 2)
        hand = (shoulder[0] + 51 - reach / 4, shoulder[1] + 42 - reach)

        def reflect(point):
            return (x + (point[0] - x) * facing, point[1])

        def limb(points, color, width):
            self.line(draw, list(map(reflect, points)), color, width)

        limb([hip, (x - 10 + stride / 3, (back_foot[1] + hip[1]) / 2), back_foot], "#7D5545", 13)
        limb([hip, (x + 20 + stride / 3, (front_foot[1] + hip[1]) / 2), front_foot], INK, 15)
        for foot in (front_foot, back_foot):
            limb([foot, (foot[0]+15, foot[1])], CREAM, 6)
        limb([shoulder, hip], gear, 27)
        limb([shoulder, (shoulder[0]-21, shoulder[1]+20), (shoulder[0]-22-spread, shoulder[1]+44-reach/2)], "#A97A5D", 8)
        limb([shoulder, elbow, hand], "#E0AA85", 9)
        head = reflect(head)
        self.dot(draw, head, 13, "#DBA582", INK, 2)
        draw.arc((head[0]-12, head[1]-12, head[0]+12, head[1]+10), 176, 345, fill=INK, width=5)
        return reflect(hand)

    def technique(self, draw, scene, progress):
        gesture = scene["id"]
        stage = scene["stage"]
        t = ease((progress - 0.10) / 0.8)
        floor = 352
        draw.rounded_rectangle((60, 146, 569, 369), radius=12, fill="#4A3023")
        self.line(draw, [(64, floor + 4), (567, floor + 4)], "#9C6C50", 3)
        ball = None

        if gesture in ("bote-controlado", "cruce-cambio-ritmo"):
            cross = gesture == "cruce-cambio-ritmo" and stage > 0
            travel = (-100 if cross else 92) * t if stage == 2 else 0
            rhythm = math.sin(progress * math.tau * (3 if stage == 1 else 2))
            x = 260 + travel
            hand = self.athlete(draw, x, floor, crouch=17 if stage else 8, lean=14,
                                stride=10 * rhythm if stage == 2 else 0, spread=12)
            height = hand[1] + (floor - 10 - hand[1]) * abs(math.sin(progress * math.pi * 4))
            offset = 8 if not cross else -85 * clamp(2*t)
            ball = (hand[0] + offset, height)
            if stage == 1 and gesture == "bote-controlado":
                self.athlete(draw, 134, floor, crouch=16, lean=13, gear="#8DB3A6")
            if cross:
                self.arrow(draw, [(x+53, 329), (x-25, 329)], GOLD)
            else:
                self.arrow(draw, [(x+83, hand[1]+6), (x+83, floor-14)], GOLD)
            if stage == 2:
                move = [(356, 365), (111, 365)] if cross else [(147, 365), (458, 365)]
                self.arrow(draw, move, ORANGE)

        elif gesture == "pase-recepcion":
            start = self.athlete(draw, 164, floor, lean=9, reach=15 + 30 * t)
            target = self.athlete(draw, 422, floor, crouch=9, lean=3, reach=13, facing=-1)
            if stage == 2:
                target = (target[0] + 16 * t, target[1])
            if stage == 0:
                self.dot(draw, target, 17 + 2 * math.sin(progress * math.tau), None, GOLD, 2)
            else:
                self.arrow(draw, [start, target], "#BB865E")
            ball = point_on([start, target], t) if stage else start

        elif gesture in ("tecnica-tiro-libre", "entrada-derecha"):
            layup = gesture == "entrada-derecha"
            action = t if stage else 0
            x = (225 + (100 if stage == 2 else 75) * t) if layup else 228
            crouch = 14 * math.sin(math.pi * action) if not layup else 2
            up = 38 * math.sin(math.pi * t) if layup and stage else 0
            arm = 20 + 85 * action
            hand = self.athlete(draw, x, floor, crouch=crouch, lean=6, reach=arm,
                                stride=(20 * math.sin(progress * math.tau * 2) if layup and stage else 0), jump=up)
            self.line(draw, [(477, 164), (477, 253)], CREAM, 5)
            draw.rectangle((449, 188, 476, 217), outline=MUTED, width=2)
            draw.ellipse((422, 218, 475, 231), outline=ORANGE, width=4)
            self.line(draw, [(424, 230), (434, 250), (465, 250), (472, 229)], MUTED, 2)
            if stage == 0:
                ball = hand
            else:
                flight = [(x+34, 211-up/2), (x+85, 161), (415, 162), (457, 197), (449, 227)]
                if not layup or stage == 2:
                    for n in range(16):
                        self.dot(draw, point_on(flight, n / 16), 2, GOLD)
                ball = point_on(flight, clamp((t - 0.44) / 0.56)) if t > 0.44 and (not layup or stage == 2) else hand
            if layup and stage == 1:
                for n, (label, dx) in enumerate((("D", -42), ("I", 10))):
                    draw.text((x+dx, 377), label, font=self.font(18, True), fill=GOLD if (t > 0.45) == bool(n) else MUTED, anchor="mm")

        else:
            x = 154 + (154 if stage else 123) * t
            stride = 18 * math.sin(progress * math.tau * 3) * (1 - 0.7 * t)
            ball = self.athlete(draw, 430, floor, lean=8, reach=28, gear=ORANGE, facing=-1)
            self.athlete(draw, x, floor, crouch=8+15*t, stride=stride,
                         reach=12+68*t if stage > 0 else 0, gear="#8DB3A6")
            self.arrow(draw, [(145, 365), (356, 365)], GOLD)
            if stage == 2:
                draw.arc((305, 297, 413, 379), 43, 135, fill=ORANGE, width=3)

        if ball:
            self.dot(draw, ball, 10, ORANGE, INK, 2)
            x, y = ball
            draw.arc((x-8, y-9, x+8, y+9), 245, 115, fill="#8E4928", width=2)

    def situation(self, draw, scene, progress):
        stage, slug = scene["stage"], scene["id"]
        t = ease((progress - 0.04) / 0.72)
        floor = 364
        draw.rounded_rectangle((60, 146, 569, 380), radius=12, fill="#453025")
        self.line(draw, [(64, floor + 4), (567, floor + 4)], "#80583F", 3)
        single = slug == "rutina-tiro-presion"
        run = slug == "siguiente-jugada" and stage == 1
        x = 200 + (126 * t if run else 24 * t)
        hand = self.athlete(draw, x, floor, crouch=9+6*math.sin(progress*math.tau),
                            lean=18 if run else 1, stride=(14 * math.sin(progress * math.tau * 2) if run else 0),
                            reach=21 if stage else 8)
        if not single:
            self.athlete(draw, 423-20*t, floor, lean=10, spread=16, reach=8+14*t, gear="#8DB3A6", facing=-1)
        if single:
            draw.rounded_rectangle((424, 235, 525, 287), 8, fill=PANEL, outline=ORANGE)
            draw.text((475, 258), "68–69", font=self.font(24, True), fill=CREAM, anchor="mm")
            self.dot(draw, hand, 10, ORANGE, INK, 2)
        balloon = scene["bubble"]
        y = 159 + 6 * (1 - t)
        width = max(156, self.font(23, True).getlength(balloon) + 34)
        cx = min(560 - width / 2, max(width / 2 + 66, 393 if slug != "siguiente-jugada" and stage == 1 and not single else 249))
        draw.rounded_rectangle((cx-width/2, y, cx+width/2, y+49), radius=12, fill=CREAM)
        draw.polygon([(cx-10, y+42), (cx+8, y+42), (cx-12, y+60)], fill=CREAM)
        draw.text((cx, y+24), balloon, font=self.font(23, True), fill=INK, anchor="mm")


def write_manifest(results):
    lines = []
    for slug, seconds in results:
        lines.append(f"  '{slug}': {{ source: require('../assets/rutas-videos/{slug}.mp4'), "
                     f"poster: require('../assets/rutas-videos/{slug}.jpg'), seconds: {seconds} }},")
    (ROOT / "src" / "route-videos.generated.ts").write_text(
        "// Generado por scripts/generar-videos-rutas.py.\n"
        "import type { LessonVideoAsset } from './rule-video';\n\n"
        "export const routeVideos: Partial<Record<string, LessonVideoAsset>> = {\n"
        + "\n".join(lines) + "\n};\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description="Anima las sesiones de Técnica, Táctica y Psicología de BasketIQ.")
    parser.add_argument("--voice", required=True, type=Path)
    parser.add_argument("--fonts", type=Path, default=Path(os.getenv("WINDIR", "C:/Windows")) / "Fonts")
    parser.add_argument("--only", nargs="+", help="Regenera sesiones existentes sin reemplazar el manifiesto.")
    args = parser.parse_args()
    curriculum = json.loads((ROOT / "src" / "rutas-video.json").read_text(encoding="utf-8"))
    if {topic["id"] for topic in curriculum if topic["module"] == "tactica"} != TACTICS.keys():
        raise ValueError("Cada sesión táctica necesita datos de cancha.")
    known_ids = {topic["id"] for topic in curriculum}
    if len(known_ids) != len(curriculum) or (args.only and not set(args.only) <= known_ids):
        raise ValueError("Hay identificadores duplicados o desconocidos.")
    output = ROOT / "assets" / "rutas-videos"
    output.mkdir(exist_ok=True)
    voice = PiperVoice.load(str(args.voice))
    ffmpeg = get_ffmpeg_exe()
    art = RouteGraphics(args.fonts)
    with TemporaryDirectory(prefix="basketiq-rutas-", dir=output.parent) as directory, ThreadPoolExecutor(max_workers=4) as encoders:
        staging = Path(directory)
        jobs = []
        for topic in curriculum:
            slug = topic["id"]
            if args.only and slug not in args.only:
                continue
            module = topic["module"]
            mode = "3 contra 3" if slug == "espacios-tres" else "5 contra 5"
            heading = f"Táctica · {mode}" if module == "tactica" else MODULES[module]
            video = {"id": slug, "title": topic["title"], "format": "3x3" if slug == "espacios-tres" else "5x5", "heading": heading}
            labels = ("Preparación", "Ejecución", "Cómo practicar") if module == "tecnica" else ("Situación", "Qué observar", "Qué hacer después")
            parts = [
                {"title": title, "note": note, "say": speech, "label": labels[index],
                 "scene": {"stage": index, "module": module, "id": slug, "bubble": bubble[0] if bubble else None}}
                for index, (title, note, speech, *bubble) in enumerate(topic["scenes"])
            ]
            audio = staging / f"{slug}.wav"
            chapters = speak(voice, video, parts, audio, rules=False)
            jobs.append(encoders.submit(render, art, ffmpeg, staging, {"name": LEVELS[topic["level"]]}, video, audio, chapters))
        results = [job.result() for job in jobs]
        for slug, _ in results:
            for extension in (".mp4", ".jpg"):
                asset = slug + extension
                (staging / asset).replace(output / asset)
    if not args.only:
        write_manifest(results)


if __name__ == "__main__":
    main()
