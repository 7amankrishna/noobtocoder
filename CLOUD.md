# Enable email accounts and cloud saves

The default site works as a guest. Accounts are optional. Use a dedicated Supabase project you control. No application server or paid AI key is required for Phase 2.

1. Apply [supabase/learning_spaces.sql](supabase/learning_spaces.sql) once in the project's SQL editor. The migration creates one private JSON workspace per user. Review the grants and row policies. Enable Data API access to the public schema. Never apply tests/permissions.sql to a real project.
2. Enable email sign-in and new user signups in Authentication. In the Magic Link email template include the one-time code variable `{{ .Token }}` instead of a sign-in link. Configure delivery and abuse limits for your audience.
3. Set window.LENS_CLOUD in [public/config.js](public/config.js) to your own HTTPS project URL with no trailing slash and the project publishable key, then redeploy the static site.

```js
window.LENS_CLOUD = {
  url: 'https://YOURPROJECT.supabase.co',
  key: 'sb_publishable_YOURKEY'
}
```

Only the publishable key belongs here. Never add a service role, database password, secret API key or JWT signing key to this repository.

4. In My learning → Account request a code, enter it and verify. Save a project copy in Projects, mark a lesson complete, then use Save to cloud in Account. Sign in again in a separate browser and verify both. Repeat with another account and confirm the first workspace is inaccessible. Test stale revisions in two tabs.
5. Before public rollout, review the project's email policies, request quotas, data retention, backups, deletion procedure and allowed web origins. The pilot does not manage account deletion. Deleting the auth user through administration cascades to their workspace.

## Data lifecycle

Guest work is stored locally. Signed-in drafts and credentials stay in tab memory and expire on reload. Saved copies include source and standard input, so avoid secrets. Explicit cloud saves include up to 20 saved copies, learning goal, progress and attempts. The server rejects payloads over 1.5 MB. Progress is self-reported and unsuitable for grading. The client loads a revision, then uses a conditional write. If another tab saves first, export local changes before reloading. Import replaces the selected workspace after confirmation. There is no automatic merge. Sign in again on expiry. Export before closing a session with unsaved work.

## References

- [Email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless)
- [Data API](https://supabase.com/docs/guides/api)
- [Row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Browser Prompt API](https://developer.chrome.com/docs/ai/prompt-api)
