import "./globals.css";

export const metadata = {
  title: "BakBak Chat - Real-Time Global Chat Rooms",
  description: "Join BakBak Chat to connect, interact, and chat with friends or strangers globally in real-time. Safe, secure, and fast chat platform.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta name="google-site-verification" content="xNUqIIfvAJXoh5bPlO5Qg03CmT9w1bIA5ccsekmi3f0" />
      </head>
      <body className="antialiased selection:bg-purple-500/30">
        {children}
      </body>
    </html>
  );
}