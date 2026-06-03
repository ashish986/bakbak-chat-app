const express = require("express");

const auth = require("../Middleware/auth");

const {
  createRoom,
  getRooms
} = require("../controller/roomController");

const router = express.Router();

router.get("/",getRooms);

router.post("/",auth,createRoom);

module.exports = router;