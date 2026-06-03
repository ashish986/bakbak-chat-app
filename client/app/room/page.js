import Navbar from "../../components/Navbar";

export default function Rooms() {

  const rooms = [
    {
      id:"general",
      name:"General Chat"
    },
    {
      id:"tech",
      name:"Tech Talk"
    }
  ];

  return (
    <>
      <Navbar />

      <div style={{padding:"40px"}}>

        <h1>Rooms</h1>

        {rooms.map(room=>(
          <div key={room.id}>
            <a href={`/room/${room.id}`}>
              {room.name}
            </a>
          </div>
        ))}

      </div>
    </>
  );
}