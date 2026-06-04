require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const roomRoutes = require("./routes/roomRoutes");
const messageRoutes = require("./routes/messageRoutes");
const Message = require("./models/Message");

const app = express();
const server = http.createServer(app);

// 🔥 STRICT PROFANITY FILTER LIST (NO PACKAGES NEEDED)
// Is list me jo bhi bad words tum block karna chahte ho, unhe lowercase (small letters) me add kar do
const blacklistedSlangs = [
  "motherfucker", 
  "mother fucker",
  "mf", 
  "gaali1", 
  "gaali2"
];

// 🟢 Allowed Origins
const allowedOrigins = [
  "https://bakbakchat.vercel.app",
  "https://bakbak-chat-app.vercel.app",
  "http://localhost:5173",
  "http://localhost:3000"
];

// 🟢 CORS Middleware
app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

// 🟢 Preflight Handling
app.options("*", (req, res) => {
  const origin = req.headers.origin;
  if (allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Credentials", "true");
  return res.sendStatus(204);
});

app.use(express.json());

// 🟢 Socket.io Config
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ["websocket", "polling"]
});

// Database
connectDB();

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/messages", messageRoutes);

// Health Check
app.get("/", (req, res) => {
  res.json({ app: "BakBak API", status: "Running" });
});

// ========================================================
// ⚡ ACTIVE USERS CONFIG ⚡
// ========================================================
let activeUsers = {}; 

io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);

  // 1. Join Room
  socket.on("join_room", (data) => {
    const roomId = typeof data === "string" ? data : data.room;
    const userData = data?.user;

    socket.join(roomId);
    console.log(`User joined room: ${roomId}`);

    if (userData && userData.username) {
      activeUsers[socket.id] = {
        _id: userData._id || userData.id || socket.id,
        username: userData.username,
        isOnline: true
      };
    }

    const clientCount = io.sockets.adapter.rooms.get(roomId)?.size || 0;
    io.to(roomId).emit("update_online_count", clientCount);
    io.emit("update_users_status", Object.values(activeUsers));
  });

  // 2. Send Message (With 100% Strict Regex Profanity Filter)
  // ========================================================
  // ⚡ 2. SEND MESSAGE ENGINE WITH STABLE RE-DIRECTION ⚡
  // ========================================================
  socket.on("send_message", (data) => {
    const targetRoom = data.room || data.roomId;
    let cleanText = data.text;

    // Strict Profanity Filter (Case Insensitive)
    if (cleanText && typeof cleanText === "string") {
      blacklistedSlangs.forEach((word) => {
        const escapedWord = word.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        const regex = new RegExp(escapedWord, "gi");
        cleanText = cleanText.replace(regex, "****");
      });
    }

    // Filtered packet ready karo
    const finalData = {
      ...data,
      text: cleanText
    };

    // 🌟 FIX DUPLICATION PIPELINE:
    // 1. Room ke baaki sabhi users ko filtered message bhejo
    socket.to(targetRoom).emit("receive_message", finalData);
    
    // 2. Sirf bhejnewale (current user) ko filtered message wapas bhejo
    socket.emit("receive_message", finalData);
  });

  // 3. Mark As Read
  socket.on("mark_as_read", (data) => {
    const targetRoom = data.room || data.roomId;
    io.to(targetRoom).emit("messages_read");
  });

  // 4. Typing Status
  socket.on("typing", (data) => {
    const targetRoom = data.room || data.roomId;
    socket.to(targetRoom).emit("user_typing", {
      username: data.username,
      senderId: data.senderId
    });
  });

  socket.on("stop_typing", (data) => {
    const targetRoom = data.room || data.roomId;
    socket.to(targetRoom).emit("user_stop_typing");
  });

  // 5. Super Admin Kick
  socket.on("admin_kick_user", (data) => {
    const { targetUsername, adminName, room } = data;
    const targetRoom = room || "general";
    console.log(`🚫 Admin [${adminName}] is removing [${targetUsername}]`);

    io.to(targetRoom).emit("user_got_kicked", {
      targetUsername: targetUsername,
      message: `Action Required: You have been removed from the room by Admin (${adminName}).`
    });
  });

  // 6. Disconnect Setup
  socket.on("disconnecting", () => {
    for (const room of socket.rooms) {
      if (room !== socket.id) {
        const clientCount = (io.sockets.adapter.rooms.get(room)?.size || 1) - 1;
        socket.to(room).emit("update_online_count", clientCount);
      }
    }
  });

  socket.on("disconnect", () => {
    console.log(`User disconnected: ${socket.id}`);
    if (activeUsers[socket.id]) {
      delete activeUsers[socket.id];
    }
    io.emit("update_users_status", Object.values(activeUsers));
  });
});

// 🟢 Bind to 0.0.0.0 for Render
const PORT = process.env.PORT || 5000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server Running On Port ${PORT}`);
});