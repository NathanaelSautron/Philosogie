/* Rendu d'un Markdown réduit : ### titres, listes, tableaux, > citations, **gras**, *italique*. */
import { esc } from "./utils.js";

export const inline = s => esc(s)
  .replace(/\*\*\[(.+?)\]\*\*/g, '<span class="pp-tag">$1</span>')
  .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
  .replace(/\*(.+?)\*/g, "<em>$1</em>");

export function rich(md) {
  const out = [];
  const lines = String(md || "").split("\n");
  let i = 0;
  const take = re => { const b = []; while (i < lines.length && re.test(lines[i])) b.push(lines[i++]); return b; };
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith("### ")) { out.push(`<h3>${inline(l.slice(4))}</h3>`); i++; }
    else if (l.startsWith("- ")) out.push(`<ul>${take(/^- /).map(x => `<li>${inline(x.slice(2))}</li>`).join("")}</ul>`);
    else if (/^\d+\. /.test(l)) out.push(`<ol>${take(/^\d+\. /).map(x => `<li>${inline(x.replace(/^\d+\. /, ""))}</li>`).join("")}</ol>`);
    else if (l.startsWith("> ")) out.push(`<blockquote>${take(/^> /).map(x => `<p>${inline(x.slice(2))}</p>`).join("")}</blockquote>`);
    else if (l.startsWith("|")) {
      const rows = take(/^\|/).map(r => r.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim()));
      const [head, , ...body] = rows;
      out.push(`<div class="pp-table"><table><thead><tr>${head.map(c => `<th scope="col">${inline(c)}</th>`).join("")}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
    }
    else { out.push(`<p>${inline(l)}</p>`); i++; }
  }
  return out.join("");
}

export const plain = s => String(s || "").replace(/\*\*|\*|^#+ |^- |^> /gm, "");
