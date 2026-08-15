const express = require("express");
const {
  signup,
  login,
  forgotPassword,
  googleLogin
} = require("../controller/authController");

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
router.post("/google", googleLogin);

module.exports = router;