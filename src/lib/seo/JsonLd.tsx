/**
 * Renders one schema.org object as `application/ld+json`.
 *
 * `JSON.stringify` alone is not safe inside a <script>: a business description containing
 * `</script>` would close the tag and inject markup. Escaping `<`, `>` and `&` as unicode keeps the
 * JSON identical to a parser and inert to the HTML tokenizer. Every structured-data block on the
 * site goes through here, because some of them carry text that vendors wrote.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
