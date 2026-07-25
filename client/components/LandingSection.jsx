'use client';

import React, { useState } from "react";

export default function LandingSection() {
  const [activeModal, setActiveModal] = useState(null);

  return (
    <div className="w-full bg-slate-900 text-slate-100 pt-8 border-t border-slate-700 font-sans">
      {/* 🚀 HERO TEXT & FEATURES SECTION FOR ADSENSE */}
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-2xl font-bold text-sky-400 text-center mb-4">
          Welcome to BakBak Chat – Free Real-Time Chat Rooms
        </h1>
        <p className="text-slate-300 text-center text-sm leading-relaxed mb-6">
          BakBak Chat is a modern, fast, and secure web application designed for seamless global communication. 
          Connect with people, create custom chat rooms, play interactive real-time mini-games like Tic-Tac-Toe, 
          and send private messages instantly without any lag.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-6">
          <div className="bg-slate-800 p-4 rounded-lg border border-slate-700">
            <h3 className="font-semibold text-sky-300 mb-1">⚡ Instant Messaging</h3>
            <p className="text-xs text-slate-400">Lightning fast Socket.io WebSocket connections ensuring zero-delay message delivery.</p>
          </div>
          <div className="bg-slate-800 p-4 rounded-lg border border-slate-700">
            <h3 className="font-semibold text-sky-300 mb-1">🎮 Built-in Mini Games</h3>
            <p className="text-xs text-slate-400">Challenge active users directly in the room with live interactive games.</p>
          </div>
          <div className="bg-slate-800 p-4 rounded-lg border border-slate-700">
            <h3 className="font-semibold text-sky-300 mb-1">🔒 Safe & Moderated</h3>
            <p className="text-xs text-slate-400">Strict automated profanity filters and admin controls to ensure a friendly community.</p>
          </div>
        </div>

        {/* ❓ FAQ SECTION FOR ADSENSE CRAWLERS */}
        <h2 className="text-lg font-semibold text-sky-400 mt-8 mb-3">Frequently Asked Questions</h2>
        <div className="bg-slate-800 p-4 rounded-lg text-xs space-y-2 text-slate-300">
          <p className="font-bold text-slate-200">Q: Is BakBak Chat free to use?</p>
          <p className="text-slate-400 mb-2">Yes, BakBak Chat is 100% free for everyone around the globe.</p>
          <p className="font-bold text-slate-200">Q: Do I need to install any software?</p>
          <p className="text-slate-400">No, it works directly inside any web browser on mobile or desktop.</p>
        </div>
      </div>

      {/* 🔻 MANDATORY ADSENSE FOOTER LINKS */}
      <footer className="mt-10 py-6 text-center bg-slate-950 border-t border-slate-800 text-xs text-slate-500">
        <p>© 2026 BakBak Chat. All rights reserved.</p>
        <div className="mt-2 space-x-2">
          <button onClick={() => setActiveModal('about')} className="text-sky-400 hover:underline">About Us</button>
          <span>|</span>
          <button onClick={() => setActiveModal('privacy')} className="text-sky-400 hover:underline">Privacy Policy</button>
          <span>|</span>
          <button onClick={() => setActiveModal('terms')} className="text-sky-400 hover:underline">Terms of Service</button>
          <span>|</span>
          <button onClick={() => setActiveModal('contact')} className="text-sky-400 hover:underline">Contact Us</button>
        </div>
      </footer>

      {/* 📜 LEGAL MODAL POPUP */}
      {activeModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-800 p-6 rounded-xl max-w-md w-full text-slate-100 relative shadow-2xl border border-slate-700">
            <button 
              onClick={() => setActiveModal(null)} 
              className="absolute top-3 right-3 bg-red-500 hover:bg-red-600 text-white text-xs px-2 py-1 rounded"
            >
              ✕ Close
            </button>
            
            {activeModal === 'about' && (
              <div>
                <h2 className="text-lg font-bold mb-2 text-sky-400">About Us</h2>
                <p className="text-xs text-slate-300 leading-relaxed">BakBak Chat is an open social platform dedicated to bringing people together. Our mission is to provide an interactive, real-time environment where users can converse, share thoughts, and engage in friendly games safely.</p>
              </div>
            )}

            {activeModal === 'privacy' && (
              <div>
                <h2 className="text-lg font-bold mb-2 text-sky-400">Privacy Policy</h2>
                <p className="text-xs text-slate-300 leading-relaxed">We value your privacy. BakBak Chat does not sell personal data to third parties. We use standard browser cookies and local storage to keep you logged in and improve user experience. AdSense and Google cookies may be used to serve relevant ads.</p>
              </div>
            )}

            {activeModal === 'terms' && (
              <div>
                <h2 className="text-lg font-bold mb-2 text-sky-400">Terms of Service</h2>
                <p className="text-xs text-slate-300 leading-relaxed">By using BakBak Chat, you agree not to use abusive language, post spam/malicious links, or harass other users. Violations will result in automated bans or global kicks by platform administrators.</p>
              </div>
            )}

            {activeModal === 'contact' && (
              <div>
                <h2 className="text-lg font-bold mb-2 text-sky-400">Contact Us</h2>
                <p className="text-xs text-slate-300 leading-relaxed">Have questions, feedback, or need support? Reach out to our technical team at:</p>
                <p className="text-xs font-bold text-sky-300 mt-2">Email: support@bakbakchat.vercel.app</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}