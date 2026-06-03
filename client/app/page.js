"use client";

import Navbar from "../components/Navbar";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";

export default function Home() {

  const router = useRouter();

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

    <main className="min-h-screen bg-[#0b0b0f] text-white overflow-hidden">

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

          India's social platform for real conversations,
          live rooms and new friendships.

        </p>

        <div className="flex justify-center gap-5 mt-12">

          <button
            onClick={() => router.push("/signup")}
            className="px-8 py-4 rounded-full bg-gradient-to-r from-purple-600 to-orange-500 font-bold"
          >
            Join Now
          </button>

          <button
            onClick={() => router.push("/room/general")}
            className="px-8 py-4 rounded-full border border-white/20"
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
                onClick={() =>
                  router.push("/room/general")
                }
                className="px-5 py-3 rounded-full bg-gradient-to-r from-purple-600 to-orange-500"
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

      {/* CTA */}

      <section className="px-6 pb-24">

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

    </main>

  );
}