export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#0b0b0f] text-white px-6 py-12">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold mb-6">Terms and Conditions</h1>

        <p className="mb-4 text-gray-300">
          Welcome to BakBak Chat. These Terms and Conditions govern your access
          to and use of the platform.
        </p>

        <h2 className="text-2xl font-semibold mt-8 mb-4">
          Acceptance of Terms
        </h2>

        <ul className="list-disc pl-6 text-gray-300 space-y-2">
          <li>You are legally permitted to use the service.</li>
          <li>You agree to comply with applicable laws.</li>
          <li>You accept responsibility for your activities.</li>
        </ul>

        <h2 className="text-2xl font-semibold mt-8 mb-4">
          Contact Information
        </h2>

        <p className="text-gray-300">
          Email: ashishdeveco@gmail.com
        </p>
      </div>
    </div>
  );
}