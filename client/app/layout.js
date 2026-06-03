import "./globals.css";

export const metadata = {
  title: "BakBak",
  description: "India's Conversation Platform"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}