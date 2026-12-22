// Login by typing the code from the email into the same tab (so the member stays signed in right where they are).
// Turn on ONLY after the Supabase "Magic Link" email template shows the code ({{ .Token }}).
export const LOGIN_CODE_ENABLED = false;

// Remembers which email asked for a login, so the code box doesn't need the email in the URL.
export const LOGIN_EMAIL_COOKIE = "cm_login_email";
