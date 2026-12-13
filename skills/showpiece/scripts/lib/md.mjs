// Tiny markdown helpers shared by the gate and the concepts check.

const COMMENT_RE = /<!--[\s\S]*?-->/g;

export function stripComments(text) {
  return String(text).replace(COMMENT_RE, '');
}

// "## Title" -> body (text up to the next "## " line). "### " cards stay in the body.
export function parseSections(markdown) {
  const sections = new Map();
  let current = null;
  let lines = [];
  const flush = () => {
    if (current !== null) sections.set(current, lines.join('\n'));
  };
  for (const line of String(markdown).split(/\r?\n/)) {
    const m = line.match(/^## +(.+?)\s*$/);
    if (m) {
      flush();
      current = m[1];
      lines = [];
    } else if (current !== null) {
      lines.push(line);
    }
  }
  flush();
  return sections;
}

// A body is filled when, after removing HTML comments and whitespace, something is left and no _TODO_ remains.
export function isFilled(body) {
  if (typeof body !== 'string') return false;
  const text = stripComments(body);
  return text.trim() !== '' && !text.includes('_TODO_');
}
