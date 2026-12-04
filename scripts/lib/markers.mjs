// Replace the text between <!-- NAME:START --> and <!-- NAME:END --> in a string.
// The markers stay in place, so the next run can find them again.
export function replaceSection(doc, name, body) {
  const start = `<!-- ${name}:START -->`;
  const end = `<!-- ${name}:END -->`;
  const i = doc.indexOf(start);
  const j = doc.indexOf(end);
  if (i === -1 || j === -1 || j < i) {
    throw new Error(`Markers for ${name} not found in README`);
  }
  return doc.slice(0, i + start.length) + "\n" + body.trim() + "\n" + doc.slice(j);
}

// Markdown escape for text that came from somewhere else (blog titles, API data).
// Without this, a post called "[click](javascript:...)" becomes a link in your README.
export function md(text) {
  return String(text).replace(/[\\`*_{}\[\]()<>#+!|]/g, (c) => "\\" + c);
}
