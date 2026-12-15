import re
with open('src/lib/im-cart/mock-catalogue.ts', 'r', encoding='utf-8') as f:
    t = f.read()
slugs = [
    'adjustable-digital-soldering-iron-60w',
    'digital-clamp-multimeter-600a-ncv',
    'socket-wrench-set-12pc-half-inch-drive',
    'hex-key-set-9pc-s2-steel-ball-point',
    'socket-and-drill-bit-kit-53pc-quarter-inch',
]
offsets = []
for s in slugs:
    m = re.search(r"id:\s*'" + re.escape(s) + r"'", t)
    if m:
        offsets.append((m.start(), s))
offsets.sort()
blocks = []
for i, (off, s) in enumerate(offsets):
    end = offsets[i + 1][0] if i + 1 < len(offsets) else off + 8000
    blocks.append((s, t[off:end]))
suspects = [
    'certified', 'guaranteed', 'supplier-backed', 'manufacturer-backed',
    'premium', 'professional', 'authentic', 'genuine', 'warranty',
    'warranted', 'iso ', 'ce mark', 'halal', 'ready to ship',
    'in stock now', 'best quality', 'highest quality', 'military-grade',
    'bsi ', 'sni ', 'patented', 'exclusive',
]
lines = []
for slug, block in blocks:
    low = block.lower()
    hits = []
    for p in suspects:
        if p in low:
            i = low.find(p)
            snip = block[max(0, i - 60):i + 100].replace('\n', ' ')
            hits.append((p, snip[:200]))
    if hits:
        lines.append('=== ' + slug + ' ===')
        for p, snip in hits:
            try:
                lines.append('  ' + repr(p) + ': ' + snip)
            except Exception:
                lines.append('  ' + repr(p) + ': (snippet encode error)')
    else:
        lines.append('=== ' + slug + ' === clean')
with open('.verify-2026-12-15/audit_catalogue_out.txt', 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines))
print('WROTE', len(lines), 'lines')
