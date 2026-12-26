# Sign-in and results students add

Lets students keep their ranks and lists in an account, and add their own marks, percentile and rank to help others. It's off until you set it up once, and until then everything stays in the browser. On your own computer the form shows without any setup.

## Set it up

It takes three free accounts. Do steps 1 to 3 in your browser, then one command does the rest.

1. **Supabase:** make a project at [supabase.com](https://supabase.com), in the Mumbai region. Under Project Settings, API Keys, copy the **publishable** key. The project ref is the part of the address before `.supabase.co`.
2. **Google:** in [Google Cloud](https://console.cloud.google.com/auth/clients), make a *Web application* OAuth client. Its redirect address is `https://YOUR_REF.supabase.co/auth/v1/callback`. Publish the consent screen, or only test users can sign in. Then in Supabase:
   - Under Authentication, Sign In / Providers, turn on Google and paste the client ID and secret. **Turn every other provider off**, email and anonymous included.
   - Under Authentication, URL Configuration, set the site URL to `https://anasarfeen123.github.io/collego/` and add the redirect URL `https://anasarfeen123.github.io/collego/**`, so people come back to the page they were on.
3. **Turnstile:** in [Cloudflare](https://dash.cloudflare.com/?to=/:account/turnstile), add a widget for `anasarfeen123.github.io`. Copy its site key and secret key.
4. **Run the setup** from the project folder. It asks for the keys, makes the database, deploys the function and fills in `public/config.js`:
   ```bash
   bash supabase/setup.sh
   ```
5. Before you announce it, publish the site, add one result and check that `attempts` has one row. Add another from your phone's mobile data and check that `network` is different. If it isn't, the function is seeing Supabase's address and not the visitor's, so fix that first.

The publishable key and the Turnstile site key are meant to be public. Never put the secret or service role key, the Google secret or the Turnstile secret in a file or a chat.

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

## Results for a new year

A new year opens by itself. Each exam takes results from the day after its last paper, going by `LIVE` in `public/check.js`. A test fails if those days stop matching the dates in `public/exams.js`. Once a year, after counselling, move `year`, `opens` and `days` on to the next one, then run `npm run sync` and deploy the function again.

New papers can be very different, so a surprising result is held for you to look at, not refused. If many are held for the same reason, the paper really was different.

`python3 tools/read_student_results.py 2027` saves what students reported into `data/students-2027.csv`, rounded and only where at least 5 people agree.

VITEEE has no official cutoffs, so its reports matter most. For the yearly update, this gives rounded ranks with no names:

```sql
select public.roughly(rank) as rank, campus, branch, category from public.results
where exam = 'vit' and year = 2027 and status = 'ok' order by 2, 3, 4, 1;
```

## Review what's held

In Supabase's table editor, open `results`, filter `status` to `held` and read `why`. Change `status` to `ok` or `refused`.

## Privacy

It stores the Google account's email (in `auth.users`), the ranks and choices people keep in their account (in `profiles`, which only they can read), any result they add, and for up to a week a keyed hash of the network, which a job clears every hour (`pg_cron`). People can delete one result or everything from the form. Many students are under 18, and India's data protection law asks for a parent's consent for them, so read up on that before switching this on.

## Tests

`npm test` covers the checks and the function. For the database rules, on an empty Postgres:

```bash
cat tests/supabase-stub.sql supabase/migrations/*.sql tests/results.sql | psql -v ON_ERROR_STOP=1
```
