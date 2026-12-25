(() => {
  // Builds an article in this page with DOM calls (no innerHTML), as a web page with three paragraphs.
  const old = document.getElementById('r23-src'); if (old) old.remove();
  const box = document.createElement('article'); box.id = 'r23-src';
  const P = ['雨是在傍晚落下来的，先是几点，后来连成了线。', '沈知微收了伞，站在廊下，看见院子里那盏灯还亮着。', '“你回来了。”屋里有人说，声音很轻，像怕惊动什么。'];
  for (const t of P) { const p = document.createElement('p'); p.textContent = t; box.appendChild(p); }
  document.body.appendChild(box);
  const r = document.createRange(); r.setStart(box.firstChild.firstChild, 0); r.setEnd(box.lastChild.firstChild, box.lastChild.firstChild.length);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  return s.toString();
})()
