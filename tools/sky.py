#!/usr/bin/env python3
"""Makes assets/sky/stars.bin, the stars behind the Earth in God's Eye.

Every star a person can see without a telescope: 5,044 of them, from the list
the app carries (d3-celestial, BSD 3-Clause). Four little-endian 16-bit
numbers a star: right ascension minus 180, declination, how bright it looks
(magnitude) and its colour (B-V), each times 100.

Usage: python3 tools/sky.py <the app's ui/vendor/sky/sky-data.mjs>
"""
import pathlib
import re
import struct
import sys

text = pathlib.Path(sys.argv[1]).read_text()
rows = [float(n) for n in re.search(r"export const STARS=\[([^\]]+)\]", text).group(1).split(",")]
stars = [rows[i:i + 4] for i in range(0, len(rows), 4)]
out = b"".join(struct.pack("<4h", round((ra - 180) * 100), round(dec * 100), round(mag * 100), round(bv * 100)) for ra, dec, mag, bv in stars)
pathlib.Path(__file__).resolve().parent.parent.joinpath("assets/sky/stars.bin").write_bytes(out)
print(len(stars), "stars,", len(out), "bytes")
