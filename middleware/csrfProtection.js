const crypto = require("node:crypto");

// Generate a per-session token for forms that change server data.
function csrfProtection(req, res, next) {
  if (!req.session) {
    return next(new Error("Session middleware is required."));
  }

  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  }

  // Make the token available to EJS form templates.
  res.locals.csrfToken = req.session.csrfToken;

  const safeMethods = ["GET", "HEAD", "OPTIONS"];

  if (safeMethods.includes(req.method)) {
    return next();
  }

  const submitted =
    req.body && typeof req.body._csrf === "string"
      ? req.body._csrf
      : req.get && req.get("X-CSRF-Token");

  const expected = req.session.csrfToken;

  if (
    typeof submitted !== "string" ||
    !/^[a-f0-9]{64}$/.test(submitted)
  ) {
    return res.status(403).send("Invalid CSRF token.");
  }

  const suppliedBuffer = Buffer.from(submitted, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");

  if (
    suppliedBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(suppliedBuffer, expectedBuffer)
  ) {
    return res.status(403).send("Invalid CSRF token.");
  }

  next();
}

module.exports = csrfProtection;
