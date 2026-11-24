const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const REFRESH_DAYS = Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS || 7);

const signAccessToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, process.env.ACCESS_TOKEN_SECRET, {
    algorithm: "HS256",
    expiresIn: process.env.ACCESS_TOKEN_EXPIRES || "15m",
  });

const signRefreshToken = (user) =>
  jwt.sign({ sub: user.id }, process.env.REFRESH_TOKEN_SECRET, {
    algorithm: "HS256",
    expiresIn: `${REFRESH_DAYS}d`,
    jwtid: crypto.randomUUID(), // makes every token unique
  });

const verifyAccessToken = (token) =>
  jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, { algorithms: ["HS256"] });

const verifyRefreshToken = (token) =>
  jwt.verify(token, process.env.REFRESH_TOKEN_SECRET, { algorithms: ["HS256"] });

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

const refreshCookieOptions = {
  httpOnly: true,                                   // JS cannot read it (XSS protection)
  secure: process.env.NODE_ENV === "production",    // HTTPS only in production
  sameSite: "strict",                               // CSRF protection
  path: "/api/v1/auth",                             // sent only to auth routes
  maxAge: REFRESH_DAYS * 24 * 60 * 60 * 1000,
};

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
  refreshCookieOptions,
  REFRESH_DAYS,
};