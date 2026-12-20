import {createHash} from 'node:crypto';
import {PDFName,PDFArray,PDFDict} from 'pdf-lib';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
export function pageFingerprints(document,count=15){
 return document.getPages().slice(0,count).map(page=>{
  const contents=page.node.Contents(),refs=contents instanceof PDFArray?contents.asArray():[contents],xobjects=page.node.Resources()?.lookupMaybe(PDFName.of('XObject'),PDFDict);
  return {mediaBox:page.getMediaBox(),contentStreams:refs.filter(Boolean).map(ref=>hash(document.context.lookup(ref).getContents())),images:xobjects?xobjects.entries().map(([name,ref])=>({name:name.toString(),sha256:hash(document.context.lookup(ref).getContents())})).sort((a,b)=>a.name.localeCompare(b.name)):[]};
 });
}
