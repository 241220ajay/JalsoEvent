/* Makes a PDF table. Pages are drawn as pictures by the browser, so Gujarati text always comes out right.
   No library is needed. The text in the PDF cannot be selected or searched. */
(function (root) {
  'use strict';
  const PAGE_W = 842, PAGE_H = 595, MARGIN = 24, SCALE = 2.4; // A4 landscape, in points
  const COLORS = { black: '#0a0b0c', gold: '#f0b44a', cream: '#fff6cf', line: '#cfccd4', soft: '#f6f5f8', muted: '#5d5966' };

  // Puts JPEG pages into a PDF file. Returns its bytes.
  function assemble(pages, title) {
    const enc = new TextEncoder(), parts = [], offsets = [];
    let size = 0;
    const push = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); size += b.length; };
    const object = (n, ...body) => { offsets[n] = size; push(n + ' 0 obj\n'); body.forEach(push); push('\nendobj\n'); };
    const hex = 'FEFF' + [...title].map(c => c.codePointAt(0)).map(c => (c > 0xffff ? 0x3f : c).toString(16).padStart(4, '0')).join('');
    push('%PDF-1.4\n%'); push(new Uint8Array([0xe2, 0xe3, 0xcf, 0xd3])); push('\n');
    object(1, '<< /Type /Catalog /Pages 2 0 R >>');
    object(2, '<< /Type /Pages /Count ' + pages.length + ' /Kids [' + pages.map((_, i) => 4 + i * 3 + ' 0 R').join(' ') + '] >>');
    object(3, '<< /Title <' + hex + '> /Producer (Jalso Event) >>');
    pages.forEach((p, i) => {
      const n = 4 + i * 3, draw = 'q ' + PAGE_W + ' 0 0 ' + PAGE_H + ' 0 0 cm /P Do Q';
      object(n, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PAGE_W + ' ' + PAGE_H + '] /Contents ' + (n + 1) + ' 0 R /Resources << /XObject << /P ' + (n + 2) + ' 0 R >> >> >>');
      object(n + 1, '<< /Length ' + draw.length + ' >>\nstream\n' + draw + '\nendstream');
      object(n + 2, '<< /Type /XObject /Subtype /Image /Width ' + p.width + ' /Height ' + p.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpeg.length + ' >>\nstream\n', p.jpeg, '\nendstream');
    });
    const start = size, count = offsets.length;
    push('xref\n0 ' + count + '\n0000000000 65535 f \n' + offsets.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join(''));
    push('trailer\n<< /Size ' + count + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + start + '\n%%EOF\n');
    const out = new Uint8Array(size);
    let at = 0;
    parts.forEach(b => { out.set(b, at); at += b.length; });
    return out;
  }

  const letters = s => (root.Intl && Intl.Segmenter ? [...new Intl.Segmenter().segment(s)].map(x => x.segment) : Array.from(s));
  function wrap(ctx, text, width) {
    const lines = [];
    let line = '';
    String(text).split(/\s+/).filter(Boolean).forEach(word => {
      if (ctx.measureText(line ? line + ' ' + word : word).width <= width) { line = line ? line + ' ' + word : word; return; }
      if (line) lines.push(line);
      line = '';
      letters(word).forEach(c => { if (line && ctx.measureText(line + c).width > width) { lines.push(line); line = ''; } line += c; });
    });
    if (line) lines.push(line);
    return lines;
  }

  /* doc: { title, summary: [lines], columns: [{ name, width, right }], rows: [[cell]], pageLabel(n, total), logo }
     A cell is a list of { text, bold, muted }. */
  async function table(doc) {
    const fonts = root.document.fonts;
    if (fonts) await Promise.all(['700 16px Baloo', '400 9px Mukta', '600 9px Mukta'].flatMap(f => [fonts.load(f, 'Aa'), fonts.load(f, 'ગુ₹')])).catch(() => {});
    const canvas = root.document.createElement('canvas');
    canvas.width = Math.round(PAGE_W * SCALE); canvas.height = Math.round(PAGE_H * SCALE);
    const ctx = canvas.getContext('2d');
    const font = bold => { ctx.font = (bold ? '600' : '400') + ' 9px Mukta, "Noto Sans Gujarati", sans-serif'; };
    const PAD = 4, LINE = 12, BOTTOM = PAGE_H - 34;

    // Work out every row's height first, so the number of pages is known.
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    const measure = (cells, bold) => {
      const lines = cells.map((cell, i) => cell.flatMap(p => { font(bold || p.bold); return wrap(ctx, p.text, doc.columns[i].width - PAD * 2).map(text => ({ text, bold: bold || p.bold, muted: p.muted })); }));
      return { lines, height: Math.max(1, ...lines.map(l => l.length)) * LINE + PAD * 2 };
    };
    const head = measure(doc.columns.map(c => [{ text: c.name }]), true);
    const rows = doc.rows.map(r => measure(r));
    const firstTop = 74 + doc.summary.length * 13, laterTop = MARGIN;
    const pages = [[]];
    let y = firstTop + head.height;
    rows.forEach(r => {
      if (y + r.height > BOTTOM && pages[pages.length - 1].length) { pages.push([]); y = laterTop + head.height; }
      pages[pages.length - 1].push(r); y += r.height;
    });

    const drawRow = (r, top, color) => {
      let x = MARGIN;
      doc.columns.forEach((c, i) => {
        r.lines[i].forEach((l, k) => {
          font(l.bold); ctx.fillStyle = color || (l.muted ? COLORS.muted : COLORS.black); ctx.textAlign = c.right ? 'right' : 'left';
          ctx.fillText(l.text, c.right ? x + c.width - PAD : x + PAD, top + PAD + 9 + k * LINE);
        });
        x += c.width;
      });
    };
    const width = doc.columns.reduce((t, c) => t + c.width, 0), done = [];
    for (let n = 0; n < pages.length; n++) {
      ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, PAGE_W, PAGE_H);
      let top = laterTop;
      if (!n) {
        if (doc.logo) ctx.drawImage(doc.logo, MARGIN, 16, 48, 48);
        ctx.textAlign = 'left'; ctx.fillStyle = COLORS.black;
        ctx.font = '700 19px Baloo, "Noto Sans Gujarati", sans-serif';
        ctx.fillText(doc.title, MARGIN + (doc.logo ? 58 : 0), 46);
        doc.summary.forEach((s, i) => { font(i > 0); ctx.fillStyle = i ? COLORS.black : COLORS.muted; ctx.fillText(s, MARGIN, 80 + i * 13); });
        top = firstTop;
      }
      ctx.fillStyle = COLORS.black; ctx.fillRect(MARGIN, top, width, head.height);
      drawRow(head, top, COLORS.gold);
      top += head.height;
      pages[n].forEach((r, i) => {
        if (i % 2) { ctx.fillStyle = COLORS.soft; ctx.fillRect(MARGIN, top, width, r.height); }
        drawRow(r, top);
        top += r.height;
        ctx.fillStyle = COLORS.line; ctx.fillRect(MARGIN, top - 0.5, width, 0.5);
      });
      font(false); ctx.fillStyle = COLORS.muted; ctx.textAlign = 'right';
      ctx.fillText(doc.pageLabel(n + 1, pages.length), PAGE_W - MARGIN, PAGE_H - 16);
      const blob = await new Promise(ok => canvas.toBlob(ok, 'image/jpeg', 0.86));
      if (!blob) throw new Error('page could not be drawn');
      done.push({ width: canvas.width, height: canvas.height, jpeg: new Uint8Array(await blob.arrayBuffer()) });
    }
    return assemble(done, doc.title);
  }

  const api = { assemble, table };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.JalsoPdf = api;
})(typeof window !== 'undefined' ? window : globalThis);
