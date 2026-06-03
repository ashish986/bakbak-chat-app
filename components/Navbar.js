"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function Navbar() {

  const [open, setOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 w-full z-50 border-b border-white/10 bg-black/30 backdrop-blur-xl">

      <div className="max-w-7xl mx-auto flex justify-between items-center px-6 py-5">

        <Link
          href="/"
          className="text-3xl font-black bg-gradient-to-r from-purple-400 to-orange-400 bg-clip-text text-transparent"
        >
          BakBak
        </Link>

        <div className="hidden md:flex gap-8 text-gray-300">

          <Link href="/" className="hover:text-white">
            Home
          </Link>

          <Link href="/room/general" className="hover:text-white">
            Rooms
          </Link>

          <Link href="/dashboard" className="hover:text-white">
            Dashboard
          </Link>

          <Link href="/login" className="hover:text-white">
            Login
          </Link>

        </div>

        <div className="flex gap-3 items-center">

          <button
            className="hidden md:block px-5 py-3 rounded-full border border-white/10 hover:bg-white/5"
          >
            Explore
          </button>

          <button
            className="px-5 py-3 rounded-full bg-gradient-to-r from-purple-600 to-orange-500 font-bold"
          >
            Join Now
          </button>

          <button
            className="md:hidden text-3xl"
            onClick={() => setOpen(!open)}
          >
            ☰
          </button>

        </div>

      </div>

      <AnimatePresence>

        {open && (

          <motion.div
            initial={{ opacity: 0, y: -15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="md:hidden bg-black/95 border-t border-white/10"
          >

            <div className="flex flex-col p-6 gap-5">

              <Link href="/">Home</Link>
              <Link href="/room/general">Rooms</Link>
              <Link href="/dashboard">Dashboard</Link>
              <Link href="/login">Login</Link>

            </div>

          </motion.div>

        )}

      </AnimatePresence>

    </nav>
  );
}