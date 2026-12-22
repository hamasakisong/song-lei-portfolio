/* Minimal offline SpreadsheetML workbook. Data stays in this tab. */
function downloadTable(filename, rows) {
  const utf = new TextEncoder(), esc = v => String(v ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', ns='http://schemas.openxmlformats.org/';
  const col = i => {let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
  const sheet=rows.map((row,r)=>'<row r="'+(r+1)+'">'+row.map((v,c)=>'<c r="'+col(c)+(r+1)+'" '+(typeof v==='number' && Number.isFinite(v)?'t="n"><v>'+v+'</v>':'t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is>')+'</c>').join('')+'</row>').join('');
  const files={
    '[Content_Types].xml':xml+'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    '_rels/.rels':xml+'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+ns+'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml':xml+'<workbook xmlns="'+ns+'spreadsheetml/2006/main" xmlns:r="'+ns+'officeDocument/2006/relationships"><sheets><sheet name="数据" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':xml+'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+ns+'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml':xml+'<worksheet xmlns="'+ns+'spreadsheetml/2006/main"><sheetData>'+sheet+'</sheetData></worksheet>'
  };
  const le=(...fields)=>{let buf=new Uint8Array(fields.reduce((n,[k])=>n+k,0)),a=new DataView(buf.buffer),p=0;for(const [k,x] of fields){a[k===2?'setUint16':'setUint32'](p,x,true);p+=k}return buf};
  const u2=x=>[2,x],u4=x=>[4,x],records=[],cd=[];let pos=0;
  for(const [name,content] of Object.entries(files)){
    const n=utf.encode(name),data=utf.encode(content);let crc=-1;for(const b of data){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}crc=(~crc)>>>0;
    const shared=[u2(20),u2(0),u2(0),u2(0),u2(33),u4(crc),u4(data.length),u4(data.length),u2(n.length),u2(0)];
    let head=le(u4(0x04034b50),...shared);records.push(head,n,data);
    cd.push(le(u4(0x02014b50),u2(20),...shared,u2(0),u2(0),u2(0),u4(0),u4(pos)),n);pos+=head.length+n.length+data.length;
  }
  const size=cd.reduce((sum,x)=>sum+x.length,0), count=Object.keys(files).length;
  const blob=new Blob([...records,...cd,le(u4(0x06054b50),u2(0),u2(0),u2(count),u2(count),u4(size),u4(pos),u2(0))],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  saveLocalFile(filename+'.xlsx',blob);
}
function saveLocalFile(filename, blob) {
  const link=document.createElement('a'), href=URL.createObjectURL(blob);link.href=href;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(href),3000);
}
