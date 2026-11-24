const { verifyAccessToken } = require("../utils/token");

exports.authenticate = (req, res, next) => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.split(" ")[1] : null;

  if (!token) {
    return res.status(401).json({ success: false, error: { code: "NO_TOKEN", message: "Access token missing" } });
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch (err) {
    const expired = err.name === "TokenExpiredError";
    res.status(401).json({
      success: false,
      error: { code: expired ? "TOKEN_EXPIRED" : "INVALID_TOKEN", message: expired ? "Access token expired" : "Invalid token" },
    });
  }
};

exports.authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, error: { code: "FORBIDDEN", message: "Not allowed" } });
  }
  next();
};