import io
import json
import math
import sys
import wave
from pathlib import Path
from runpy import run_path


common = run_path(str(Path(__file__).with_name("generar-videos-reglas.py")))
voice_path, output_path = map(Path, sys.argv[1:])
story = json.loads(sys.stdin.buffer.read().decode("utf-8"))
voice = common["PiperVoice"].load(str(voice_path))
fps = common["FPS"]
rate = voice.config.sample_rate
intro = {"heading": story["title"], "tag": "LA JUGADA DE HOY", "say": story["intro"],
         "mode": "intro", "scene": [0, 0]}
config = common["SynthesisConfig"](length_scale=1.02)
chapters = []
audio = []
frame_count = 0
sample_count = 0

for chapter in [intro, *story["chapters"]]:
    captions = []
    for index, line in enumerate(common["caption_chunks"](chapter["say"])):
        spoken = line.replace("Spain pick and roll", "Espéin pic and rol").replace("Horns", "Jorns")
        buffer = io.BytesIO()
        with wave.open(buffer, "wb") as wav:
            voice.synthesize_wav(spoken, wav, syn_config=config)
        buffer.seek(0)
        with wave.open(buffer, "rb") as wav:
            if (wav.getnchannels(), wav.getsampwidth(), wav.getframerate()) != (1, 2, rate):
                raise ValueError("Formato de voz inesperado.")
            pcm = wav.readframes(wav.getnframes())
        lead = round(rate * (0.18 if index == 0 else 0.045))
        tail = round(rate * (0.28 if line[-1] in ".!?" else 0.10))
        frames = math.ceil((lead + len(pcm) // 2 + tail) * fps / rate)
        target_samples = round((frame_count + frames) * rate / fps)
        padding = target_samples - sample_count - lead - len(pcm) // 2
        audio.append(bytes(lead * 2) + pcm + bytes(max(0, padding) * 2))
        captions.append({"text": line, "seconds": frames / fps})
        sample_count = target_samples
        frame_count += frames
    chapters.append({**chapter, "seconds": sum(caption["seconds"] for caption in captions), "captions": captions})

if frame_count < common["MIN_SECONDS"] * fps:
    raise ValueError(f"El video {story['id']} debe durar al menos {common['MIN_SECONDS']} segundos.")
with wave.open(str(output_path), "wb") as wav:
    wav.setparams((1, 2, rate, 0, "NONE", "not compressed"))
    wav.writeframes(b"".join(audio))
print(json.dumps({"fps": fps, "frames": frame_count, "chapters": chapters, "ffmpeg": common["get_ffmpeg_exe"]()}, ensure_ascii=True))
