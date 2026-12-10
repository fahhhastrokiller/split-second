/* ══════════════════════════════════════════════════════════════
   Password hashing + session tokens. A signed, httpOnly cookie
   carries the session so the token never touches page JS.
   ══════════════════════════════════════════════════════════════ */

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

/* Generated once per server start when not provided. Set JWT_SECRET
   in the environment to keep sessions valid across restarts. */
const SECRET = process.env.JWT_SECRET || crypto.randomBytes(48).toString("hex");

const COOKIE_NAME = "ss_session";
const TOKEN_TTL = "30d";
// On a real host the site is served over HTTPS; mark the cookie secure there.
// Stays off for plain http://localhost in development so local sign-in works.
const COOKIE_SECURE = process.env.NODE_ENV === "production";

function hashPassword(pw) {
  return bcrypt.hash(pw, 10);
}

function verifyPassword(pw, hash) {
  return bcrypt.compare(pw, hash);
}

function issueToken(userId) {
  return jwt.sign({ uid: userId }, SECRET, { expiresIn: TOKEN_TTL });
}

function readToken(token) {
  try {
    return jwt.verify(token, SECRET);
  } catch (e) {
    return null;
  }
}

function setSessionCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: COOKIE_SECURE,
    maxAge: 30 * 24 * 60 * 60 * 1000
  });
}

function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, sameSite: "lax", secure: COOKIE_SECURE });
}

/* Attaches req.userId when a valid session cookie is present. */
function readSession(req, res, next) {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  const payload = token ? readToken(token) : null;
  req.userId = payload ? payload.uid : null;
  next();
}

function requireAuth(req, res, next) {
  if (!req.userId) return res.status(401).json({ error: "Sign in required." });
  next();
}

module.exports = {
  hashPassword, verifyPassword, issueToken,
  setSessionCookie, clearSessionCookie, readSession, requireAuth
};
