"use client";

import { ApiReferenceReact } from "@scalar/api-reference-react";
import "@scalar/api-reference-react/style.css";

type ApiDocsClientProps = {
  specUrl: string;
};

export function ApiDocsClient({ specUrl }: ApiDocsClientProps) {
  return (
    <ApiReferenceReact
      configuration={{
        url: specUrl,
        theme: "default",
        hideModels: false,
      }}
    />
  );
}
