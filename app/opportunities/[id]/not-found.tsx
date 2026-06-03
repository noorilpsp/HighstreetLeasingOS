import Link from "next/link";

export default function OpportunityNotFound() {
  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: "var(--surface)" }}>
      <div className="px-6 py-6 md:py-8">
        <h1
          className="text-2xl font-bold mb-2"
          style={{ color: "var(--text-primary)" }}
        >
          Opportunity not found
        </h1>
        <p className="text-sm mb-6" style={{ color: "var(--text-secondary)" }}>
          The opportunity you are looking for does not exist or may have been removed.
        </p>
        <Link
          href="/opportunities"
          className="text-sm font-medium"
          style={{ color: "var(--accent)" }}
        >
          Back to opportunities
        </Link>
      </div>
    </div>
  );
}
