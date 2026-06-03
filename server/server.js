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

// 🛠️ 1. Express me manual headers lagao (CORS Middleware se pehle)
app.use((req, res, next) => {
  const allowedOrigins = [
    "https://bakbakchat.vercel.app",
    "https://bakbak-chat-app.vercel.app"
  ];
  const origin = req.headers.origin;
  
  if (allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Credentials", "true");

  // Agar Preflight (OPTIONS) request hai, toh yahi se 200 OK karke khatam karo
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

// 🛠️ 2. Safe side ke liye normal cors package bhi enable rakho
app.use(cors({
  origin: ["https://bakbakchat.vercel.app", "https://bakbak-chat-app.vercel.app"],
  credentials: true
}));

app.use(express.json());

// Socket.io config
const io = new Server(server, {
  cors: {
    origin: ["https://bakbakchat.vercel.app", "https://bakbak-chat-app.vercel.app"],
    methods: ["GET", "POST"],
    credentials: true
  }
});

connectDB();

// Routes (Humesha CORS middleware ke NICHE hone chahiye)
app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/messages", messageRoutes);

const onlineUsers = new Map();

io.on("connection", (socket) => {
  console.log("🟢 User Connected:", socket.id);

  socket.on("user_online", (userId) => {
    onlineUsers.set(userId, socket.id);
    io.emit("online_users", Array.from(onlineUsers.keys()));
  });

  socket.on("join_room", (roomId) => {
    socket.join(roomId);
    console.log(`User joined room ${roomId}`);
  });

  socket.on("leave_room", (roomId) => {
    socket.leave(roomId);
  });

  socket.on("send_message", async (data) => {
    try {
      const savedMessage = await Message.create({
        sender: data.sender,
        room: data.room,
        text: data.text
      });
      io.to(data.room).emit("receive_message", savedMessage);
    } catch (err) {
      console.log(err);
    }
  });

  socket.on("typing", ({ roomId, username }) => {
    socket.to(roomId).emit("user_typing", username);
  });

  socket.on("disconnect", () => {
    for (const [userId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        onlineUsers.delete(userId);
        break;
      }
    }
    io.emit("online_users", Array.from(onlineUsers.keys()));
    console.log("🔴 User Disconnected");
  });
});

app.get("/", (req, res) => {
  res.json({ app: "BakBak API", status: "Running" });
});

server.listen(process.env.PORT || 5000, () => {
  console.log(`🚀 Server Running On Port ${process.env.PORT || 5000}`);
});