"use client";

import Navbar from "../components/Navbar";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Home() {
  const router = useRouter();
  const [activeModal, setActiveModal] = useState(null);

  const features = [
    {
      icon: "🎙",
      title: "Voice Rooms",
      desc: "Join live discussions and meet new people."
    },
    {
      icon: "💬",
      title: "Realtime Chat",
      desc: "Talk instantly with people around India."
    },
    {
      icon: "📍",
      title: "Nearby Users",
      desc: "Discover people near your location."
    },
    {
      icon: "🔥",
      title: "Confession Wall",
      desc: "Share stories anonymously."
    }
  ];

  return (
    <main className="min-h-screen bg-[#0b0b0f] text-white overflow-hidden font-sans">
      <Navbar />

      {/* Animated Background */}
      <div className="fixed inset-0 -z-10">
        <motion.div
          animate={{
            x: [0, 80, 0],
            y: [0, 50, 0]
          }}
          transition={{
            repeat: Infinity,
            duration: 12
          }}
          className="absolute top-0 left-0 w-[500px] h-[500px] rounded-full bg-purple-500/20 blur-3xl"
        />

        <motion.div
          animate={{
            x: [0, -80, 0],
            y: [0, -50, 0]
          }}
          transition={{
            repeat: Infinity,
            duration: 12
          }}
          className="absolute bottom-0 right-0 w-[500px] h-[500px] rounded-full bg-orange-500/20 blur-3xl"
        />
      </div>

      {/* HERO */}
      <section className="pt-40 pb-32 px-6 text-center">
        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-6xl md:text-8xl font-black"
        >
          Real People.
          <br />
          <span className="bg-gradient-to-r from-purple-400 to-orange-400 bg-clip-text text-transparent">
            Sirf BakBak.
          </span>
        </motion.h1>

        <p className="text-gray-400 mt-8 text-xl max-w-2xl mx-auto">
          India's social platform for real conversations, live rooms and new friendships.
        </p>

        <div className="flex justify-center gap-5 mt-12">
          <button
            onClick={() => router.push("/signup")}
            className="px-8 py-4 rounded-full bg-gradient-to-r from-purple-600 to-orange-500 font-bold hover:opacity-90 transition"
          >
            Join Now
          </button>

          <button
            onClick={() => router.push("/room/general")}
            className="px-8 py-4 rounded-full border border-white/20 hover:bg-white/5 transition"
          >
            Explore Rooms
          </button>
        </div>
      </section>

      {/* FEATURES */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <h2 className="text-center text-5xl font-black mb-16">
          Why BakBak?
        </h2>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((item, index) => (
            <motion.div
              key={index}
              whileHover={{
                y: -10,
                scale: 1.03
              }}
              className="p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl"
            >
              <div className="text-6xl mb-5">
                {item.icon}
              </div>

              <h3 className="text-2xl font-bold mb-4">
                {item.title}
              </h3>

              <p className="text-gray-400">
                {item.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ROOMS */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-5xl font-black mb-12 text-center">
          Trending Rooms
        </h2>

        <div className="grid md:grid-cols-2 gap-6">
          {[
            "Late Night Talks 🌙",
            "Cricket Adda 🏏",
            "Breakup Cafe 💔",
            "Engineering Wale 💻"
          ].map((room, i) => (
            <div
              key={i}
              className="p-6 rounded-3xl bg-white/5 border border-white/10 flex justify-between items-center"
            >
              <h3 className="text-2xl font-bold">
                {room}
              </h3>

              <button
                onClick={() => router.push("/room/general")}
                className="px-5 py-3 rounded-full bg-gradient-to-r from-purple-600 to-orange-500 font-medium"
              >
                Join
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* STATS */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="grid md:grid-cols-3 gap-6">
          {[
            ["50K+", "Users"],
            ["1M+", "Messages"],
            ["500+", "Rooms"]
          ].map((item, i) => (
            <div
              key={i}
              className="p-10 rounded-3xl bg-white/5 border border-white/10 text-center"
            >
              <h2 className="text-5xl font-black bg-gradient-to-r from-purple-400 to-orange-400 bg-clip-text text-transparent">
                {item[0]}
              </h2>

              <p className="text-gray-400 mt-4">
                {item[1]}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 🚀 ADSENSE UNIQUE CONTENT & FAQ SECTION */}
      <section className="max-w-5xl mx-auto px-6 py-16 border-t border-white/10">
        <div className="bg-white/5 rounded-3xl p-8 border border-white/10">
          <h2 className="text-3xl font-bold text-center mb-6 bg-gradient-to-r from-purple-400 to-orange-400 bg-clip-text text-transparent">
            About BakBak Chat Application
          </h2>
          <p className="text-gray-300 leading-relaxed text-center mb-8 text-sm md:text-base">
            BakBak Chat is India's fast-growing, free real-time social networking web platform.
            Our platform allows users across the country to engage in dynamic group chats, join live voice discussion hubs, play interactive mini-games, and connect with like-minded individuals securely in real-time without speed drops or audio latency.
          </p>

          <h3 className="text-xl font-bold mb-4 text-purple-300">Frequently Asked Questions</h3>
          <div className="space-y-4 text-sm text-gray-300">
            <div className="p-4 rounded-xl bg-black/40 border border-white/5">
              <p className="font-semibold text-orange-300">Q: Is BakBak Chat free for all users?</p>
              <p className="text-gray-400 mt-1">Yes, BakBak Chat is completely free. Users can join trending rooms, chat globally, and access voice channels without any hidden charges.</p>
            </div>
            <div className="p-4 rounded-xl bg-black/40 border border-white/5">
              <p className="font-semibold text-orange-300">Q: How does user privacy work on BakBak Chat?</p>
              <p className="text-gray-400 mt-1">We respect user anonymity and data privacy. Conversations inside temporary rooms are encrypted in transit, and strict community moderation algorithms maintain safety.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 pb-16">
        <div className="max-w-5xl mx-auto rounded-[40px] p-16 text-center bg-gradient-to-r from-purple-500/10 to-orange-500/10 border border-white/10">
          <h2 className="text-5xl font-black">
            Ready For Some Real BakBak?
          </h2>

          <button
            onClick={() => router.push("/signup")}
            className="mt-10 px-10 py-5 rounded-full bg-gradient-to-r from-purple-600 to-orange-500 font-bold"
          >
            Get Started
          </button>
        </div>
      </section>

      {/* 🔻 MANDATORY FOOTER WITH LEGAL POLICY POPUPS */}
      <footer className="py-8 border-t border-white/10 bg-black/60 text-center text-sm text-gray-400">
        <p>© 2026 BakBak Chat. All rights reserved.</p>
        <div className="flex justify-center flex-wrap gap-4 mt-3 text-xs md:text-sm">
          <button onClick={() => setActiveModal('about')} className="hover:text-purple-400 transition underline">About Us</button>
          <span>•</span>
          <button onClick={() => setActiveModal('privacy')} className="hover:text-purple-400 transition underline">Privacy Policy</button>
          <span>•</span>
          <button onClick={() => setActiveModal('terms')} className="hover:text-purple-400 transition underline">Terms of Service</button>
          <span>•</span>
          <button onClick={() => setActiveModal('contact')} className="hover:text-purple-400 transition underline">Contact Us</button>
        </div>
      </footer>

      {/* 📜 LEGAL MODAL POPUPS */}
      {activeModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-[#12121a] p-8 rounded-3xl max-w-lg w-full text-white relative border border-white/10 shadow-2xl">
            <button
              onClick={() => setActiveModal(null)}
              className="absolute top-4 right-4 bg-red-500/80 hover:bg-red-600 text-white text-xs px-3 py-1.5 rounded-full transition"
            >
              ✕ Close
            </button>

            {activeModal === 'about' && (
              <div>
                <h2 className="text-2xl font-bold mb-3 text-purple-400">About Us</h2>
                <p className="text-sm text-gray-300 leading-relaxed">
                  BakBak Chat is a dynamic real-time communication platform built to bridge gaps between real people. Our platform empowers individuals to build communities, share thoughts anonymously, interact in voice channels, and enjoy interactive gaming experiences seamlessly.
                </p>
              </div>
            )}

            {activeModal === 'privacy' && (
              <div>
                <h2 className="text-2xl font-bold mb-3 text-purple-400">Privacy Policy</h2>
                <p className="text-sm text-gray-300 leading-relaxed">
                  Your privacy is paramount. BakBak Chat collects minimal information necessary for session authentication. We do not sell user data. Third-party advertising partners like Google AdSense may utilize cookies to serve contextual ads based on user visits.
                </p>
              </div>
            )}

            {activeModal === 'terms' && (
              <div>
                <h2 className="text-2xl font-bold mb-3 text-purple-400">Terms of Service</h2>
                <p className="text-sm text-gray-300 leading-relaxed">
                  By accessing BakBak Chat, users agree to uphold respectful community standards. Hate speech, abusive slangs, unauthorized link spamming, and harassment will lead to automated platform bans enforced by admin security systems.
                </p>
              </div>
            )}

            {activeModal === 'contact' && (
              <div>
                <h2 className="text-2xl font-bold mb-3 text-purple-400">Contact Us</h2>
                <p className="text-sm text-gray-300 leading-relaxed">
                  For queries, technical support, or copyright complaints, reach out to our team at:
                </p>
                <p className="text-sm font-bold text-orange-400 mt-3">
                  Email: support@bakbakchat.vercel.app
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}