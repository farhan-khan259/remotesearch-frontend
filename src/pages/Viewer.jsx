import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {ArrowLeft,Globe2,LoaderCircle,Maximize2,Minimize2,Power,RefreshCw,Wifi,WifiOff,Keyboard} from 'lucide-react';
import {Brand,Status} from '../components/ui';
import {api} from '../services/api';
import {remotePoint} from '../services/remoteCoordinates';
const KEYS=new Set(['Enter','Backspace','Delete','Escape','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','PageUp','PageDown']);
export default function Viewer(){
 const {code}=useParams();const [state,setState]=useState({state:'connecting',message:'Connecting to session…'}),[hasFrame,setHasFrame]=useState(false),[attempt,setAttempt]=useState(0),[full,setFull]=useState(false),[typed,setTyped]=useState('');
 const ws=useRef(null),canvas=useRef(null),stage=useRef(null),tab=useRef(null),lastMove=useRef(0),touch=useRef(null),intentionalEnd=useRef(false);
 if(!tab.current)tab.current=crypto.randomUUID();
 const send=useCallback(msg=>{if(ws.current?.readyState===WebSocket.OPEN)ws.current.send(JSON.stringify(msg))},[]);
 useEffect(()=>{
  let cancelled=false,socket,seq=0,terminal=false,timer,retries=0;
  intentionalEnd.current=false;
  setState({state:'connecting',message:'Requesting a remote browser session…'});setHasFrame(false);
  const retry=()=>{
   if(cancelled||terminal||intentionalEnd.current)return;
   if(retries>=6){setState({state:'disconnected',message:'Connection lost. Select Reconnect to try again.'});return}
   const delay=Math.min(1000*2**retries++,15000);
   setState({state:'reconnecting',message:'Connection lost. Reconnecting to your existing session…'});
   timer=setTimeout(connect,delay);
  };
  async function connect(){try{
   const d=await api('/view/'+code+'/session',{method:'POST',body:{tab:tab.current}});
   if(cancelled)return;
   const url=(location.protocol==='https:'?'wss:':'ws:')+'//'+location.host+'/stream';
   socket=new WebSocket(url);socket.binaryType='arraybuffer';ws.current=socket;
   socket.onopen=()=>socket.send(JSON.stringify({type:'auth',token:d.token}));
   socket.onmessage=async e=>{
    if(cancelled)return;
    if(typeof e.data==='string'){try{const event=JSON.parse(e.data);if(event.type==='status'){retries=0;setState(event);if(['ended','expired','failed'].includes(event.state))terminal=true}else if(event.type==='notice')setState(s=>({...s,message:event.message}))}catch{}return}
    const id=++seq;
    try{const bitmap=await createImageBitmap(new Blob([e.data],{type:'image/jpeg'}));if(!cancelled&&canvas.current&&id===seq){const c=canvas.current;if(c.width!==bitmap.width||c.height!==bitmap.height){c.width=bitmap.width;c.height=bitmap.height}c.getContext('2d').drawImage(bitmap,0,0);setHasFrame(true);}bitmap.close()}catch{}
   };
   socket.onerror=()=>{};
   socket.onclose=e=>{if(cancelled||terminal||intentionalEnd.current)return;if(e.code===4001){terminal=true;setState({state:'disconnected',message:'This session was opened in another tab. Reconnect here to take it over.'});return}if(e.code===4003||e.code===4004){terminal=true;setState({state:'failed',message:'Session authorization failed or the link is unavailable.'});return}retry()};
  }catch(e){if(!cancelled){if(e.status>=400&&e.status<500){terminal=true;setState({state:'failed',message:e.message})}else retry()}}}
  void connect();
  return()=>{cancelled=true;clearTimeout(timer);if(socket)socket.close();if(ws.current===socket)ws.current=null}
 },[code,attempt]);
 useEffect(()=>{const fn=()=>setFull(!!document.fullscreenElement);document.addEventListener('fullscreenchange',fn);return()=>document.removeEventListener('fullscreenchange',fn)},[]);
 useEffect(()=>{const c=canvas.current;if(!c)return;const fn=e=>{const point=remotePoint(e.clientX,e.clientY,c);if(!point)return;e.preventDefault();send({type:'wheel',...point,dx:e.deltaX,dy:e.deltaY})};c.addEventListener('wheel',fn,{passive:false});return()=>c.removeEventListener('wheel',fn)},[send]);
 const point=e=>remotePoint(e.clientX,e.clientY,canvas.current);
 const stopped=['ended','expired','failed','disconnected'].includes(state.state);
 const paused=stopped||['connecting','reconnecting','queued','starting'].includes(state.state);
 async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await stage.current.requestFullscreen()}catch(e){setState(s=>({...s,message:'Fullscreen is unavailable in this browser.'}))}}
 function keydown(e){if(!hasFrame||paused)return;const key=e.key;if(e.metaKey||e.altKey)return;if(e.ctrlKey){const k=key.length===1?key.toUpperCase():key;if(['A','Z','Y','Backspace','Delete','Home','End'].includes(k)){e.preventDefault();send({type:'key',key:'Control+'+k})}return}if(key===' '){e.preventDefault();send({type:'key',key:'Space'});return}if(KEYS.has(key)){e.preventDefault();send({type:'key',key});return}if(key&&Array.from(key).length===1){e.preventDefault();send({type:'text',text:key})}}
 function sendText(e){e.preventDefault();if(typed){for(let i=0;i<typed.length;i+=256)send({type:'text',text:typed.slice(i,i+256)});setTyped('');canvas.current.focus({preventScroll:true})}}
 return <div className="viewer-page"><header className="viewer-top"><Brand/><div className="viewer-meta"><span className="session-dot"/><span>Remote browser session</span></div><Link to="/" className="btn secondary small">Home</Link></header><div className="viewer-container" ref={stage}><div className="viewer-toolbar"><div><div className="viewer-title"><Globe2 size={21}/><strong>Remote browser</strong><Status value={state.state}/></div><p role="status" aria-live="polite">{state.message}{state.position?' Queue position: '+state.position+'.':''}</p></div><div className="actions"><button className="iconbtn" title="Back" disabled={!hasFrame||paused} onClick={()=>send({type:'back'})}><ArrowLeft size={19}/></button><button className="iconbtn" title="Reload" disabled={!hasFrame||paused} onClick={()=>send({type:'reload'})}><RefreshCw size={19}/></button><button className="iconbtn" title={full?'Exit fullscreen':'Fullscreen'} onClick={fullscreen}>{full?<Minimize2 size={19}/>:<Maximize2 size={19}/>}</button>{stopped?<button className="btn primary small" onClick={()=>setAttempt(x=>x+1)}><Wifi size={16}/>Reconnect</button>:<button className="btn danger-btn small" disabled={paused} onClick={()=>{intentionalEnd.current=true;send({type:'end'});setState({state:'ended',message:'Session ended.'});setHasFrame(false)}}><Power size={16}/>End session</button>}</div></div><div className="remote-stage">
 <canvas ref={canvas} width={1280} height={800} tabIndex={0} aria-label="Live remote Chromium screen; focus to use mouse and keyboard" className={hasFrame?'remote-canvas':'remote-canvas hidden-canvas'} onPointerDown={e=>{if(paused||!hasFrame)return;const p=point(e);if(!p)return;canvas.current.focus({preventScroll:true});if(e.pointerType==='touch'){touch.current={x:e.clientX,y:e.clientY,point:p,moved:false};e.currentTarget.setPointerCapture(e.pointerId)}}} onPointerMove={e=>{if(!hasFrame||paused)return;const p=point(e);if(e.pointerType==='touch'&&touch.current){if(!p){touch.current.moved=true;return}const delta=touch.current.y-e.clientY;if(Math.abs(delta)>5){touch.current.moved=true;send({type:'wheel',...p,dx:0,dy:delta*2});touch.current.y=e.clientY}return}if(!p)return;if(Date.now()-lastMove.current>35){lastMove.current=Date.now();send({type:'move',...p})}}} onPointerUp={e=>{if(paused)return;if(e.pointerType==='touch'){if(touch.current&&!touch.current.moved&&point(e))send({type:'click',...touch.current.point});touch.current=null}else if(e.button===0){const p=point(e);if(p)send({type:'click',...p})}}} onKeyDown={keydown} onPaste={e=>{e.preventDefault();if(paused)return;const t=e.clipboardData.getData('text/plain');for(let i=0;i<Math.min(t.length,2048);i+=256)send({type:'text',text:t.slice(i,i+256)})}}/>
 {(!hasFrame||paused)&&<div className="viewer-overlay"><div className="viewer-loading-icon">{stopped?<WifiOff size={35}/>:<LoaderCircle className="spin" size={40}/>}</div><h2>{stopped?'Session unavailable':state.state==='reconnecting'?'Reconnecting':state.state==='queued'?'Waiting for capacity':'Starting remote browser'}</h2><p>{state.message}</p>{stopped&&<button className="btn primary" onClick={()=>setAttempt(x=>x+1)}>Reconnect <RefreshCw size={17}/></button>}</div>}
 </div><div className="viewer-footer"><span><Keyboard size={16}/> Click inside the view to type; scroll to navigate.</span><span>Frames are rendered on the VPS · External navigation restricted</span></div><form className="mobile-input" onSubmit={sendText}><input value={typed} onChange={e=>setTyped(e.target.value)} maxLength={1024} placeholder="Type into the focused remote field" aria-label="Remote text input"/><button disabled={!hasFrame||paused||!typed} className="btn secondary">Send text</button><button type="button" className="btn secondary" disabled={!hasFrame||paused} onClick={()=>send({type:'key',key:'Enter'})}>Enter</button></form></div></div>
}
