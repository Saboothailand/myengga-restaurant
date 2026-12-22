import React,{createRef} from '../packages/m31-rich-editor/node_modules/react';
import {createRoot} from '../packages/m31-rich-editor/node_modules/react-dom/client';
import {M31RichEditor,type M31RichEditorHandle} from '../packages/m31-rich-editor/src/index';
export function mountM31Editor(element:HTMLElement,{value='',onChange,imageUpload,locale='ko',placeholder='내용을 입력해 주세요.'}:{value?:string,onChange:(html:string)=>void,imageUpload:(file:File)=>Promise<string>,locale?:any,placeholder?:string}){
 const root=createRoot(element),ref=createRef<M31RichEditorHandle>();
 root.render(<M31RichEditor ref={ref} value={value} onChange={onChange} imageUpload={imageUpload} locale={locale} placeholder={placeholder} minHeight={300} />);
 return {getHTML:()=>ref.current?.flush()??value,hasPendingUploads:()=>ref.current?.hasPendingUploads()??false,destroy:()=>root.unmount()};
}
