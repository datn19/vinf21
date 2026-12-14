
function mulish(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const u16 = offset => view.getUint16(offset);
  const tables = {};
  for (let i = 0; i < u16(4); i++) {
    const p = 12 + i * 16;
    tables[String.fromCharCode(...bytes.slice(p,p+4))] = view.getUint32(p+8);
  }
  const cmap = tables.cmap + view.getUint32(tables.cmap + 8);
  if (u16(cmap) !== 4) throw Error('Unsupported Mulish cmap');
  const end = cmap + 14, size = u16(cmap + 6), start = end + size + 2;
  const chars = new Map();
  function glyph(ch) {
    const code = ch.charCodeAt(0);
    for (let i = 0; i < size; i += 2) {
      if (code > u16(end+i)) continue;
      const first = u16(start+i);
      if (first > code) break;
      const offset = start+2*size+i;
      const id = u16(offset) ? u16(offset+u16(offset)+2*(code-first)) : code;
      const gid = (id+u16(start+size+i)) & 65535;
      chars.set(gid,code);
      return gid;
    }
    return 0;
  }
  const width = id => Math.round(1000*u16(tables.hmtx+4*Math.min(id,u16(tables.hhea+34)-1))/u16(tables.head+18));
  return { glyph, width, chars };
}
const hex = n => n.toString(16).padStart(4,'0');
const bytes = s => new TextEncoder().encode(s);
function stream(data,attrs='') {
  return ['<< '+attrs+' /Length '+data.length+' >>\nstream\n', data, '\nendstream'];
}
function pdf(objects) {
  const chunks = [], offsets = [];
  let length = 0;
  function append(chunk) {
    const part = typeof chunk === 'string' ? bytes(chunk) : chunk;
    chunks.push(part);
    length += part.length;
  }
  append('%PDF-1.4\n');
  objects.forEach((obj,i) => {
    offsets.push(String(length).padStart(10,'0')+' 00000 n \n');
    append((i+1)+' 0 obj\n');
    for (const part of [obj].flat()) append(part);
    append('\nendobj\n');
  });
  const count = objects.length+1;
  append('xref\n0 '+count+'\n0000000000 65535 f \n'+offsets.join('')+
    'trailer\n<< /Size '+count+' /Root 1 0 R >>\nstartxref\n'+length+'\n%%EOF');
  return new Blob(chunks,{type:'application/pdf'});
}
export function estimatePDF(font, photo, {title,date,model,configuration,place,rows,words,note}) {
  const {glyph,width,chars} = mulish(font);
  const blue = '0.05 0.31 0.82', ink = '0.09 0.15 0.25';
  let commands = blue+' rg 0 589 420 6 re f\n';
  function text(str,x,y,pt,max,color=ink,right=false) {
    const ids = Array.from(str.normalize('NFC'),glyph);
    const em = ids.reduce((sum,id)=>sum+width(id),0)/1000;
    const size = Math.min(pt,max/em);
    commands += color+' rg BT /F '+size+' Tf '+(right ? x-size*em : x)+' '+y+' Td <'+ids.map(hex).join('')+'> Tj ET\n';
  }
  text('VINFAST',24,563,13,90,blue);
  text(date,396,563,10,140,ink,true);
  text(title,24,533,19,372);
  if (photo) commands += 'q 132 0 0 82 22 439 cm /Vehicle Do Q\n';
  const x = photo ? 163 : 24;
  text(model,x,499,15,396-x,blue);
  configuration.forEach((line,i)=>text(line,x,481-i*14,9,396-x));
  text(place,24,426,10,372);
  const items = rows.slice(0,-1);
  const step = Math.min(28,266/items.length);
  items.forEach(([label,value,child],i)=>{
    const y = 396-i*step;
    commands += '0.84 0.88 0.93 RG 0.45 w 24 '+(y-8)+' m 396 '+(y-8)+' l S\n';
    text(label,child?36:24,y,child?9:10,child?223:235);
    text(value,396,y,10,131,ink,true);
  });
  const [label,value] = rows.at(-1);
  commands += '0.93 0.96 1 rg 20 104 380 32 re f\n';
  text(label,26,116,11,210,blue);
  text(value,394,116,13,154,blue,true);
  const lines = [];
  for (const word of words.split(' ')) {
    if (!lines.length || lines.at(-1).length+word.length>66) lines.push(word);
    else lines[lines.length-1]+=' '+word;
  }
  lines.forEach((line,i)=>text(line,24,89-i*12,9,372));
  text(note,24,21,9,372);
  const entries = [...chars];
  let map = '/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /MulishUnicode def /CMapType 2 def\n1 begincodespacerange <0000> <FFFF> endcodespacerange\n';
  for (let i=0;i<entries.length;i+=100) {
    const block = entries.slice(i,i+100);
    map += block.length+' beginbfchar\n'+block.map(([g,c])=>'<'+hex(g)+'> <'+hex(c)+'>').join('\n')+'\nendbfchar\n';
  }
  map += 'endcmap CMapName currentdict /CMap defineresource pop end end';
  const widths = entries.map(([g])=>g+' ['+width(g)+']').join(' ');
  return pdf([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 419.53 595.28] /Resources << /Font << /F 5 0 R >> '+(photo?'/XObject << /Vehicle 10 0 R >>':'')+' >> /Contents 4 0 R >>',
    stream(bytes(commands)),
    '<< /Type /Font /Subtype /Type0 /BaseFont /Mulish /Encoding /Identity-H /DescendantFonts [6 0 R] /ToUnicode 9 0 R >>',
    '<< /Type /Font /Subtype /CIDFontType2 /BaseFont /Mulish /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor 7 0 R /CIDToGIDMap /Identity /DW 500 /W ['+widths+'] >>',
    '<< /Type /FontDescriptor /FontName /Mulish /Flags 32 /FontBBox [-500 -400 1500 1300] /ItalicAngle 0 /Ascent 1000 /Descent -250 /CapHeight 730 /StemV 80 /FontFile2 8 0 R >>',
    stream(font,'/Length1 '+font.length),stream(bytes(map)),
    ...(photo?[stream(photo,'/Type /XObject /Subtype /Image /Width 660 /Height 410 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode')]:[]),
  ]);
}

async function vehiclePhoto(sources) {
  for (const src of new Set(sources.filter(Boolean))) {
    try {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.src = src;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 660;
      canvas.height = 410;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'white';
      ctx.fillRect(0,0,660,410);
      const scale = Math.min(660/image.naturalWidth,410/image.naturalHeight);
      const w = image.naturalWidth*scale, h = image.naturalHeight*scale;
      ctx.drawImage(image,(660-w)/2,(410-h)/2,w,h);
      const blob = await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94));
      return new Uint8Array(await blob.arrayBuffer());
    } catch {  }
  }
}
export async function createEstimateFile(data,fontURL) {
  const [font,photo] = await Promise.all([
    fetch(fontURL).then(r => {
      if (!r.ok) throw Error('PDF font unavailable');
      return r.arrayBuffer();
    }),
    vehiclePhoto(data.images),
  ]);
  const name = 'VinFast-'+data.model.replace(/^VinFast\s*/i,'').replace(/[^a-z0-9]+/gi,'-')+'-Du-toan-lan-banh.pdf';
  return new File([estimatePDF(new Uint8Array(font),photo,data)], name, { type: 'application/pdf' });
}

export function downloadEstimateFile(file, preview = false) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  if (preview) {
    link.target = '_blank';
    link.rel = 'noopener';
  } else link.download = file.name;
  link.href = url;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
