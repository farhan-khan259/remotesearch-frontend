// The canvas may have empty margins when its box and the streamed frame have
// different aspect ratios (notably in portrait fullscreen mode).
export function remotePoint(clientX,clientY,canvas){
 const rect=canvas.getBoundingClientRect();
 if(!rect.width||!rect.height||!canvas.width||!canvas.height)return null;
 const scale=Math.min(rect.width/canvas.width,rect.height/canvas.height);
 const width=canvas.width*scale,height=canvas.height*scale;
 const x=clientX-(rect.left+(rect.width-width)/2),y=clientY-(rect.top+(rect.height-height)/2);
 if(x<0||y<0||x>=width||y>=height)return null;
 return {x:x/width*1280,y:y/height*800};
}
