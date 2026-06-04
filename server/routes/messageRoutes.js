const express = require("express");

const {
  getMessages,
  sendMessage // 🟢 1. Apne controller se sendMessage ko yahan import karo
} = require("../controller/messageController");

const router = express.Router();

// 🔄 Purane messages fetch karne ke liye (GET) - Yeh chal raha hai
router.get("/:roomId", getMessages);

// 💾 Live message database me save karne ke liye (POST) - 🟢 YEH MISSING THA, AB ADD KAR DIYA
router.post("/", sendMessage); 

module.exports = router;