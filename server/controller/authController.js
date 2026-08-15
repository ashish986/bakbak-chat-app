const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ==========================================
// SIGNUP
// ==========================================
exports.signup = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({
        message: "All fields are required!"
      });
    }

    if (username.trim().toLowerCase() === "admin_boss86") {
      return res.status(403).json({
        message: "This username is reserved."
      });
    }

    const existingEmail = await User.findOne({
      email: email.toLowerCase()
    });

    if (existingEmail) {
      return res.status(400).json({
        message: "Email already registered!"
      });
    }

    const existingUsername = await User.findOne({
      username: {
        $regex: new RegExp(`^${username.trim()}$`, "i")
      }
    });

    if (existingUsername) {
      return res.status(400).json({
        message: "Username already taken!"
      });
    }

    const hash = await bcrypt.hash(password, 10);

    const user = await User.create({
      username: username.trim(),
      email: email.toLowerCase(),
      password: hash,
      role: "user"
    });

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    res.status(500).json({
      message: err.message
    });
  }
};

// ==========================================
// LOGIN
// ==========================================
exports.login = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({
        message: "All fields are required!"
      });
    }

    const user = await User.findOne({
      $or: [
        {
          email: identifier.toLowerCase()
        },
        {
          username: identifier.trim()
        }
      ]
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found!"
      });
    }

    const match = await bcrypt.compare(
      password,
      user.password
    );

    if (!match) {
      return res.status(400).json({
        message: "Incorrect password!"
      });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role || "user"
      }
    });

  } catch (err) {
    res.status(500).json({
      message: err.message
    });
  }
};

// ==========================================
// FORGOT PASSWORD
// ==========================================
exports.forgotPassword = async (req, res) => {
  try {

    const {
      email,
      newPassword,
      adminResetToken
    } = req.body;

    if (!email || !newPassword) {
      return res.status(400).json({
        message:
          "Email and new password required!"
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase()
    });

    if (!user) {
      return res.status(404).json({
        message:
          "No account found with this email!"
      });
    }

    if (
      user.username === "admin_boss86" &&
      adminResetToken !== "BOSS_RESET_99"
    ) {
      return res.status(403).json({
        message:
          "Invalid Admin Reset Token"
      });
    }

    const hash = await bcrypt.hash(
      newPassword,
      10
    );

    user.password = hash;

    await user.save();

    res.json({
      message:
        "Password updated successfully!"
    });

  } catch (err) {
    res.status(500).json({
      message: err.message
    });
  }
};

// ==========================================
// GOOGLE LOGIN
// ==========================================
exports.googleLogin = async (req, res) => {
  try {

    const {
      email,
      username,
      photo
    } = req.body;

    if (!email) {
      return res.status(400).json({
        message:
          "Google account email required"
      });
    }

    let user = await User.findOne({
      email: email.toLowerCase()
    });

    if (!user) {

      const generatedUsername =
        username ||
        `${email.split("@")[0]}_${Date.now()}`;

      user = await User.create({
        username: generatedUsername,
        email: email.toLowerCase(),
        password: await bcrypt.hash(
          Math.random().toString(36),
          10
        ),
        role: "user",
        photo: photo || ""
      });
    }

    const token = jwt.sign(
      {
        id: user._id
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d"
      }
    );

    res.json({
      token,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    res.status(500).json({
      message: err.message
    });
  }
};