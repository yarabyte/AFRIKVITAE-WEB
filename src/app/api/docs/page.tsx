import { notFound } from "next/navigation";

import { ApiDocsClient } from "./api-docs-client";

export default function ApiDocsPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <main className="min-h-screen bg-white">
      <ApiDocsClient specUrl="/api/v1/openapi.json" />
    </main>
  );
}
