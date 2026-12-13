// Reuse the existing theme controls/key inside the viewer's existing options panel.
const moveTheme=()=>{const group=document.querySelector('.theme-switch'),options=document.querySelector('.viewer-options .zoom-tools');if(group&&options)options.append(group)};
document.addEventListener('DOMContentLoaded',moveTheme,{once:true});if(document.readyState==='complete')moveTheme();
