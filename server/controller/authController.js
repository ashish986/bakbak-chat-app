const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ==========================================
// 📝 1. SECURED SIGNUP CONTROLLER (FULLY LOCKED)
// ==========================================
exports.signup = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: "Bhai, saare fields bharo! 🧐" });
    }

    // 🛑 ANTI-BYPASS LOCK: Ab koi bhi admin_boss86 nahi bana payega (Strict lower-case checking)
    const cleanedUsername = username.trim().toLowerCase();
    if (cleanedUsername === "admin_boss86") {
      return res.status(403).json({
        message: "Bhai, ye system ka VIP username hai! Kisi aur naam se try karo. 🚫"
      });
    }

    // 🔍 EMAIL DUPLICATION CHECK
    const existingEmail = await User.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      return res.status(400).json({
        message: "Bhai, ye Email pehle se register hai! 😲"
      });
    }

    // 🔍 USERNAME DUPLICATION CHECK (Case-Insensitive)
    const existingUsername = await User.findOne({
      username: { $regex: new RegExp(`^${username.trim()}$`, "i") }
    });
    if (existingUsername) {
      return res.status(400).json({
        message: "Bhai, ye Username pehle se kisi ne le rakha hai! Kuch alag rakho. 😎"
      });
    }

    // 🔐 PASSWORD HASHING
    const hash = await bcrypt.hash(password, 10);

    // 🚀 CREATE USER
    const user = await User.create({
      username: username.trim(),
      email: email.toLowerCase(),
      password: hash,
      role: "user" // Aam janta hamesha default user hi banegi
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
// 🔐 2. LOGIN WITH STRICT PASSWORD & DB VERIFICATION
// ==========================================
exports.login = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({
        message: "Bhai, saare fields bharna zaroori hai!"
      });
    }

    // 🔍 SMART MONGODB QUERY: Email ya Username dono me search karo
    const user = await User.findOne({
      $or: [
        { email: identifier.toLowerCase() },
        { username: identifier.trim() }
      ]
    });

    if (!user) {
      return res.status(404).json({
        message: "Bhai, aisa koi user mila hi nahi! Dubara check karo. 🧐"
      });
    }

    // 🔑 PASSWORD VALIDATION (Bcrypt check)
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(400).json({
        message: "Galat password daal rahe ho bhai! 🤫❌"
      });
    }

    // 👑 ROLE ASSIGNMENT LAYER
    let userRole = user.role || "user";
    
    // Agar exact username 'admin_boss86' password clear karke aaya hai:
    if (user.username === "admin_boss86") {
      userRole = "admin"; // Direct Boss mode assign karo!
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
        role: userRole // Verified role frontend par jayega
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
        message: "Bhai, Email aur Naya Password dono daalo! 🧐"
      });
    }

    // 🔍 User ko dhoondo database me
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({
        message: "Bhai, is email se koi account nahi mila! 😲"
      });
    }

    // 🛑 STRICTOR ADMIN SECURITY LOCK:
    // Agar koi bahar ka banda 'admin_boss86' ka password reset maarne ki soche
    if (user.username === "admin_boss86") {
      if (adminResetToken !== "BOSS_RESET_99") {
        return res.status(403).json({
          message: "Arey shane! Admin ka password badalna bacchon ka khel nahi hai! 🚫❌"
        });
      }
    }

    // Naye password ko hash karo
    const hash = await bcrypt.hash(newPassword, 10);

    // Database me password badal do
    user.password = hash;
    await user.save();

    res.json({
      message: "Mubarak ho bhai! Password successfully badal gaya hai. 🎉"
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};