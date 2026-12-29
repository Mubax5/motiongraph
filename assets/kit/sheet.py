"""python sheet.py opening [columns] : the stills of a shot on one sheet, out/film/sheet.png"""
import glob, pathlib, sys
from PIL import Image
name, wide = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 2
files = sorted(glob.glob(f'out/film/{name}-*.png'), key=lambda f: float(f.rsplit('-', 1)[1][:-4]))
if not files: sys.exit('no stills called ' + name)
w = 1920 // wide; h = w * 9 // 16
sheet = Image.new('RGB', (w * wide, h * -(-len(files) // wide)))
for i, f in enumerate(files): sheet.paste(Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS), (i % wide * w, i // wide * h))
sheet.save('out/film/sheet.png')
