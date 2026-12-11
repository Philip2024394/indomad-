/**
 * `<JsonLd>` — emit a `<script type="application/ld+json">` tag with
 * a structured-data payload.
 *
 * Rendered in the body is intentional: Next.js' App Router supports
 * injecting JSON-LD script tags from Server Components directly, and
 * both Google and Bing consume them from anywhere in the document.
 *
 * `data` is serialised at build / server-render time. No secrets or
 * user input should ever pass through this component — SSR-only
 * JSON-serialisation is used.
 */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
