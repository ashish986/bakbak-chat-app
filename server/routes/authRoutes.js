const express = require("express");

const {
  signup,
  login,
  forgotPassword,
  googleLogin
} = require("../controller/authController");

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/google", googleLogin);

module.exports = router;