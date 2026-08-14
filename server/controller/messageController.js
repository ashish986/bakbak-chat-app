const Message = require("../models/Message");

// 🔄 1. Purane messages fetch karne ka controller (Yeh pehle se tha)
exports.getMessages = async (req, res) => {
  try {
    const { roomId } = req.params;

    const messages = await Message.find({ room: roomId })
      .populate("sender", "username avatar")
      .sort({ createdAt: 1 });

    res.json(messages);
  } catch (error) {
    console.error("Error fetching messages:", error);
    res.status(500).json({ message: "Server error while fetching messages" });
  }
};

// 💾 2. Naya message database me save karne ka controller (🟢 YEH MISSING THA)
exports.sendMessage = async (req, res) => {
  try {
    const { room, text, sender, file, fileType, fileName, audio } = req.body;

    // Database me naya message create karna
    const newMessage = await Message.create({
      room,
      text,
      sender, // Frontend se user ki ID aayegi
      file,
      fileType,
      fileName,
      audio
    });

    // Saath me sender ki info populate kar dena taaki response clean mile
    const populatedMessage = await Message.findById(newMessage._id).populate("sender", "username avatar");

    res.status(201).json(populatedMessage);
  } catch (error) {
    console.error("Error saving message:", error);
    res.status(500).json({ message: "Server error while saving message" });
  }
};