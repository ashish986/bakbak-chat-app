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

// 🛠️ 1. Socket.io ka CORS Fix (Exact domains allow kiye hain)
const io = new Server(server, {
  cors: {
    origin: [
      "https://bakbakchat.vercel.app",
      "https://bakbak-chat-app.vercel.app"
    ],
    methods: ["GET", "POST"],
    credentials: true
  }
});

connectDB();

// 🛠️ 2. Express App ka CORS Fix (Yahan bhi exact domains handle kiye hain)
app.use(cors({
  origin: [
    "https://bakbakchat.vercel.app",
    "https://bakbak-chat-app.vercel.app"
  ],
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true
}));

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/messages", messageRoutes);

const onlineUsers = new Map();

io.on("connection", (socket) => {
  console.log("🟢 User Connected:", socket.id);

  // User online
  socket.on("user_online", (userId) => {
    onlineUsers.set(userId, socket.id);
    io.emit("online_users", Array.from(onlineUsers.keys()));
  });

  // Join Room
  socket.on("join_room", (roomId) => {
    socket.join(roomId);
    console.log(`User joined room ${roomId}`);
  });

  // Leave Room
  socket.on("leave_room", (roomId) => {
    socket.leave(roomId);
  });

  // Send Message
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

  // Typing Indicator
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
  res.json({
    app: "BakBak API",
    status: "Running"
  });
});

server.listen(process.env.PORT || 5000, () => {
  console.log(`🚀 Server Running On Port ${process.env.PORT || 5000}`);
});