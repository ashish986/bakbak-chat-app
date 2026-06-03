"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import api from "../../lib/api";

export default function Login() {

  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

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

  return (

    <div className="min-h-screen flex items-center justify-center bg-[#0b0b0f] px-5">

      <div className="w-full max-w-md p-8 rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl">

        <h1 className="text-4xl font-black text-center mb-2">

          Welcome Back 👋

        </h1>

        <p className="text-gray-400 text-center mb-8">

          Login to continue your BakBak journey

        </p>

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e)=>setEmail(e.target.value)}
          className="w-full p-4 rounded-xl bg-black/40 border border-white/10 outline-none mb-4"
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e)=>setPassword(e.target.value)}
          className="w-full p-4 rounded-xl bg-black/40 border border-white/10 outline-none mb-6"
        />

        <button
          onClick={login}
          disabled={loading}
          className="w-full py-4 rounded-xl bg-gradient-to-r from-purple-600 to-orange-500 font-bold"
        >
          {loading ? "Please wait..." : "Login"}
        </button>

        <p className="text-center text-gray-400 mt-6">

          New here?

          <span
            onClick={() => router.push("/signup")}
            className="ml-2 text-purple-400 cursor-pointer"
          >
            Create Account
          </span>

        </p>

      </div>

    </div>

  );
}