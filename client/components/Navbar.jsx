"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Navbar() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // 🟢 Page load hote hi check karega ki token hai ya nahi
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      setIsLoggedIn(true);
    }
  }, []);

  // 🔴 Logout handler function
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setIsLoggedIn(false);
    setOpen(false); // Mobile menu close karne ke liye
    router.push("/login");
  };

  return (
    <nav className="fixed top-0 left-0 w-full z-50 backdrop-blur-xl bg-black/30 border-b border-white/10">
      <div className="max-w-7xl mx-auto flex justify-between items-center px-6 py-5">
        
        <Link
          href="/"
          className="text-3xl font-black bg-gradient-to-r from-purple-400 to-orange-400 bg-clip-text text-transparent"
        >
          BakBak
        </Link>

        {/* 💻 Desktop Menu */}
        <div className="hidden md:flex gap-8 text-gray-300 items-center">
          <Link href="/" className="hover:text-purple-400">Home</Link>
          
          {/* 🎯 FIX 1: Iska link direct list page '/room' par set kar diya */}
          <Link href="/room" className="hover:text-purple-400">Rooms</Link>
          
          <Link href="/dashboard" className="hover:text-purple-400">Dashboard</Link>
          
          {/* 🌟 Condition for Desktop */}
          {isLoggedIn ? (
            <button 
              onClick={handleLogout} 
              className="bg-red-500/20 hover:bg-red-500 text-red-400 hover:text-white px-4 py-1.5 rounded-xl border border-red-500/30 transition-all font-bold text-sm cursor-pointer"
            >
              Logout
            </button>
          ) : (
            <Link href="/login" className="bg-gradient-to-r from-purple-600 to-orange-500 px-4 py-1.5 rounded-xl text-white font-bold text-sm hover:scale-105 transition-all">
              Login
            </Link>
          )}
        </div>

        {/* 📱 Mobile Menu Button */}
        <button
          className="md:hidden text-3xl text-white cursor-pointer"
          onClick={() => setOpen(!open)}
        >
          {open ? "✕" : "☰"}
        </button>
      </div>

      {/* 📱 Mobile Dropdown Menu */}
      {open && (
        <div className="md:hidden flex flex-col gap-5 p-5 bg-black/95 text-gray-300 border-b border-white/5">
          <Link href="/" onClick={() => setOpen(false)}>Home</Link>
          
          {/* 🎯 FIX 2: Mobile dropdown me bhi link '/room' par set kiya */}
          <Link href="/room" onClick={() => setOpen(false)}>Rooms</Link>
          
          <Link href="/dashboard" onClick={() => setOpen(false)}>Dashboard</Link>
          
          {/* 🌟 Condition for Mobile */}
          {isLoggedIn ? (
            <button 
              onClick={handleLogout}
              className="text-left text-red-400 font-bold cursor-pointer"
            >
              Logout 🔴
            </button>
          ) : (
            <Link href="/login" onClick={() => setOpen(false)} className="text-purple-400 font-bold">
              Login
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}