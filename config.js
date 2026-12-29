window.CONFIG = lesen(`

NEXT_PUBLIC_SUPABASE_URL=https://ydvbbufznwbtbxxagkcs.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_JK-C04FHYS42ztQ-FwpEhw_sxOSHgMh
`);

// Ab hier nichts ändern.
function lesen(text) {
  var url = text.match(/https:\/\/[a-z0-9-]+\.supabase\.co/i);
  var key = text.match(/sb_(publishable|secret)_[A-Za-z0-9_-]+/);
  return { url: url ? url[0] : "", key: key ? key[0] : "HIER" };
}
