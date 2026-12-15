"""Verify each page's HTML carries the catalogue's per-variant price upcharge values."""
import re
import json

# Expected per-variant GBP pence (minor) from the catalogue overrides observed earlier:
#   soldering   60W=469  110W=658
#   clamp       single-variant (no per-variant price)
#   socket-wr   24t=637  72t=751
#   hex-key     Medium=398  Extra long=469
#   socket-dr   24t=1231  72t=1416
expected = {
    'adjustable-digital-soldering-iron-60w': [('60W', 469), ('110W', 658)],
    'digital-clamp-multimeter-600a-ncv': [('(single-variant)', 1556)],
    'socket-wrench-set-12pc-half-inch-drive': [('24-tooth', 637), ('72-tooth', 751)],
    'hex-key-set-9pc-s2-steel-ball-point': [('Medium', 398), ('Extra long', 469)],
    'socket-and-drill-bit-kit-53pc-quarter-inch': [('24-tooth', 1231), ('72-tooth', 1416)],
}

lines = []
for slug, variants in expected.items():
    with open(f'.verify-2026-12-15/{slug}.html', 'rb') as f:
        body = f.read().decode('utf-8', 'replace')
    lines.append('=== ' + slug + ' ===')
    for label, pence in variants:
        # Candidate formats: "£4.69", "£6.58", "469", "658", "4.69", "6.58"
        gbp_major = pence / 100.0
        candidates = [
            f'{gbp_major:.2f}',
            str(pence),
            f'{pence:,}',
        ]
        found_candidates = {c: body.count(c) for c in candidates}
        label_present = label in body if label != '(single-variant)' else True
        lines.append(f'  {label}: label_in_body={label_present}  price_candidates={found_candidates}')

out = '\n'.join(lines)
with open('.verify-2026-12-15/audit_variant_prices_out.txt', 'w', encoding='utf-8') as f:
    f.write(out)
print('WROTE', len(lines), 'lines')
