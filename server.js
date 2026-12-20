// Neon Circuit: serves the game and relays race state between players.
// All room data lives in memory only and is gone when a room empties or the server restarts.
const http=require("http"),fs=require("fs"),path=require("path"),{WebSocketServer}=require("ws");
const PORT=process.env.PORT||3000,FILE=path.join(__dirname,"public","index.html");
const server=http.createServer((req,res)=>{
  if(req.url==="/healthz"){res.end("ok");return}
  fs.readFile(FILE,(e,b)=>{if(e){res.writeHead(500);return res.end("index.html missing")}
    res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});res.end(b)})});
const wss=new WebSocketServer({server}),rooms=new Map();
const code=()=>{let c;do{c=Array.from({length:4},()=>"ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random()*24)]).join("")}while(rooms.has(c));return c};
const send=(w,m)=>{if(w&&w.readyState===1)w.send(JSON.stringify(m))};
const list=r=>r.clients.map((w,i)=>w?{slot:i,name:w.name,color:w.color}:null).filter(Boolean);
const cast=(r,m,except)=>r.clients.forEach(w=>{if(w&&w!==except)send(w,m)});
function join(ws,r,slot,name,host,color){ws.color=Number.isInteger(color)&&color>=0&&color<=0xffffff?color:0x19f0ff;ws.room=r;ws.slot=slot;ws.host=host;ws.name=String(name||"Driver").slice(0,12);r.clients[slot]=ws;
  send(ws,{t:"room",code:r.code,you:slot,host,players:list(r)});cast(r,{t:"lobby",code:r.code,players:list(r)},ws)}
wss.on("connection",ws=>{
  ws.on("message",raw=>{let m;try{m=JSON.parse(raw)}catch(e){return}
    if(m.t==="create"&&!ws.room){const r={code:code(),clients:[ws,null,null,null,null],started:false};rooms.set(r.code,r);join(ws,r,0,m.name,true,m.color)}
    else if(m.t==="join"&&!ws.room){const r=rooms.get(String(m.code||"").toUpperCase());
      if(!r)return send(ws,{t:"err",msg:"No room with that code."});
      if(r.started)return send(ws,{t:"err",msg:"That race has already started."});
      const slot=r.clients.indexOf(null);if(slot<0)return send(ws,{t:"err",msg:"That room is full."});
      join(ws,r,slot,m.name,false,m.color)}
    else if(m.t==="start"&&ws.room&&ws.host&&!ws.room.started){ws.room.started=true;cast(ws.room,{t:"go",players:list(ws.room),map:Math.max(0,Math.min(3,m.map|0))})}
    else if((m.t==="s"||m.t==="fx")&&ws.room&&ws.room.started)cast(ws.room,m,ws)});
  ws.on("close",()=>{const r=ws.room;if(!r)return;r.clients[ws.slot]=null;
    if(ws.host){cast(r,{t:"closed"});rooms.delete(r.code);r.clients.forEach(w=>w&&w.close())}
    else{cast(r,{t:"left",slot:ws.slot});if(!r.started)cast(r,{t:"lobby",code:r.code,players:list(r)})}})});
setInterval(()=>wss.clients.forEach(w=>w.ping()),25000);
server.listen(PORT,()=>console.log("Listening on "+PORT));
