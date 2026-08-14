"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import api from "../../lib/api";

export default function Signup() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // 📝 Professional Registration Handler
  const handleSignup = async () => {
    if (!username || !email || !password) {
      alert("Please fill in all the required fields!");
      return;
    }

    try {
      setLoading(true);
      
      // Request hitting the secured backend signup endpoint
      const res = await api.post("/auth/signup", { 
        username: username.trim(), 
        email: email.toLowerCase(), 
        password 
      });

      // Save token and user details on successful signup
      localStorage.setItem("token", res.data.token);
      if (res.data.user) {
        localStorage.setItem("user", JSON.stringify(res.data.user));
      }

      alert("Account created successfully! Welcome to BakBak.");
      router.push("/room"); // Redirecting to chat room direct access
    } catch (err) {
      // Direct corporate error response from backend
      alert(err?.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0b0b0f] px-5">
      
      <div className="w-full max-w-md p-8 rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl">
        <h1 className="text-4xl font-black text-center mb-2 text-white">Create Account ✨</h1>
        <p className="text-gray-400 text-center mb-8 text-sm">Join us and start your BakBak journey today</p>

        {/* Input: Username */}
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full p-4 rounded-xl bg-black/40 border border-white/10 outline-none mb-4 text-white font-semibold text-sm focus:border-purple-500 transition"
        />

        {/* Input: Email */}
        <input
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full p-4 rounded-xl bg-black/40 border border-white/10 outline-none mb-4 text-white font-semibold text-sm focus:border-purple-500 transition"
        />

        {/* Input: Password */}
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full p-4 rounded-xl bg-black/40 border border-white/10 outline-none mb-6 text-white font-semibold text-sm focus:border-purple-500 transition"
        />

        {/* Submit Register Button */}
        <button
          onClick={handleSignup}
          disabled={loading}
          className="w-full py-4 rounded-xl bg-gradient-to-r from-purple-600 to-orange-500 font-bold text-white transition active:scale-95 disabled:opacity-50 cursor-pointer text-sm tracking-wide"
        >
          {loading ? "Creating Account..." : "Sign Up 🚀"}
        </button>

        {/* Redirect to Login Page */}
        <p className="text-center text-gray-400 mt-6 text-sm">
          Already have an account?
          <span 
            onClick={() => router.push("/login")} 
            className="ml-2 text-purple-400 cursor-pointer hover:underline font-semibold transition"
          >
            Log In
          </span>
        </p>
      </div>

    </div>
  );
}