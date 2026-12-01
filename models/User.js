const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// Registered Campus Bites user account.
// Store a password hash, never the original password.
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },

    passwordHash: {
      type: String,
      required: true,
      select: false
    }
  },
  {
    timestamps: true
  }
);

// Hash a password before assigning it to a user.
userSchema.methods.setPassword = async function(password) {
  if (typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72) {
    throw new Error(
      "Password must be at least 8 characters and no more than 72 UTF-8 bytes."
    );
  }

  this.passwordHash = await bcrypt.hash(password, 12);
};

// Compare a login password against its saved hash.
userSchema.methods.verifyPassword = async function(password) {
  if (typeof password !== "string" || !this.passwordHash) {
    return false;
  }

  return bcrypt.compare(password, this.passwordHash);
};

module.exports = mongoose.model("User", userSchema);
