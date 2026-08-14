const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ==========================================
// 📝 1. SECURED SIGNUP CONTROLLER
// ==========================================
exports.signup = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: "All fields are required!" });
    }

    // 🛑 ANTI-BYPASS LOCK
    const cleanedUsername = username.trim().toLowerCase();
    if (cleanedUsername === "admin_boss86") {
      return res.status(403).json({
        message: "This username is reserved by the system. Please choose another one."
      });
    }

    // 🔍 EMAIL DUPLICATION CHECK
    const existingEmail = await User.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      return res.status(400).json({
        message: "This Email is already registered!"
      });
    }

    // 🔍 USERNAME DUPLICATION CHECK (Case-Insensitive)
    const existingUsername = await User.findOne({
      username: { $regex: new RegExp(`^${username.trim()}$`, "i") }
    });
    if (existingUsername) {
      return res.status(400).json({
        message: "This Username is already taken! Please try another one."
      });
    }

    // 🔐 PASSWORD HASHING
    const hash = await bcrypt.hash(password, 10);

    // 🚀 CREATE USER
    const user = await User.create({
      username: username.trim(),
      email: email.toLowerCase(),
      password: hash,
      role: "user"
    });

    // Generate JWT Token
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
    res.status(500).json({ message: err.message });
  }
};

// ==========================================
// 🔐 2. LOGIN CONTROLLER
// ==========================================
exports.login = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({
        message: "All fields are required!"
      });
    }

    // 🔍 SMART MONGODB QUERY
    const user = await User.findOne({
      $or: [
        { email: identifier.toLowerCase() },
        { username: identifier.trim() }
      ]
    });

    if (!user) {
      return res.status(404).json({
        message: "No user found with these credentials! Please check again."
      });
    }

    // 🔑 PASSWORD VALIDATION
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(400).json({
        message: "Incorrect password! Please try again."
      });
    }

    // 👑 ROLE ASSIGNMENT LAYER
    let userRole = user.role || "user";
    if (user.username === "admin_boss86") {
      userRole = "admin";
    }

    // Generate JWT Token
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
        role: userRole
      }
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ==========================================
// 🔑 3. FORGOT / RESET PASSWORD CONTROLLER
// ==========================================
exports.forgotPassword = async (req, res) => {
  try {
    const { email, newPassword, adminResetToken } = req.body;

    if (!email || !newPassword) {
      return res.status(400).json({
        message: "Email and New Password are required fields!"
      });
    }

    // 🔍 Find User
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({
        message: "No account found with this email address!"
      });
    }

    // 🛑 STRICTOR ADMIN SECURITY LOCK
    if (user.username === "admin_boss86") {
      if (adminResetToken !== "BOSS_RESET_99") {
        return res.status(403).json({
          message: "Unauthorized! Invalid Admin Security Token."
        });
      }
    }

    // Hash new password
    const hash = await bcrypt.hash(newPassword, 10);

    // Save in DB
    user.password = hash;
    await user.save();

    res.json({
      message: "Password reset successful! You can now log in with your new password."
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};