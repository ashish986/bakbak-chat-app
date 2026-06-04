const express = require("express");

// 🔑 ForgotPassword ko bhi yahan controller se import kar liya
const {
  signup,
  login,
  forgotPassword
} = require("../controller/authController");

const router = express.Router();

// 📝 Signup Route
router.post("/signup", signup);

// 🔐 Login Route
router.post("/login", login);

// 🔄 Forgot Password Route (Naya endpoint added)
router.post("/forgot-password", forgotPassword);

module.exports = router;