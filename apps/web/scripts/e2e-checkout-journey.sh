#!/usr/bin/env bash
# End-to-end API round-trip for the checkout-to-chat handoff.
# Owner review 2026-12-16: proves server-side data path.
# UI pixel rendering still requires an actual browser.

set -euo pipefail

BASE="${BASE:-http://localhost:3000}"
COOKIES="./.e2e-cookies.txt"
BODY="./.e2e-body.json"

echo "== STEP 1: POST /api/im-chat/checkout =="
curl -s -c "$COOKIES" -o "$BODY" -w "HTTP %{http_code}\n" \
  -X POST "$BASE/api/im-chat/checkout" \
  -H 'content-type: application/json' \
  --data '{
    "guest_contact": {
      "name": "Jane E2E",
      "email": "jane.e2e@example.com",
      "phone_country_iso": "GB",
      "phone_country_prefix": "+44",
      "phone_national": "7700900123",
      "consent_privacy": true
    },
    "items": [
      {
        "id": "sku-teak-1",
        "name": "Teak Branch Floor Lamp",
        "supplier_display_name": "Wisanka",
        "price_minor": 5600,
        "currency": "GBP",
        "quantity": 2,
        "variants": ["Natural", "45 cm"],
        "image_url": null
      },
      {
        "id": "sku-rattan-2",
        "name": "Rattan Pendant",
        "supplier_display_name": "Pengrajin B",
        "price_minor": 180000,
        "currency": "IDR",
        "quantity": 1,
        "variants": [],
        "image_url": null
      }
    ],
    "notes": "Prefer natural finish.",
    "idempotency_key": "e2e-key-aaaaaaaa1"
  }'

CONV_ID=$(node -e 'const j=JSON.parse(require("fs").readFileSync("'"$BODY"'"));process.stdout.write(j.conversation_id||"")')
echo "conversation_id=$CONV_ID"
echo "cookie file:"
grep im-chk-active "$COOKIES" || echo "(no cookie)"

echo ""
echo "== STEP 2: idempotent replay (same key) =="
curl -s -b "$COOKIES" -o "$BODY" -w "HTTP %{http_code}\n" \
  -X POST "$BASE/api/im-chat/checkout" \
  -H 'content-type: application/json' \
  --data '{
    "guest_contact": {
      "name": "Jane E2E",
      "email": "jane.e2e@example.com",
      "phone_country_iso": "GB",
      "phone_country_prefix": "+44",
      "phone_national": "7700900123",
      "consent_privacy": true
    },
    "items": [
      {
        "id": "sku-teak-1",
        "name": "Teak Branch Floor Lamp",
        "supplier_display_name": "Wisanka",
        "price_minor": 5600,
        "currency": "GBP",
        "quantity": 2,
        "variants": ["Natural", "45 cm"],
        "image_url": null
      }
    ],
    "idempotency_key": "e2e-key-aaaaaaaa1"
  }'
REPLAY_ID=$(node -e 'const j=JSON.parse(require("fs").readFileSync("'"$BODY"'"));process.stdout.write(j.conversation_id||"")')
REPLAY=$(node -e 'const j=JSON.parse(require("fs").readFileSync("'"$BODY"'"));process.stdout.write(String(j.idempotent_replay||false))')
echo "replay_conversation_id=$REPLAY_ID (expected $CONV_ID)"
echo "idempotent_replay=$REPLAY"

echo ""
echo "== STEP 3: buyer GET via cookie =="
curl -s -b "$COOKIES" -o "$BODY" -w "HTTP %{http_code}\n" \
  "$BASE/api/im-chat/conversations/$CONV_ID"
node -e 'const j=JSON.parse(require("fs").readFileSync("'"$BODY"'"));console.log("messages=",j.conversation.messages.length,"status=",j.conversation.status,"cart_lines=",(j.conversation.cart_snapshot||[]).length,"notes=",JSON.stringify(j.conversation.cart_notes),"reason=",j.conversation.routing.reason)'

echo ""
echo "== STEP 4: HQ reply =="
curl -s -o "$BODY" -w "HTTP %{http_code}\n" \
  -X POST "$BASE/api/hq-dev/enquiries/$CONV_ID/reply" \
  -H 'content-type: application/json' \
  --data '{"message":"Thanks Jane — teak in stock, 3-week lead on the pendant.","author_name":"HQ sales"}'
node -e 'const j=JSON.parse(require("fs").readFileSync("'"$BODY"'"));console.log("ok=",j.ok,"status=",j.conversation&&j.conversation.status)'

echo ""
echo "== STEP 5: buyer GET again — sees HQ reply =="
curl -s -b "$COOKIES" -o "$BODY" -w "HTTP %{http_code}\n" \
  "$BASE/api/im-chat/conversations/$CONV_ID"
node -e 'const j=JSON.parse(require("fs").readFileSync("'"$BODY"'"));const last=j.conversation.messages[j.conversation.messages.length-1];console.log("total_messages=",j.conversation.messages.length,"status=",j.conversation.status,"last_author=",last.author_kind,"last_body=",JSON.stringify(last.body.slice(0,60)))'

echo ""
echo "== STEP 6: buyer sends reply (cookie-auth, no bearer header) =="
curl -s -b "$COOKIES" -o "$BODY" -w "HTTP %{http_code}\n" \
  -X POST "$BASE/api/im-chat/conversations/$CONV_ID/messages" \
  -H 'content-type: application/json' \
  --data '{"message":"Great — please invoice the teak."}'
node -e 'const j=JSON.parse(require("fs").readFileSync("'"$BODY"'"));console.log("ok=",j.ok,"total_messages=",j.conversation&&j.conversation.messages.length)'

echo ""
echo "== STEP 7: recovery via /active (cookie carries it) =="
curl -s -b "$COOKIES" -o "$BODY" -w "HTTP %{http_code}\n" \
  "$BASE/api/im-chat/checkout/active"
node -e 'const j=JSON.parse(require("fs").readFileSync("'"$BODY"'"));console.log("ok=",j.ok,"conversation_id=",j.conversation_id,"messages=",j.conversation&&j.conversation.messages.length)'

echo ""
echo "== STEP 8: fresh client (no cookie) /active returns 204 =="
curl -s -o "$BODY" -w "HTTP %{http_code}\n" "$BASE/api/im-chat/checkout/active"

echo ""
echo "== STEP 9: unauthorised buyer GET (wrong cookie) =="
echo "bad.cookie=notarealid.notatoken" > "$COOKIES.bad"
echo "localhost	FALSE	/	FALSE	0	im-chk-active	bad.cookie" > "$COOKIES.bad2"
curl -s -o "$BODY" -w "HTTP %{http_code}\n" \
  -H "cookie: im-chk-active=notarealid.notatoken" \
  "$BASE/api/im-chat/conversations/$CONV_ID"

echo ""
echo "== STEP 10: HQ enquiry page renders (200) + mentions customer + cart =="
curl -s -o "$BODY" -w "HTTP %{http_code}\n" "$BASE/hq/enquiries/$CONV_ID"
if grep -q "Jane E2E" "$BODY" && grep -q "Teak Branch Floor Lamp" "$BODY" && grep -q "Rattan Pendant" "$BODY" && grep -q "cart enquiry" "$BODY"; then
  echo "hq_page_contains: name=yes, item1=yes, item2=yes, routing_reason=yes"
else
  echo "hq_page_contains: name=$(grep -c 'Jane E2E' "$BODY") item1=$(grep -c 'Teak Branch Floor Lamp' "$BODY") item2=$(grep -c 'Rattan Pendant' "$BODY") reason=$(grep -c 'cart enquiry' "$BODY")"
fi
if grep -q "Prefer natural finish" "$BODY"; then
  echo "hq_page_contains: buyer_note=yes"
else
  echo "hq_page_contains: buyer_note=no (body lacks note copy)"
fi

rm -f "$COOKIES" "$COOKIES.bad" "$COOKIES.bad2" "$BODY"
echo ""
echo "== E2E JOURNEY COMPLETE =="
