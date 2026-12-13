export function JsonLd({ data }: { data: unknown }) {
  // Only static, server-generated schema objects are passed here.
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
