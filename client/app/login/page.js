"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import api from "../../lib/api";

export default function Login() {
  const router = useRouter();

  // 💡 CHANGER: 'email' state ka naam badal kar 'identifier' kiya taaki Username aur Email dono chal sake
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // 🎭 Guest States for Modal
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [guestAge, setGuestAge] = useState("");     
  const [guestGender, setGuestGender] = useState("");

  // 🔐 Regular User / Admin Login Handler
  const login = async () => {
    if (!identifier || !password) {
      alert("Bhai, details toh bharo pehle! 🧐");
      return;
    }

    try {
      setLoading(true);
      
      // ✅ FIXED: Backend ab 'email' nahi, 'identifier' maang raha hai (Email or Username dono ke liye)
      const res = await api.post("/auth/login", { identifier, password });

      localStorage.setItem("token", res.data.token);

      if (res.data.user) {
        localStorage.setItem("user", JSON.stringify(res.data.user));
      }

      // Direct entry to chat room / dashboard
      router.push("/room"); 
    } catch (err) {
      alert(err?.response?.data?.message || "Login Failed");
    } finally {
      setLoading(false);
    }
  };

  // 🔥 Final Guest Registration with Info
  const submitGuestLogin = () => {
    if (!guestAge || !guestGender) {
      alert("Bhai, Age aur Gender select karna zaroori hai! 🤥");
      return;
    }

    const randomId = Math.floor(1000 + Math.random() * 9000); 
    const genderEmoji = guestGender === "Male" ? "👦" : guestGender === "Female" ? "👧" : "✨";

    const guestUser = {
      _id: `guest_${randomId}`,
      username: `Guest_${randomId} ${genderEmoji}`,
      age: guestAge,
      gender: guestGender,
      isGuest: true 
    };

    localStorage.setItem("token", `guest_mock_token_${randomId}`);
    localStorage.setItem("user", JSON.stringify(guestUser));

    window.location.href = "/room";
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0b0b0f] px-5 relative">
      
      <div className="w-full max-w-md p-8 rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl">
        <h1 className="text-4xl font-black text-center mb-2 text-white">Welcome Back 👋</h1>
        <p className="text-gray-400 text-center mb-8 text-sm">Login to continue your BakBak journey</p>

        {/* 🔄 CHANGED: Type text kiya hai aur placeholder "Email or Username" */}
        <input
          type="text"
          placeholder="Email or Username"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          className="w-full p-4 rounded-xl bg-black/40 border border-white/10 outline-none mb-4 text-white font-semibold text-sm focus:border-purple-500 transition"
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full p-4 rounded-xl bg-black/40 border border-white/10 outline-none mb-6 text-white font-semibold text-sm focus:border-purple-500 transition"
        />

        {/* 👑 ADMIN / REGULAR USER BUTTON */}
        <button
          onClick={login}
          disabled={loading}
          className="w-full py-4 rounded-xl bg-gradient-to-r from-purple-600 to-orange-500 font-bold text-white transition active:scale-95 disabled:opacity-50 cursor-pointer"
        >
          {loading ? "Please wait..." : "Login"}
        </button>

        {/* 🎭 GUEST BUTTON (Ispe click karne par hi age/gender poochega) */}
        <button
          type="button"
          onClick={() => setShowGuestModal(true)}
          className="w-full mt-3 py-4 rounded-xl bg-zinc-800 text-zinc-300 font-bold hover:bg-zinc-700 hover:text-white border border-zinc-700/50 transition active:scale-95 cursor-pointer text-sm"
        >
          🎭 Continue as Guest
        </button>

        <p className="text-center text-gray-400 mt-6 text-sm">
          New here?
          <span onClick={() => router.push("/signup")} className="ml-2 text-purple-400 cursor-pointer hover:underline font-semibold">
            Create Account
          </span>
        </p>
      </div>

      {/* 🎭 POPUP MODAL FOR GUEST DETAILS */}
      {showGuestModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="w-full max-w-sm p-6 rounded-2xl border border-purple-500/20 bg-[#121217] shadow-2xl">
            <h2 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-orange-400 mb-1">
              Guest Verification 🕵️‍♂️
            </h2>
            <p className="text-zinc-400 text-xs font-medium mb-6">BakBak me ghusne se pehle apni info set karo:</p>

            {/* Age Dropdown Layer */}
            <label className="text-xs font-bold text-zinc-400 block mb-1.5">Select Age</label>
            <select
              value={guestAge}
              onChange={(e) => setGuestAge(e.target.value)}
              className="w-full p-3 mb-4 rounded-xl bg-black/40 border border-white/5 text-zinc-300 outline-none focus:border-purple-500 text-sm font-semibold cursor-pointer"
            >
              <option value="" disabled className="bg-[#121217] text-zinc-500">
                Choose Age (18-100)
              </option>
              {Array.from({ length: 83 }, (_, i) => i + 18).map((num) => (
                <option key={num} value={num} className="bg-[#121217] text-white">
                  {num} Years
                </option>
              ))}
            </select>

            {/* Gender Selection */}
            <label className="text-xs font-bold text-zinc-400 block mb-1.5">Select Gender</label>
            <select
              value={guestGender}
              onChange={(e) => setGuestGender(e.target.value)}
              className="w-full p-3 rounded-xl bg-black/40 border border-white/5 outline-none mb-6 text-zinc-300 text-sm font-semibold cursor-pointer"
            >
              <option value="" disabled className="bg-[#121217]">Choose Gender</option>
              <option value="Male" className="bg-[#121217]">👦 Male</option>
              <option value="Female" className="bg-[#121217]">👧 Female</option>
              <option value="Other" className="bg-[#121217]">✨ Other</option>
            </select>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowGuestModal(false)}
                className="flex-1 py-3 rounded-xl bg-zinc-900 text-zinc-400 font-bold text-xs hover:bg-zinc-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitGuestLogin}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-orange-500 text-white font-black text-xs hover:scale-[1.02] active:scale-95 transition cursor-pointer shadow-lg"
              >
                Let's BakBak 🚀
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}