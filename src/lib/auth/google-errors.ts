// Client-safe: no Node APIs here (used by the sign-in pages).

/** User-facing messages for callback error codes (no internal detail). */
export const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  google_not_configured: 'Google sign-in is not configured on this server.',
  google_cancelled: 'Google sign-in was cancelled.',
  google_state: 'Your Google sign-in session expired or was invalid. Please try again.',
  google_failed: 'Google sign-in failed. Please try again.',
  google_unreachable: 'Google could not be reached. Please try again.',
  google_token_exchange: 'Google sign-in failed. Please try again.',
  google_invalid_token: 'Google sign-in could not be verified. Please try again.',
  google_email_missing: 'Your Google account did not share an email address.',
  google_email_unverified: 'Your Google email address is not verified.',
  google_link_required:
    'An EasyShop account already uses this email. Sign in with your password, then link Google from your profile.',
  google_link_session: 'Please sign in before linking a Google account.',
  google_already_linked: 'This Google account is already linked to another EasyShop account.',
  google_link_conflict: 'Your account is already linked to a different Google account.',
  google_admin_not_allowed: 'Administrator accounts cannot use Google sign-in.',
};

export const googleErrorMessage = (code: string | null | undefined) =>
  (code && GOOGLE_ERROR_MESSAGES[code]) || undefined;
