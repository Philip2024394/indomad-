import re
with open('.verify-2026-12-15/socket-wrench-set-12pc-half-inch-drive.html', 'rb') as f:
    body = f.read().decode('utf-8', 'replace')

# Find <button ... 24-tooth or 72-tooth
out = []
for m in re.finditer(r'<button[^>]*>([^<]*(?:24-tooth|72-tooth)[^<]*)', body):
    out.append('BUTTON: ' + m.group(0)[:300])

# Any rendered DOM with variant labels (skip JSON payloads detected by backslashed quotes)
for m in re.finditer(r'(24-tooth|72-tooth)', body):
    i = m.start()
    around = body[max(0, i-15):i+50]
    if chr(92) + chr(34) in around:  # skip JSON escaped
        continue
    out.append('DOM: ' + body[max(0, i-120):i+140])
    out.append('---')

# Prices near variant labels in rendered DOM
for m in re.finditer(r'£([0-9.,]+)', body):
    i = m.start()
    out.append('PRICE: ' + body[max(0, i-200):i+50])
    out.append('---')

with open('.verify-2026-12-15/find_variant_buttons_out.txt', 'w', encoding='utf-8') as f:
    f.write('\n'.join(out[:30]))
print('WROTE', min(30, len(out)), 'of', len(out), 'items')
