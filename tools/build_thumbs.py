"""Makes the small copies in public/photos/small/ that phones and thumbnails use. Needs Pillow. Run it after adding photos.

    python3 tools/build_thumbs.py
"""
import pathlib
from PIL import Image
PHOTOS = pathlib.Path(__file__).parent.parent / 'public/photos'; SMALL = PHOTOS / 'small'; WIDTH = 480
SMALL.mkdir(exist_ok=True); names = {p.name for p in PHOTOS.glob('*.webp')}
for old in SMALL.glob('*.webp'):
    if old.name not in names: old.unlink()
for name in sorted(names):
    if (SMALL / name).exists(): continue
    with Image.open(PHOTOS / name) as im: im.convert('RGB').resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS).save(SMALL / name, quality=70, method=6)
print(len(names), 'photos,', sum(p.stat().st_size for p in SMALL.glob('*.webp')) // 1024, 'KB of small copies')
