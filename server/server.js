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

// 🟢 1. Socket.io Config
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
// ⚡ 2. ACTIVE USERS CONFIG (IO KE NICHE, CONNECTION KE UPAR) ⚡
// ========================================================
let activeUsers = {}; 

io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);

  // 1. Frontend jab "join_room" emit karega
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

    // Poore server par sabhi ko Online Users ki list bhej do
    io.emit("update_users_status", Object.values(activeUsers));
  });

  // 2. Frontend jab "send_message" karega
  socket.on("send_message", (data) => {
    socket.to(data.room).emit("receive_message", data);
  });

  // ========================================================
  // 👑 3. SUPER ADMIN KICK LOGIC (INSTANT ROOM PURGE) 👑
  // ========================================================
  socket.on("admin_kick_user", (data) => {
    const { targetUsername, adminName } = data;
    console.log(`🚫 Admin [${adminName}] is kicking out [${targetUsername}]`);

    // Pure server-wide jitne bhi connected log hain unko inform karo
    // Target user ka frontend isko catch karke turant bypass/disconnect handle karega
    io.emit("user_got_kicked", {
      targetUsername: targetUsername,
      message: `Bhai, tu bohot ud raha tha! Admin (${adminName}) ne tujhe dande maar ke nikal diya hai! 🥾❌`
    });
  });
  // ========================================================

  // 4. Jab koi user tab band kare ya browser leave kare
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

    // Refreshed list broadcast karo
    io.emit("update_users_status", Object.values(activeUsers));
  });
});
// ========================================================

// 🟢 Bind to 0.0.0.0 for Render
const PORT = process.env.PORT || 5000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server Running On Port ${PORT}`);
});