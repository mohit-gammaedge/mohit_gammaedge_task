const bcrypt = require("bcryptjs");
const { User, RefreshToken } = require("../models");
const asyncHandler = require("../utils/asyncHandler");
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  refreshCookieOptions,
  REFRESH_DAYS,
} = require("../utils/token");

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

// Issues a new access + refresh token pair and stores the refresh token hash
const issueTokens = async (user, res) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  await RefreshToken.create({
    user: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000),
  });

  res.cookie("refreshToken", refreshToken, refreshCookieOptions);
  return accessToken;
};

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const exists = await User.findOne({ email });
  if (exists) {
    return res.status(409).json({ success: false, error: { code: "EMAIL_TAKEN", message: "Email already registered" } });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash, role: "user" });

  res.status(201).json({ success: true, data: { user: publicUser(user) } });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+passwordHash");
  const valid = user && (await bcrypt.compare(password, user.passwordHash));

  // Same message for both cases, so attackers can't tell which emails exist
  if (!valid) {
    return res.status(401).json({ success: false, error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" } });
  }

  const accessToken = await issueTokens(user, res);
  res.json({ success: true, data: { accessToken, user: publicUser(user) } });
});

exports.refresh = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) {
    return res.status(401).json({ success: false, error: { code: "NO_REFRESH_TOKEN", message: "Refresh token missing" } });
  }

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    res.clearCookie("refreshToken", { ...refreshCookieOptions, maxAge: undefined });
    return res.status(401).json({ success: false, error: { code: "INVALID_REFRESH_TOKEN", message: "Invalid or expired refresh token" } });
  }

  // Rotation: a refresh token can be used only ONCE. Delete it as we use it.
  const stored = await RefreshToken.findOneAndDelete({ tokenHash: hashToken(token) });

  if (!stored) {
    // Valid signature but not in DB = token was already used => possible theft.
    // Log the user out everywhere.
    await RefreshToken.deleteMany({ user: payload.sub });
    res.clearCookie("refreshToken", { ...refreshCookieOptions, maxAge: undefined });
    return res.status(401).json({ success: false, error: { code: "TOKEN_REUSE", message: "Session invalid, please log in again" } });
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    return res.status(401).json({ success: false, error: { code: "USER_NOT_FOUND", message: "User no longer exists" } });
  }

  const accessToken = await issueTokens(user, res);
  res.json({ success: true, data: { accessToken } });
});

exports.logout = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken;
  if (token) await RefreshToken.deleteOne({ tokenHash: hashToken(token) });

  res.clearCookie("refreshToken", { ...refreshCookieOptions, maxAge: undefined });
  res.status(204).send();
});

exports.me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    return res.status(401).json({ success: false, error: { code: "USER_NOT_FOUND", message: "User no longer exists" } });
  }
  res.json({ success: true, data: { user: publicUser(user) } });
});