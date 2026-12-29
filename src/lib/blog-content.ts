// Article text is plain text. The only markup inside a paragraph is a link to a page of the site,
// written [texte](/chemin). Anything else, including a link to another site, stays plain text.
export type InlinePart = { text: string; href?: string };

const LINK = /\[([^\]\n]+)\]\((\/(?!\/)[^\s()]*)\)/g;

export function inlineParts(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    const [whole, label, href] = match;
    if (label === undefined || href === undefined) continue;
    if (match.index > last) parts.push({ text: text.slice(last, match.index) });
    parts.push({ text: label, href });
    last = match.index + whole.length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

export function plainText(text: string) {
  return inlineParts(text)
    .map((part) => part.text)
    .join("");
}
