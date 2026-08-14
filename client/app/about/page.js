export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#0b0b0f] text-white px-6 py-12">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold mb-6">About BakBak Chat</h1>

        <p className="mb-4 text-gray-300">
          Welcome to BakBak Chat, a modern online communication platform designed
          to make real-time conversations simple, accessible, and engaging.
        </p>

        <h2 className="text-2xl font-semibold mt-8 mb-4">Our Mission</h2>
        <p className="text-gray-300">
          Our mission is to help people connect and communicate more effectively
          through a fast, user-friendly, and accessible platform.
        </p>

        <h2 className="text-2xl font-semibold mt-8 mb-4">
          What is BakBak Chat?
        </h2>
        <p className="text-gray-300">
          BakBak Chat is an online chat room platform that allows users to create
          and join conversations in real time.
        </p>

        <h2 className="text-2xl font-semibold mt-8 mb-4">Key Features</h2>
        <ul className="list-disc pl-6 text-gray-300 space-y-2">
          <li>Real-Time Messaging</li>
          <li>Easy Room Creation</li>
          <li>User-Friendly Interface</li>
          <li>Mobile and Desktop Support</li>
          <li>Fast Performance</li>
        </ul>

        <h2 className="text-2xl font-semibold mt-8 mb-4">
          Privacy and Security
        </h2>
        <p className="text-gray-300">
          We take reasonable measures to protect user information and maintain
          the reliability of our services.
        </p>

        <h2 className="text-2xl font-semibold mt-8 mb-4">Contact Us</h2>
        <p className="text-gray-300">
          Email: ashishdeveco@gmail.com
        </p>
      </div>
    </div>
  );
}