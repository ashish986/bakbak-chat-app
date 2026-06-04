import "./globals.css";

// 🌐 Global Professional SEO & Google Verification Setup
export const metadata = {
  title: "BakBak Chat - Real-Time Global Chat Rooms",
  description: "Join BakBak Chat to connect, interact, and chat with friends or strangers globally in real-time. Safe, secure, and fast chat platform.",
  
  // 🔑 GOOGLE OWNERSHIP VERIFICATION LAYER
  verification: {
    google: "WV4Ua7KkGh_HKiZ6w8ypuZsIF1L-YkHOROl3zziCTKE", // 👈 Apni Google Search Console ki HTML tag waali key yahan chipkao
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased selection:bg-purple-500/30">
        {children}
      </body>
    </html>
  );
}