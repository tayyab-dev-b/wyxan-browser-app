import DOMPurify from 'isomorphic-dompurify';

// THE containment line: published HTML is cleaned on the server, and every
// link is rewritten from href= into data-address= so a published page can
// never navigate anywhere by itself. Only our browser shell reads
// data-address and performs navigation.
export function sanitizeAndRewriteLinks(rawHtml: string): string {
  const clean = DOMPurify.sanitize(rawHtml, {
    FORBID_TAGS: [
      'script',
      'style',
      'iframe',
      'form',
      'input',
      'button',
      'textarea',
      'select',
      'object',
      'embed',
      'link',
      'meta',
      'base',
    ],
  });
  return clean.replace(
    /<a([^>]*?)href="([^"]+)"([^>]*)>/gi,
    '<a$1$3 data-address="$2">',
  );
}
