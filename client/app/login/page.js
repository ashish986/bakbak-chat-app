"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import api from "../../lib/api";

export default function Login() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // 🔐 Regular User Login Handler
  const login = async () => {
    try {
      setLoading(true);

      const res = await api.post(
        "/auth/login",
        {
          email,
          password
        }
      );

      localStorage.setItem(
        "token",
        res.data.token
      );

      if (res.data.user) {
        localStorage.setItem(
          "user",
          JSON.stringify(res.data.user)
        );
      }

      // Regular user sidhe dashboard par jayega
      router.push("/dashboard");

    } catch (err) {
      alert(
        err?.response?.data?.message ||
        "Login Failed"
      );
    } finally {
      setLoading(false);
    }
  };

  // 🎭 Guest Login Handler
  const handleGuestLogin = () => {
    // Har guest ke liye ek unique 4-digit number generate hoga (e.g., Guest_7412)
    const randomId = Math.floor(1000 + Math.random() * 9000); 
    const guestUser = {
      _id: `guest_${randomId}`,
      username: `Guest_${randomId}`,
      isGuest: true // 🎯 Yeh flag chat page par Mic hide karne ke kaam aayega
    };

    // Mock storage entry taaki Navbar aur baaki app crash na ho
    localStorage.setItem("token", `guest_mock_token_${randomId}`);
    localStorage.setItem("user", JSON.stringify(guestUser));

    // 🚀 Soni advice: Guest user direct funky rooms list wale page par jayega
    window.location.href = "/room";
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0b0b0f] px-5">
      <div className="w-full max-w-md p-8 rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl">
        
        <h1 className="text-4xl font-black text-center mb-2 text-white">
          Welcome Back 👋
        </h1>

        <p className="text-gray-400 text-center mb-8 text-sm">
          Login to continue your BakBak journey
        </p>

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full p-4 rounded-xl bg-black/40 border border-white/10 outline-none mb-4 text-white placeholder-zinc-500 focus:border-purple-500/50 transition"
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full p-4 rounded-xl bg-black/40 border border-white/10 outline-none mb-6 text-white placeholder-zinc-500 focus:border-purple-500/50 transition"
        />

        {/* 🟢 Regular Login Button */}
        <button
          onClick={login}
          disabled={loading}
          className="w-full py-4 rounded-xl bg-gradient-to-r from-purple-600 to-orange-500 font-bold text-white transition active:scale-95 disabled:opacity-50 cursor-pointer"
        >
          {loading ? "Please wait..." : "Login"}
        </button>

        {/* 🎯 FIX: Continue as Guest Button */}
        <button
          type="button"
          onClick={handleGuestLogin}
          className="w-full mt-3 py-4 rounded-xl bg-zinc-800 text-zinc-300 font-bold hover:bg-zinc-700 hover:text-white border border-zinc-700/50 transition active:scale-95 cursor-pointer text-sm"
        >
          🎭 Continue as Guest
        </button>

        <p className="text-center text-gray-400 mt-6 text-sm">
          New here?
          <span
            onClick={() => router.push("/signup")}
            className="ml-2 text-purple-400 cursor-pointer hover:underline font-semibold"
          >
            Create Account
          </span>
        </p>

      </div>
    </div>
  );
}