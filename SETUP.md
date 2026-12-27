# Setup

**Where this copy stands (December 27, 2026):** steps 1 to 6 are done. The website is online at https://coco08161.github.io/key-club-scrapbook/ and the editor is at https://coco08161.github.io/key-club-scrapbook/admin.html. **Start at step 7.** Steps 1 to 6 stay here in case the club ever needs to set it up again.

You do this once. You need a computer and an email address the club will keep, because officers change every year. A shared club address is best.

## 1. Make the Supabase project

1. Go to https://supabase.com and create a free account.
2. Create a new project. Pick a region close to your school and let it make a strong database password. Save that password somewhere safe. The website never uses it.
3. Wait until the project is ready.

## 2. Create the database

1. In Supabase, open **SQL Editor**.
2. Open `supabase/setup.sql` from this folder in Notepad, copy all of it, paste it and press **Run**.
3. If Supabase shows "Potential issues detected", choose **Run and enable RLS**. The warning is about the lines that replace the file's own access rules.
4. The result should start with "Setup finished".

It is safe to run the file again. It never deletes content.

## 3. Turn off "Confirm email"

Open https://supabase.com/dashboard/project/_/auth/providers, turn off **Confirm email** under **User Signups** and press **Save changes**. Leave **Allow new users to sign up** on, because invites need it.

Why: the free plan only sends email to people on the Supabase account itself, so a confirmation email would never reach your officers. The site is still safe without it, because an account does nothing until someone uses a one-time invite link made for that exact email.

## 4. Make yourself the first administrator

1. Open https://supabase.com/dashboard/project/_/auth/users, press **Add user**, then **Create new user**. Type your email and a new password with at least 10 characters. Leave **Auto confirm user?** checked.
2. Go back to the **SQL Editor** and run this with your own email:

```sql
select private.make_admin('you@example.com');
```

## 5. Connect the website

1. In Supabase, copy the **Project URL** (it looks like `https://abcdefgh.supabase.co`).
2. Open **Settings, API Keys** and copy the **publishable** key. It starts with `sb_publishable_`.
3. Open `js/config.js` in Notepad and paste both between the quotes.

The publishable key is meant to be public. **Never** paste a key that starts with `sb_secret_` or says `service_role`.

## 6. Put it online

Any host for plain files works. With GitHub Pages:

1. Make a GitHub repository and upload everything in this folder.
2. In the repository, open **Settings, Pages**, choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
3. After a minute your link works: `https://YOUR-NAME.github.io/REPOSITORY/`

You can double-click `index.html` to look at the pages on your own computer. Use the editor from the online link, because browsers limit what a page opened from a folder can do.

## 7. First things to do

1. Open `your-link/admin.html` and sign in. In **Settings**, add your name so other officers see it instead of your email.
2. Fill in **Chapter info**, **Cover** and **Officers**.
3. In **Settings**, press **Delete sample items** and turn off the sample content notice.
4. In **Team**, invite the other officers. Do this from the online link, because an invite made on your own computer only opens there. Make at least one more person an administrator, such as your advisor.

## Good to know

- **The free project falls asleep** after about a week with no activity. If the site says it cannot load, an administrator signs in to supabase.com and wakes the project up. Regular visits keep it awake.
- **Backups:** the free plan has none. Once a month, open **Settings** in the editor and press **Download a backup**. Photos are not in that file, so keep the originals.
- **Space:** the free plan holds about 1 GB of photos. The editor shrinks each photo before uploading.
- **Locked out?** If no administrator can sign in, repeat step 4 with a new email.
- **Emailing password links (optional):** if you set up custom SMTP email in Supabase, add your website address under the Auth URL settings and change `emailReady` to `true` in `js/config.js`. A "forgot my password" button then appears.
- **Your own domain:** the photo and database addresses must end in `supabase.co`. If you ever use a custom Supabase domain, update the `Content-Security-Policy` line in each HTML file.
