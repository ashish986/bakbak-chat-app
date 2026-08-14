export default function FAQPage() {
  return (
    <div className="min-h-screen bg-[#0b0b0f] text-white px-6 py-12">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold mb-6">
          Frequently Asked Questions
        </h1>

        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold">
              What is BakBak Chat?
            </h2>
            <p className="text-gray-300">
              BakBak Chat is an online chat platform that allows users to create
              and join chat rooms for real-time communication.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold">
              Is BakBak Chat free to use?
            </h2>
            <p className="text-gray-300">
              Yes, BakBak Chat offers free access to its core features.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold">
              How can I contact support?
            </h2>
            <p className="text-gray-300">
              Contact us at ashishdeveco@gmail.com
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}