import Link from "next/link";

export default function TenantNotFound() {
  return (
    <div
      className="md:ml-60 min-h-screen flex items-center justify-center"
      style={{ backgroundColor: "var(--surface)" }}
    >
      <div className="text-center px-6">
        <h1 className="text-2xl font-bold mb-2" style={{ color: "var(--text-primary)" }}>
          Tenant not found
        </h1>
        <p className="text-sm mb-6" style={{ color: "var(--text-secondary)" }}>
          The tenant you are looking for does not exist or may have been removed.
        </p>
        <Link
          href="/tenants"
          className="text-sm font-medium"
          style={{ color: "var(--accent)" }}
        >
          ← Back to Tenants
        </Link>
      </div>
    </div>
  );
}
