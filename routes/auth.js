const express = require("express");
const User = require("../models/User");

const router = express.Router();

// Check CSRF tokens on registration, login and logout requests.

// Visitors can register or log in.
// Signed-in users go to the homepage instead.
function guestOnly(req, res, next) {
  if (req.session && req.session.userId) {
    return res.redirect("/");
  }

  next();
}

// Start a fresh session to prevent session fixation.
function startLoginSession(req, res, next, user) {
  req.session.regenerate(function(error) {
    if (error) return next(error);

    req.session.userId = user._id.toString();
    req.session.userName = user.name;

    req.session.save(function(saveError) {
      if (saveError) return next(saveError);

      res.redirect("/");
    });
  });
}

// Display registration page.
router.get("/register", guestOnly, function(req, res) {
  res.render("register", {
    error: "",
    name: "",
    email: ""
  });
});

// Register an account in MongoDB Atlas.
router.post("/register", guestOnly, async function(req, res, next) {
  try {
    const { name, email, password } = req.body || {};

    const cleanName =
      typeof name === "string" ? name.trim() : "";

    const cleanEmail =
      typeof email === "string"
        ? email.trim().toLowerCase()
        : "";

    function registrationError(message) {
      return res.status(400).render("register", {
        error: message,
        name: cleanName,
        email: cleanEmail
      });
    }

    if (cleanName.length < 2 || cleanName.length > 80) {
      return registrationError(
        "Name must contain between 2 and 80 characters."
      );
    }

    if (
      cleanEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      return registrationError("Enter a valid email address.");
    }

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return registrationError(
        "Password must contain at least 8 characters and no more than 72 UTF-8 bytes."
      );
    }

    const existingUser = await User.findOne({
      email: cleanEmail
    });

    if (existingUser) {
      return registrationError(
        "An account already exists with this email."
      );
    }

    const user = new User({
      name: cleanName,
      email: cleanEmail
    });

    await user.setPassword(password);
    await user.save();

    return startLoginSession(req, res, next, user);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).render("register", {
        error: "An account already exists with this email.",
        name: "",
        email: ""
      });
    }

    next(error);
  }
});

// Display login page.
router.get("/login", guestOnly, function(req, res) {
  res.render("login", {
    error: "",
    email: ""
  });
});

// Verify credentials against MongoDB.
router.post("/login", guestOnly, async function(req, res, next) {
  try {
    const { email, password } = req.body || {};

    const cleanEmail =
      typeof email === "string"
        ? email.trim().toLowerCase()
        : "";

    const loginError = () => {
      return res.status(401).render("login", {
        error: "Invalid email or password.",
        email: cleanEmail
      });
    };

    if (
      !cleanEmail ||
      typeof password !== "string" ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return loginError();
    }

    // passwordHash is excluded from normal queries.
    // Explicitly retrieve it for password verification.
    const user = await User.findOne({
      email: cleanEmail
    }).select("+passwordHash");

    if (!user) {
      return loginError();
    }

    const validPassword =
      await user.verifyPassword(password);

    if (!validPassword) {
      return loginError();
    }

    return startLoginSession(req, res, next, user);
  } catch (error) {
    next(error);
  }
});

// Log out using POST rather than a GET link.
router.post("/logout", function(req, res, next) {
  if (!req.session) {
    return res.redirect("/login");
  }

  req.session.destroy(function(error) {
    if (error) return next(error);

    res.clearCookie("campusbites.sid", {
      path: "/"
    });

    res.redirect("/login");
  });
});

module.exports = router;
