"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import api from "../../lib/api";
import {
  signInWithPopup
} from "firebase/auth";

import {
  auth,
  googleProvider
} from "../../lib/firebase";
export default function Login() {
  const router = useRouter();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // 🎭 Guest States
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [guestAge, setGuestAge] = useState("");     
  const [guestGender, setGuestGender] = useState("");

  // 🔑 Forgot Password States
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [adminToken, setAdminToken] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  // 🔐 Regular User / Admin Login Handler
  const login = async () => {
    if (!identifier || !password) {
      alert("Please fill in all the required details!");
      return;
    }
    try {
      setLoading(true);
      const res = await api.post("/auth/login", { identifier, password });
      localStorage.setItem("token", res.data.token);
      if (res.data.user) {
        localStorage.setItem("user", JSON.stringify(res.data.user));
      }
      router.push("/room"); 
    } catch (err) {
      alert(err?.response?.data?.message || "Login Failed");
    } finally {
      setLoading(false);
    }
  };

  // 🔄 Password Reset Handler
  const handleResetPassword = async () => {
    if (!forgotEmail || !newPassword) {
      alert("Please fill in all the fields!");
      return;
    }
    try {
      setResetLoading(true);
      const res = await api.post("/auth/forgot-password", { 
        email: forgotEmail, 
        newPassword,
        adminResetToken: adminToken 
      });
      alert(res.data.message);
      setShowForgotModal(false);
      setForgotEmail("");
      setNewPassword("");
      setAdminToken("");
    } catch (err) {
      alert(err?.response?.data?.message || "Reset Failed");
    } finally {
      setResetLoading(false);
    }
  };

  // 🔥 Guest Login
  const submitGuestLogin = () => {
    if (!guestAge || !guestGender) {
      alert("Age and Gender selection is required to proceed!");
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
const googleLogin = async () => {
  try {

    const result =
      await signInWithPopup(
        auth,
        googleProvider
      );

    const user = result.user;

    const res = await api.post(
      "/auth/google",
      {
        email: user.email,
        username: user.displayName,
        photo: user.photoURL
      }
    );

    localStorage.setItem(
      "token",
      res.data.token
    );

    localStorage.setItem(
      "user",
      JSON.stringify(res.data.user)
    );

    router.push("/room");

  } catch (err) {
    console.error(err);
    alert("Google Login Failed");
  }
};
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0b0b0f] px-5 relative">
      
      <div className="w-full max-w-md p-8 rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl">
        <h1 className="text-4xl font-black text-center mb-2 text-white">Welcome Back 👋</h1>
        <p className="text-gray-400 text-center mb-8 text-sm">Login to continue your BakBak journey</p>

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
          className="w-full p-4 rounded-xl bg-black/40 border border-white/10 outline-none mb-2 text-white font-semibold text-sm focus:border-purple-500 transition"
        />

        <div className="w-full flex justify-end mb-6 px-1">
          <span 
            onClick={() => setShowForgotModal(true)} 
            className="text-xs text-orange-400 hover:text-orange-300 font-bold cursor-pointer transition hover:underline"
          >
            Forgot Password? 🔑
          </span>
        </div>

        <button
          onClick={login}
          disabled={loading}
          className="w-full py-4 rounded-xl bg-gradient-to-r from-purple-600 to-orange-500 font-bold text-white transition active:scale-95 disabled:opacity-50"
        >
          {loading ? "Please wait..." : "Login"}
        </button>
		<button
  onClick={googleLogin}
  className="w-full mt-3 py-4 rounded-xl bg-white text-black font-bold hover:bg-gray-200 transition"
>
  🔵 Continue with Google
</button>

        <button
          type="button"
          onClick={() => setShowGuestModal(true)}
          className="w-full mt-3 py-4 rounded-xl bg-zinc-800 text-zinc-300 font-bold hover:bg-zinc-700 hover:text-white border border-zinc-700/50 transition active:scale-95 text-sm"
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
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-sm p-6 rounded-2xl border border-purple-500/20 bg-[#121217] shadow-2xl">
            <h2 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-orange-400 mb-1">
              Guest Verification 🕵️‍♂️
            </h2>
            <p className="text-zinc-400 text-xs font-medium mb-6">Please set your info before entering the room:</p>
            <label className="text-xs font-bold text-zinc-400 block mb-1.5">Select Age</label>
            <select
              value={guestAge}
              onChange={(e) => setGuestAge(e.target.value)}
              className="w-full p-3 mb-4 rounded-xl bg-black/40 border border-white/5 text-zinc-300 outline-none text-sm font-semibold cursor-pointer"
            >
              <option value="" disabled className="bg-[#121217] text-zinc-500">Choose Age (18-100)</option>
              {Array.from({ length: 83 }, (_, i) => i + 18).map((num) => (
                <option key={num} value={num} className="bg-[#121217] text-white">{num} Years</option>
              ))}
            </select>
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
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowGuestModal(false)} className="flex-1 py-3 rounded-xl bg-zinc-900 text-zinc-400 font-bold text-xs">Cancel</button>
              <button type="button" onClick={submitGuestLogin} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-orange-500 text-white font-black text-xs">Let's BakBak 🚀</button>
            </div>
          </div>
        </div>
      )}

      {/* 🔑 POPUP MODAL FOR FORGOT PASSWORD */}
      {showForgotModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-sm p-6 rounded-2xl border border-orange-500/20 bg-[#121217] shadow-2xl">
            <h2 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-red-400 mb-1">
              Reset Password 🔑
            </h2>
            <p className="text-zinc-400 text-xs font-medium mb-6">Enter your registered email and new password:</p>

            <input
              type="email"
              placeholder="Enter your Email"
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              className="w-full p-3 mb-4 rounded-xl bg-black/40 border border-white/5 text-white outline-none focus:border-orange-500 text-sm font-semibold"
            />

            <input
              type="password"
              placeholder="Enter New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full p-3 mb-4 rounded-xl bg-black/40 border border-white/5 text-white outline-none focus:border-orange-500 text-sm font-semibold"
            />

            {forgotEmail.toLowerCase().includes("admin") && (
              <input
                type="text"
                placeholder="Super Admin Reset Token (Secret)"
                value={adminToken}
                onChange={(e) => setAdminToken(e.target.value)}
                className="w-full p-3 mb-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 outline-none text-sm placeholder-red-700 font-bold"
              />
            )}

            <div className="flex gap-2 mt-2">
              <button
                type="button"
                onClick={() => { setShowForgotModal(false); setForgotEmail(""); setNewPassword(""); }}
                className="flex-1 py-3 rounded-xl bg-zinc-900 text-zinc-400 font-bold text-xs hover:bg-zinc-800 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetPassword}
                disabled={resetLoading}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 text-white font-black text-xs disabled:opacity-50 transition shadow-lg"
              >
                {resetLoading ? "Updating..." : "Update 🚀"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}