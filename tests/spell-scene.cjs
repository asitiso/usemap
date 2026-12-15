'use strict'
// Browser-only fixtures. Drive the production battle, including mana, ranks,
// hit detection, the six resource-dependent casts and both of Moonbaek's forms.
async function setup({id,slot,form=false,lv=9,moving=false,gather=7,label=false}){
 paused=true
 Figures.limit([id]);Figures.warm(id)
 await Promise.all(Array.from(Figures.images.values(),v=>v.img.decode()))
 m=new Battle([{hero:id}],{seed:700+id})
 me=0;m.mob=[];m.fx=[];m.shots=[];m.spawnIn=120
 const p=player()
 Object.assign(p,{x:308,y:312,bases:[],pets:[],form,lv,auto:slot===0?0:40,swing:0,anim:0,target:0,yaw:0})
 if(id===17&&slot===2||id===1&&slot===4)p.x=388
 if(slot===4&&[0,3,14].includes(id))p.x=258
 Combat.sync(p);Skills.sync(p);p.mp=p.cap
 const d=slot===0?Math.min(200,Battle.reach(p)-5):slot===1&&Battle.reach(p)<=110?96:slot===2&&[1,2,4,9,11,12,16,17].includes(id)?75:175
 const x=p.x+d,y=p.y-40
 for(let i=0;i<gather;i++){
  const e=m.grunt([2,1,0,0,2,1,0][i%7]),a=i*2.4,dist=!i?0:i<4?59:100
  Object.assign(e,{speed:0,x:x+dist*Math.cos(a),y:y+.94*dist*Math.sin(a),hp:5200,max:5200})
 }
 const first=m.mob[0]
 p.target=first.id
 if(id===16&&slot!==2)p.puppet={x:p.x+43,y:p.y-99}
 if(slot===2){
  const castMain=()=>{p.cool[0]=0;m.action(0,['hit',first.id])}
  // Build a valid secondary through the main cast where possible.
  if([0,3,4,5,7,8,10,13,14,15,18,19,20,21].includes(id))castMain()
  if(id===7)p.hp*=.5
  if(id===20){p.cool[0]=0;m.action(0,['hit',m.mob[1].id])}
  if(id===21){for(let i=1;i<=2;i++){p.cool[0]=0;m.action(0,['hit',m.mob[i].id])}}
  if(id===13)p.trail=[{x:294,y:268},{x:314,y:239},{x:339,y:225},{x:397,y:234},{x:415,y:239}]
  if(id===19)p.history=[{x:371,y:211},{x,y}]
  if(id===14)m.zone(p,{x:385,y:216},'clay',122,5,15)
  for(const e of m.mob)e.flash=0
  m.fx.length=0;p.anim=0;p.mp=p.cap
 }
 if(moving)m.action(0,['go',p.x-54,p.y-119])
 const cmd=[null,['hit',first.id],['sub'],['tech',x,y],['ult',x,y]][slot]
 if(cmd)m.action(0,cmd)
 m.tick(0)
 const f=m.fx.find(v=>v.type==='cast'&&v.slot===slot)
 if(!f)throw Error('Missing cast '+[id,slot,form]+' '+JSON.stringify(m.events))
 if(label)updateHUD()
 return {id,slot,form,mp:p.mp,cap:p.cap,spent:Combat.cost[slot-1],start:[p.x,p.y],point:f.b,hero:Heroes[id].name,title:Skills.labels(id)[slot-1],code:slot?SpellArt.stage.family(f):Combat.profile(p).shape,f}
}
function advance(n){
 for(let i=0;i<n;i++)m.tick(1/30)
 Painter.paint(m,me,gestures)
 return [player().x,player().y,m.t]
}
module.exports={setup,advance}
