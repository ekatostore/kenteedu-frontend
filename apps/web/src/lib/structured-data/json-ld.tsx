/** JSON for a <script type="application/ld+json">, with "<" escaped so it can't close the tag. */
export function serializeJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/**
 * Structured data for search engines (schema.org). Render it in a Server Component;
 * it is a data block, not a script, so the Content Security Policy doesn't apply to it.
 */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // Safe: the content is our own data, serialised and escaped above.
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
