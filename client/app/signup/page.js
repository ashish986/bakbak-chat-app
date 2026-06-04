"use client";

import { useState } from "react";
import api from "../../lib/api"; // ✅ Hamara custom axios instance
import axios from "axios";       // ✅ Error parsing ke liye zaroori hai

export default function Signup() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [age, setAge] = useState("");       // 🎒 Age State
  const [gender, setGender] = useState(""); // 👦👧 Gender State
  const [loading, setLoading] = useState(false);

  const signup = async () => {
    // 🛑 Validation update: Check if age and gender are filled
    if (!username || !email || !password || !age || !gender) {
      alert("Please fill all fields, including Age and Gender!");
      return;
    }

    // 🛑 Simple age bracket validation
    if (parseInt(age) < 13 || parseInt(age) > 100) {
      alert("Please enter a valid age between 13 and 100.");
      return;
    }

    try {
      setLoading(true);

      // ✅ Payload me age aur gender bhi bhej rahe hain backend ko
      const res = await api.post(
        "/auth/signup",
        {
          username,
          email,
          password,
          age: parseInt(age),
          gender
        }
      );

      localStorage.setItem("token", res.data.token);
      
      // Agar backend direct user data object de raha hai toh save kar lo safety ke liye
      if (res.data.user) {
        localStorage.setItem("user", JSON.stringify(res.data.user));
      } else {
        // Fallback: local save taaki profile component breakdown na ho
        localStorage.setItem("user", JSON.stringify({ username, age, gender }));
      }

      window.location.href = "/dashboard";

    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Signup Failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-zinc-900 to-black flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md p-8 rounded-3xl backdrop-blur-xl bg-white/5 border border-white/10 shadow-2xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-black text-white">Join BakBak</h1>
          <p className="text-zinc-400 mt-2">India's Conversation Platform</p>
        </div>

        {/* Username Input */}
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full p-4 mb-4 rounded-xl bg-zinc-900 border border-zinc-700 text-white outline-none focus:border-purple-500 text-sm font-semibold"
        />

        {/* Email Input */}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full p-4 mb-4 rounded-xl bg-zinc-900 border border-zinc-700 text-white outline-none focus:border-purple-500 text-sm font-semibold"
        />

        {/* Password Input */}
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full p-4 mb-4 rounded-xl bg-zinc-900 border border-zinc-700 text-white outline-none focus:border-purple-500 text-sm font-semibold"
        />

        {/* 🎒 NEW: Age Input Field */}
        {/* 🎒 NEW: Age Strict 18-100 Drop-down Menu */}
<select
  value={age}
  onChange={(e) => setAge(e.target.value)}
  className="w-full p-4 mb-4 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-400 outline-none focus:border-purple-500 focus:text-white text-sm font-semibold cursor-pointer"
>
  <option value="" disabled className="bg-zinc-900 text-zinc-500">
    Select Age
  </option>
  {Array.from({ length: 83 }, (_, i) => i + 18).map((num) => (
    <option key={num} value={num} className="bg-zinc-900 text-white">
      {num} Years
    </option>
  ))}
</select>

        {/* 👦👧 NEW: Gender Dropdown Select Field */}
        <select
          value={gender}
          onChange={(e) => setGender(e.target.value)}
          className="w-full p-4 mb-6 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-400 outline-none focus:border-purple-500 focus:text-white text-sm font-semibold cursor-pointer"
        >
          <option value="" disabled className="bg-zinc-900 text-zinc-500">Select Gender</option>
          <option value="Male" className="bg-zinc-900 text-white">👦 Male</option>
          <option value="Female" className="bg-zinc-900 text-white">👧 Female</option>
          <option value="Other" className="bg-zinc-900 text-white">✨ Other</option>
        </select>

        {/* Submit Button */}
        <button
          onClick={signup}
          disabled={loading}
          className="w-full py-4 rounded-xl font-bold text-white bg-gradient-to-r from-purple-600 to-orange-500 hover:scale-[1.02] active:scale-95 transition-all shadow-lg cursor-pointer text-sm"
        >
          {loading ? "Creating Account..." : "Create Account"}
        </button>

        <p className="text-center text-zinc-500 mt-6 text-sm">
          Already have an account?
          <a href="/login" className="text-purple-400 ml-2 hover:underline font-semibold">Login</a>
        </p>
      </div>
    </div>
  );
}