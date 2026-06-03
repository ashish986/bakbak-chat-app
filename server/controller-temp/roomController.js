const Room = require("../models/Room");

exports.createRoom = async(req,res)=>{

  const room = await Room.create({
    name:req.body.name,
    description:req.body.description,
    createdBy:req.user.id
  });

  res.json(room);

};

exports.getRooms = async(req,res)=>{

  const rooms = await Room.find();

  res.json(rooms);

};