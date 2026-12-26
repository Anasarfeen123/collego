#!/usr/bin/env bash
# Switches sign-in on, once you have the keys. Run it from the project folder: bash supabase/setup.sh
# supabase/README.md says where each key comes from. Secrets go straight to Supabase and are never written to a file.
set -euo pipefail
cd "$(dirname "$0")/.."
SITE=https://anasarfeen123.github.io
read -rp 'Supabase project ref (the part before .supabase.co): ' REF
[[ $REF =~ ^[a-z0-9]{20}$ ]] || { echo 'That should be 20 letters and numbers.'; exit 1; }
read -rp 'Supabase publishable or anon key: ' KEY
case $KEY in
  sb_publishable_*) ;;
  sb_secret_*) echo 'That is the SECRET key. Never paste it here. Use the publishable one.'; exit 1;;
  *.*.*) node -e 'const p = JSON.parse(Buffer.from(process.argv[1].split(".")[1], "base64url")); if (p.role !== "anon") { console.log("That is not the anon key. Never paste the service role key here."); process.exit(1); }' "$KEY";;
  *) echo "That doesn't look like a Supabase key."; exit 1;;
esac
read -rp 'Turnstile site key (starts with 0x): ' TURNSTILE
[[ $TURNSTILE =~ ^0x[A-Za-z0-9_-]+$ ]] || { echo "That doesn't look like a Turnstile site key."; exit 1; }
read -rsp 'Turnstile secret key (hidden as you type): ' HUSH; echo
[[ $HUSH =~ ^0x[A-Za-z0-9_-]+$ && $HUSH != "$TURNSTILE" ]] || { echo 'That should be the secret key, not the site key.'; exit 1; }

npx --yes supabase login
npx supabase link --project-ref "$REF"
npx supabase db push
npm run -s sync
ENVFILE=$(mktemp); trap 'rm -f "$ENVFILE"' EXIT; chmod 600 "$ENVFILE"
printf 'TURNSTILE_SECRET=%s\nALLOWED_ORIGINS=%s\n' "$HUSH" "$SITE" > "$ENVFILE"
# Kept if it's already there, because changing it makes a week of network codes stop matching.
npx supabase secrets list | grep -q NETWORK_SECRET || printf 'NETWORK_SECRET=%s\n' "$(openssl rand -hex 32)" >> "$ENVFILE"
npx supabase secrets set --env-file "$ENVFILE"
npx supabase functions deploy results
node - "$REF" "$KEY" "$TURNSTILE" <<'JS'
const fs = require('fs'), [ref, key, turnstile] = process.argv.slice(2), file = 'public/config.js'; let s = fs.readFileSync(file, 'utf8');
for (const [name, value] of [['SUPABASE_URL', `https://${ref}.supabase.co`], ['SUPABASE_KEY', key], ['TURNSTILE_KEY', turnstile]]) s = s.replace(new RegExp(`(${name} = )'[^']*'`), (_, a) => `${a}'${value}'`);
fs.writeFileSync(file, s);
JS
echo
echo 'Done. public/config.js has the three public keys. Nothing is live until you publish it.'
