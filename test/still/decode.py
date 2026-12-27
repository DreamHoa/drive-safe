# Picture file (stdin) -> width, height (2 x uint32) and raw RGBA (stdout). Used by dom.mjs.
import sys, io, struct
from PIL import Image
im = Image.open(io.BytesIO(sys.stdin.buffer.read())).convert('RGBA')
sys.stdout.buffer.write(struct.pack('<II', *im.size) + im.tobytes())
