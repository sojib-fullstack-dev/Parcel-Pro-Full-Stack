import env from "./env.js";

/**
 * JWT settings shared by the Better Auth JWT plugin (token issuer)
 * and the Express auth middleware (token verifier).
 *
 * Both sides must agree on the issuer and audience, otherwise
 * verification will fail even for a valid token.
 */

/** Better Auth API origin, e.g. http://localhost:8000 */
export const JWT_ISSUER = env.BETTER_AUTH_URL;

/** Logical audience for this API. */
export const JWT_AUDIENCE = "parcelpro-api";

/** Public JWKS endpoint exposed by the Better Auth JWT plugin. */
export const JWT_JWKS_URL = new URL("/api/auth/jwks", env.BETTER_AUTH_URL);

/** Default signing algorithm of the JWT plugin (Ed25519 / EdDSA). */
export const JWT_ALGORITHMS = ["EdDSA"];
