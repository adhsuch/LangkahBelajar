"""Generate development-time Indonesian MP3 assets; no TTS service is called at runtime.

Install edge-tts separately, then run this script and `npm run audio:sync`.
The input is the existing AUDIO_SCRIPT.csv read_as column, never user/child data.
"""
import argparse
import asyncio
import csv
import json
import hashlib
from datetime import datetime, timezone
from importlib.metadata import version
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / "apps/web/public/audio/id"

async def generate(voice, rate):
    rows = list(csv.DictReader((ROOT / "docs/AUDIO_SCRIPT.csv").open(encoding="utf-8-sig", newline="")))
    fingerprint = hashlib.sha256(json.dumps([(row["file"], row["read_as"]) for row in rows], ensure_ascii=False, separators=(",", ":")).encode()).hexdigest()
    settings = {"voice": voice, "rate": rate, "generatorVersion": version("edge-tts"), "sourceFingerprint": fingerprint}
    provenance_file = AUDIO / "PROVENANCE.json"
    existing_audio = any(AUDIO.glob("*.mp3"))
    metadata = json.loads(provenance_file.read_text()) if existing_audio and provenance_file.exists() else None
    if existing_audio and (metadata is None or any(metadata.get(key) != value for key, value in settings.items())):
        raise ValueError("Existing audio has different or missing source/settings provenance. Regenerate the pack in a clean audio directory.")
    metadata = metadata or {"kind": "synthetic-speech", "language": "id-ID", "generator": "edge-tts", "source": "docs/AUDIO_SCRIPT.csv read_as", "generatedOn": datetime.now(timezone.utc).date().isoformat(), "runtimeTtsDependency": False, **settings}
    provenance_file.write_text(json.dumps(metadata, indent=2) + "\n")
    semaphore = asyncio.Semaphore(2)
    done = 0
    async def clip(row):
        nonlocal done
        target = AUDIO / row["file"]
        if target.parent != AUDIO or target.suffix != ".mp3":
            raise ValueError("Invalid audio output filename")
        async with semaphore:
            if not target.exists() or target.stat().st_size == 0:
                temporary = target.with_suffix(".part")
                for attempt in range(3):
                    try:
                        await edge_tts.Communicate(row["read_as"], voice, rate=rate).save(str(temporary))
                        if temporary.stat().st_size < 1000:
                            raise ValueError("Generated audio is unexpectedly short")
                        temporary.replace(target)
                        break
                    except Exception:
                        temporary.unlink(missing_ok=True)
                        if attempt == 2:
                            raise
                        await asyncio.sleep(2 * (attempt + 1))
            done += 1
            print(f"{done}/{len(rows)} {target.name}", flush=True)
    await asyncio.gather(*(clip(row) for row in rows))
    metadata["generationComplete"] = True
    provenance_file.write_text(json.dumps(metadata, indent=2) + "\n")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--voice", default="id-ID-GadisNeural")
    parser.add_argument("--rate", default="-15%")
    args = parser.parse_args()
    asyncio.run(generate(args.voice, args.rate))
