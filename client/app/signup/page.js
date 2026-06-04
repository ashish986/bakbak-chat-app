"use client";

import { useState } from "react";
import api from "../../lib/api"; // ✅ Hamara custom axios instance
import axios from "axios";       // ✅ Error parsing ke liye zaroori hai

export default function Signup() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const signup = async () => {
    if (!username || !email || !password) {
      alert("Please fill all fields");
      return;
    }

    try {
      setLoading(true);

      // ✅ axios.post ki jagah api.post use karo taaki Render wala URL automatic lage
      const res = await api.post(
        "/auth/signup",
        {
          username,
          email,
          password
        }
      );

      localStorage.setItem("token", res.data.token);
      window.location.href = "/dashboard";

    } catch (err) {
      // ✅ Safe error checking
      alert(
        err.response?.data?.message ||
        "Signup Failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-zinc-900 to-black flex items-center justify-center px-4">
      <div className="w-full max-w-md p-8 rounded-3xl backdrop-blur-xl bg-white/5 border border-white/10 shadow-2xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-black text-white">Join BakBak</h1>
          <p className="text-zinc-400 mt-2">India's Conversation Platform</p>
        </div>

        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full p-4 mb-4 rounded-xl bg-zinc-900 border border-zinc-700 text-white outline-none focus:border-purple-500"
        />

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full p-4 mb-4 rounded-xl bg-zinc-900 border border-zinc-700 text-white outline-none focus:border-purple-500"
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full p-4 mb-6 rounded-xl bg-zinc-900 border border-zinc-700 text-white outline-none focus:border-purple-500"
        />

        <button
          onClick={signup}
          disabled={loading}
          className="w-full py-4 rounded-xl font-bold text-white bg-gradient-to-r from-purple-600 to-orange-500 hover:scale-[1.02] transition-all"
        >
          {loading ? "Creating Account..." : "Create Account"}
        </button>

        <p className="text-center text-zinc-500 mt-6">
          Already have an account?
          <a href="/login" className="text-purple-400 ml-2">Login</a>
        </p>
      </div>
    </div>
  );
}