# Sign-in and results students add

Lets students keep their ranks and lists in an account, and add their own marks, percentile and rank to help others. It's off until you set it up once, and until then everything stays in the browser. On your own computer the form shows without any setup.

It takes a Supabase project, a Google sign-in key and a Cloudflare Turnstile key, and all three have free plans.

## Set it up

1. **Supabase:** make a project at [supabase.com](https://supabase.com), then from this folder's parent run:
   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT
   npx supabase db push
   ```
2. **Google:** in [Google Cloud](https://console.cloud.google.com/auth/clients), make a *Web application* OAuth client. Its redirect address is `https://YOUR_PROJECT.supabase.co/auth/v1/callback`. Put the client ID and secret into Supabase under Authentication, Sign In / Providers, Google. **Turn every other provider off**, email and anonymous included.
3. **Where people come back to:** in Supabase under Authentication, URL Configuration, set the site URL to `https://anasarfeen123.github.io/collego/` and add the redirect URL `https://anasarfeen123.github.io/collego/**`, so people come back to the exam page they were on.
4. **Turnstile:** only needed for adding results. Without it, signing in still works. In [Cloudflare](https://dash.cloudflare.com/?to=/:account/turnstile), add a widget for `anasarfeen123.github.io`.
5. **Secrets and function:**
   ```bash
   npx supabase secrets set TURNSTILE_SECRET=... NETWORK_SECRET=$(openssl rand -hex 32) ALLOWED_ORIGINS=https://anasarfeen123.github.io
   npm run sync && npx supabase functions deploy results
   ```
6. Put the project URL, the **anon / publishable** key and the Turnstile **site** key in `public/config.js`. Those three are meant to be public. Never put the service role key or either secret there.
7. Before you announce it, add one result from the live site and check that `attempts` has one row. Add another from your phone's mobile data and check that `network` is different. If it isn't, the function is seeing Supabase's address and not the visitor's, so fix that first.

## Updating it later

After pulling changes to `supabase/`, run `npx supabase db push` for the database, then `npm run sync && npx supabase functions deploy results` for the function.

## How it stops fakes

| Problem | What happens |
|---|---|
| Bots | Turnstile is checked on the server before anything else is looked at |
| Someone calling the database directly | They can only read and delete their own results. Only the function can add one. |
| Made-up numbers | The same checks run on the page and the server. A rank that doesn't fit the marks or percentile is refused. A surprising percentile is held. |
| Adding twice | One result per person for each exam sitting. Adding again replaces it. |
| Many accounts from one place | From the fourth account on a network in a week, results are held. They aren't blocked, because hostels, coaching centres and mobile networks share one address. |
| Hammering it | 10 tries a day per person, 40 an hour per network |
| One lie changing the figures | Students see the middle half of the answers, rounded, and only with 5 or more people. The number of people is rounded down to a multiple of 5, so nobody's exact rank can be picked out. |

None of this stops a patient group with lots of real Google accounts on different networks. That's why these figures stay separate from the official ones.

## Review what's held

In Supabase's table editor, open `results`, filter `status` to `held` and read `why`. Change `status` to `ok` or `refused`.

## Privacy

It stores the Google account's email (in `auth.users`), the ranks and choices people keep in their account (in `profiles`, which only they can read), any result they add, and for up to a week a keyed hash of the network, which a job clears every hour (`pg_cron`). People can delete one result or everything from the form. Many students are under 18, and India's data protection law asks for a parent's consent for them, so read up on that before switching this on.

## Tests

`npm test` covers the checks and the function. For the database rules, on an empty Postgres:

```bash
cat tests/supabase-stub.sql supabase/migrations/*.sql tests/results.sql | psql -v ON_ERROR_STOP=1
```
