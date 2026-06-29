import json
import os
import tempfile
from PIL import Image, ImageDraw, ImageFont
import models


STAMP_LABELS = {
    "good": "👍 よくできた",
    "nice": "✨ すごい",
    "love": "❤️ 大好き",
    "wow": "😲 びっくり",
    "cheer": "📣 応援してるよ",
}

W, H = 1080, 1080
ACCENT = "#4A90D9"
DARK = "#1A1A2E"
GRAY = "#888888"
BG = "#FAFAF7"
LIGHT = "#E8F4FF"


def _load_fonts():
    candidates = [
        "C:/Windows/Fonts/YuGothB.ttc",
        "C:/Windows/Fonts/meiryo.ttc",
        "C:/Windows/Fonts/msgothic.ttc",
        "arial.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return (
                    ImageFont.truetype(path, 80),
                    ImageFont.truetype(path, 48),
                    ImageFont.truetype(path, 36),
                    ImageFont.truetype(path, 26),
                )
            except Exception:
                continue
    default = ImageFont.load_default()
    return default, default, default, default


def generate_card(record: models.StudyRecord, username: str, style: str = "simple") -> str:
    img = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(img)
    font_lg, font_md, font_sm, font_xs = _load_fonts()

    # Header
    draw.rectangle([0, 0, W, 130], fill=ACCENT)
    draw.text((54, 32), "Study Log", fill="white", font=font_md)
    draw.text((W - 54, 32), record.date, fill="white", font=font_sm, anchor="ra")

    # Username
    draw.text((54, 170), f"@{username}", fill=GRAY, font=font_sm)

    # Big time
    hours, mins = divmod(record.total_minutes, 60)
    time_str = f"{hours}h {mins:02d}min" if hours else f"{mins}min"
    draw.text((54, 230), "TODAY", fill=GRAY, font=font_sm)
    draw.text((54, 280), time_str, fill=DARK, font=font_lg)

    y = 420
    subjects = json.loads(record.subjects_json or "{}")

    if style == "detail" and subjects:
        for subject, minutes in subjects.items():
            ratio = minutes / max(record.total_minutes, 1)
            bar_w = int(ratio * 380)
            draw.text((54, y), subject, fill=DARK, font=font_sm)
            draw.rectangle([260, y + 8, 640, y + 34], fill="#D0D0D0")
            draw.rectangle([260, y + 8, 260 + bar_w, y + 34], fill=ACCENT)
            h2, m2 = divmod(minutes, 60)
            label = f"{h2}h {m2:02d}min" if h2 else f"{m2}min"
            draw.text((660, y), label, fill=GRAY, font=font_sm)
            y += 64

    # Comment
    if record.comment:
        draw.line([54, y + 20, W - 54, y + 20], fill="#D0D0D0", width=2)
        draw.text((54, y + 40), f'"{record.comment}"', fill=DARK, font=font_sm)
        y += 120

    # Footer
    draw.rectangle([0, H - 90, W, H], fill="#EFEFEC")
    draw.text((54, H - 62), "#勉強記録  #StudyCard", fill=GRAY, font=font_xs)
    draw.text((W - 54, H - 62), "StudyCard", fill=ACCENT, font=font_xs, anchor="ra")

    path = os.path.join(tempfile.gettempdir(), f"studycard_{record.id}_{record.date}.png")
    img.save(path, "PNG")
    return path
