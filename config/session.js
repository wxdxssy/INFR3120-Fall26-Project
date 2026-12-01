const session = require("express-session");
const mongoModule = require("connect-mongo");

const MongoStore =
  mongoModule.MongoStore ||
  mongoModule.default ||
  mongoModule;

// Store login sessions in MongoDB Atlas rather
// than keeping them in server memory.
function configureSession(app) {
  const mongoUrl = process.env.MONGODB_URI;
  const secret = process.env.SESSION_SECRET;

  if (!mongoUrl) {
    throw new Error("MONGODB_URI is required for sessions.");
  }

  if (!secret || secret.length < 32) {
    throw new Error(
      "SESSION_SECRET must contain at least 32 characters."
    );
  }

  const production = process.env.NODE_ENV === "production";

  if (production) {
    app.set("trust proxy", 1);
  }

  const storeOptions = {
    mongoUrl,
    collectionName: "campus_bites_sessions"
  };

  const store =
    typeof MongoStore.create === "function"
      ? MongoStore.create(storeOptions)
      : new MongoStore(storeOptions);

  app.use(session({
    name: "campusbites.sid",
    secret,
    resave: false,
    saveUninitialized: false,
    store,
    cookie: {
      httpOnly: true,
      secure: production,
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000
    }
  }));
}

module.exports = configureSession;
