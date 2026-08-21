/* ============================================================================
 * Attributes for the auth token cookie.
 *
 * `sameSite` was never set, so browsers applied their `Lax` default. That is fine
 * while the API and the site share an origin, but once they are deployed
 * separately they are on different hosts — and because `vercel.app` sits on the
 * public suffix list, two `*.vercel.app` subdomains count as different *sites*,
 * not just different origins. Under `Lax` the browser will not attach the cookie
 * to the frontend's `credentials: 'include'` fetches, so every authenticated
 * route answers 401 in production while working perfectly on localhost.
 *
 * `SameSite=None` is only honoured together with `Secure`, and `Secure` cookies
 * are refused over plain HTTP. Chrome treats localhost as a secure context but
 * other browsers are less forgiving, so development stays on `Lax` over HTTP and
 * only production opts into the cross-site pair.
 *
 * Both sign-in and logout import this. `res.clearCookie` only removes a cookie
 * when the attributes match the ones it was set with, so if these two ever
 * diverged, signing out would silently leave the session cookie in place.
 * ==========================================================================*/

// Vercel sets NODE_ENV=production for deployments automatically.
const isProduction = process.env.NODE_ENV === "production"

/** Kept in step with the JWT's own `expiresIn: "1d"`. */
export const TOKEN_MAX_AGE_MS = 24 * 60 * 60 * 1000

const tokenCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  path: "/",
}

export default tokenCookieOptions
