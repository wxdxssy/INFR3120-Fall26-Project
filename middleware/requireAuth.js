// Prevent visitors from accessing protected pages
// or modifying stored reviews.
function requireAuth(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }

  if (req.method === "GET") {
    return res.redirect("/login");
  }

  return res.status(403).send(
    "Please log in to modify reviews."
  );
}

module.exports = requireAuth;
