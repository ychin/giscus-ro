// giscus-ro: read-only mode.
//
// When enabled (the default in this fork), the instance only displays
// discussions. Signing in, commenting, replying, reacting, and creating
// discussions through giscus are all disabled, and the server never accepts or
// uses a user token; reads always go through the app installation token.
//
// Set NEXT_PUBLIC_GISCUS_READ_ONLY=false at build time to restore the upstream
// behaviour. The NEXT_PUBLIC_ prefix is needed because the widget UI reads it
// in the browser as well.
export const READ_ONLY = process.env.NEXT_PUBLIC_GISCUS_READ_ONLY !== 'false';

export const READ_ONLY_ERROR = 'This giscus instance is read-only.';
