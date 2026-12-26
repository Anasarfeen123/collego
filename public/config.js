// Where students' results go. All three are public by design; the secrets live in Supabase. Leave them empty to switch the feature off.
// supabase/README.md explains how to get them.
export const SUPABASE_URL = '';
export const SUPABASE_KEY = '';
export const TURNSTILE_KEY = '';
// Counting how the site gets used, with no way to tell who anyone is (see usage.js). A PostHog project of Collego's own: its public "phc_" key, and https://eu.i.posthog.com or https://us.i.posthog.com. Empty means off.
export const USAGE_HOST = 'https://us.i.posthog.com';
export const USAGE_KEY = 'phc_nhoUjdNEYchtWB35RfcRxg4w8PeWjJNFoHFvRxjRbdyM';
// Where people can send money, on the Support us page. Everyone can see both, and the name should be the one a UPI app shows. If your UPI ID is your phone number, make another in your UPI app first. An empty ID leaves payments out, and an empty name asks people to check the ID instead. Run tools/build_upi.py after a change, to redraw the QR code.
export const UPI_ID = 'codecrusader07@okaxis';
export const UPI_NAME = '';
