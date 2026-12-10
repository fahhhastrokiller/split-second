# Putting Split Second online

This gets your app onto a public web address anyone can visit. It uses two free
accounts: **GitHub** (stores your code) and **Render** (runs it). Plan ~20
minutes the first time.

The code is already prepared — you just click through the account steps that
have to be done by you (they need your own login).

---

## Step 1 — Put the code on GitHub

1. Make a free account at https://github.com if you don't have one.
2. Create a new **empty** repository (the green "New" button). Name it
   `split-second`. Leave "Add a README" unchecked. Private is fine.
3. GitHub shows you a page of commands. You only need the "push an existing
   repository" part. In this folder, run (replace `YOUR-USERNAME`):

   ```
   git remote add origin https://github.com/YOUR-USERNAME/split-second.git
   git branch -M main
   git push -u origin main
   ```

   (I've already run `git init` and made the first commit for you, so these
   three lines are all that's left.)

Your `.env` secret and the accounts database are **not** uploaded — they're
gitignored. Good.

---

## Step 2 — Deploy on Render

1. Make a free account at https://render.com. Sign up **with GitHub** — it makes
   the next step one click.
2. Click **New +** → **Blueprint**.
3. Pick your `split-second` repo. Render finds `render.yaml` and shows the plan.
4. Click **Apply**. It installs and starts the server (first build ~2–3 min).
5. When it's live, Render gives you a URL like
   `https://split-second.onrender.com`. **That's your app on the internet.**
   Send it to a friend.

### (Optional) Turn on the high-quality photo scan
In Render → your service → **Environment** → add a variable:
`ANTHROPIC_API_KEY` = a key from https://console.anthropic.com (one that starts
with `sk-ant-api03-`). Without it, scanning still works via free local OCR.

### (Optional) Turn on account recovery ("Forgot password")
The app already shows a "Forgot password?" link and a recovery-email banner.
To actually send the reset emails, add an email provider:

1. Make a free account at https://resend.com and create an API key (starts
   with `re_`).
2. In Render → your service → **Environment**, add:
   - `RESEND_API_KEY` = your `re_...` key
   - `MAIL_FROM` = `Split Second <onboarding@resend.dev>` (works with no setup;
     use your own verified domain later for better deliverability)

Without these, the Forgot-password screen politely says recovery isn't set up
yet — nothing breaks, and no email is faked.

---

## About the free plan (read this)

The free Render plan is perfect for launching and seeing if people like it, with
two trade-offs:

- **It sleeps after 15 minutes of no visitors.** The next visitor waits ~30
  seconds while it wakes up. Fine for testing; annoying at scale.
- **Accounts reset when you redeploy.** The free plan has no permanent disk, so
  the `db.json` that holds user accounts starts empty again on each new deploy.

**Both are fixed the same way, when you're ready:** give it a permanent disk.
Open `render.yaml`, follow the commented instructions at the bottom (change
`plan: free` to `plan: starter`, uncomment the `disk:` block and the `DATA_DIR`
variable), push, and Render keeps all accounts forever. The starter plan is a
few dollars a month — worth it the moment you have real users whose accounts
you don't want to lose.

**Recommendation:** launch free today. Flip on the disk the day someone you
don't know signs up.

---

## Other hosts

Render isn't the only option — Railway and Fly.io also run this app. Render is
the most beginner-friendly, so start there. If you outgrow it, the same code
moves without changes (it reads `PORT`, `JWT_SECRET`, `ANTHROPIC_API_KEY` and
`DATA_DIR` from the environment, which every host supports).
