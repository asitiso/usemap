'use strict'
const {sculpt,add,sub,mul,lerp,rot,unit,at,pi,tau,zero}=require('./sculpt.cjs')
const {sin,cos,abs,max,min}=Math
const dark='1c192b',steel='+71819b',gilt='+efa53a',sun='+ffdb70',iron='+393950'
const silver='+dee9ef',glow='*b6fcff',ice='*68eaff',paper='~fdf2de',red='cf2126',leather='6a3526',wood='7e462a',skin='f4b57f'
const swatches=[
// primary, secondary, accent, cloth, skin, hair/crest, gem
 ['078767','25d693',gilt,'fff2d2',skin,'241735','*57ffd4'],
 [],['a31e25','fe3c19',sun,'56152b','d58f62',dark,'*ff912d'],
 ['24618f','c06429',gilt,'f2d29a','bb714b','432832','*fbc373'],
 [],['105893','52cee4',silver,'173d64','f7b582','eb782b',ice],
 ['+e3e3d5','285dbf',sun,'~294d98','f6bd98','ffcf73','*ffc739'],
 ['581645','cf1550',silver,'6f1632','f6d0bb','23152f','*ff4b77'],
 ['+925225','+e59430',sun,'40231e',iron,steel,ice],
 ['674029','8fa83b','bcdc49','759048','795032','cdb469','*d2fc57'],
 [],['b82229','237e87',gilt,'464381',skin,'fff1d1','*ffb443'],
 ['4975c3','f4f2dd',gilt,'8abbee','eed3be',paper,glow],[],
 ['a74b2b','e1783d','+ed9d59','802a23','af5536','462828','*ffb466'],
 [],['572567','da436e',sun,'7c2751',paper,dark,'*fa70da'],
 ['+724224','+d29a44',sun,'21403a',iron,'783027','*ffb235']
]
// Animation tracks in phase order. Peak contact is frame 10. Frames 14, 15
// are the cast overhead and release. Frame 16 is a separate stagger pose.
function pose(f){
 const walk=f>=1&&f<=6,arm=f>=7&&f<=13,casting=f===14||f===15,stun=f===16
 const t=walk?tau*(f-1)/6:0
 const i=arm?f-7:0
 const back=arm?[.52,1,.72,0,0,0,0][i]:f===14?.85:0
 const hit=arm?[0,0,.21,1,.83,.36,.08][i]:f===15?.8:0
 const follow=arm?[0,0,0,.12,1,.65,.12][i]:0
 const z=walk?.073*(.5-.5*cos(2*t)):0
 const turn=.63*back-.76*hit-.46*follow
 const lean=.18*back-.32*hit-.1*follow+(stun?.45:0)
 const drive=.18*hit-.1*back+(stun?-.14:0)
 return {walk,arm,t,f,back,hit,follow,turn,lean,drive,z,stun,casting}
}
function miniature(id,f){
 const g=sculpt(),{place,orb,block,rod,tube,band,lathe,panel,jewel,strip}=g
 const state=pose(f)
 const {walk,arm,t,back,hit,follow,turn,lean,drive,z,stun,casting}=state
 const [main,secondary,trim,cloth,face,hair,gem]=swatches[id]||[]
 const sides=fn=>{for(const s of [-1,1])fn(s)}
 const horn=(pts,size,color=sun)=>tube(pts,[size,size*.74,size*.36,.002],color)
 const ray=(p,q,r,c)=>rod(p,q,r,.003,c)
 function wing(p,s,bend,color=paper,highlight=sun,span=.75){
  place(p,s*.14,0,s*bend,()=>{
   for(let i=0;i<6;i++){
    const l=span*(1-.083*i),base=[-.062*i,0,-.035*i]
    const tip=add(base,[-.48+.058*i,s*l,l*(.91-.30*i)])
    tube([base,lerp(base,tip,.42),tip],[.08,.114,.003],i%2?color:'~fff1c6',6)
   }
   tube([[.02,0,0],[-.13,s*.28,.18],[-.33,s*.61,.48]],[.115,.086,.032],highlight)
  })
 }
 
 function mob(big){
  const scale=big?1.15:.92
  const color=big?'+655675':'6d3946',ember='*ff6728',plume=big?'c52d23':'a43139'
  place([drive,0,z],0,0,0,()=>{
   sides(s=>{
    const stride=walk?.36*sin(t)*s:s*.106,up=walk?.233*max(0,s*cos(t)):0
    const a=[0,.199*s,.626],k=[.12+.64*stride,.24*s,.41+up*.71],b=[stride,.26*s,.107+up]
    tube([a,k,b],[.159,.136,.107],dark)
    block(add(b,[.075,0,-.008]),[.352,.25,.184],iron)
    if(big)orb(k,.163,steel)
    else ray(add(b,[.1,0,.02]),add(b,[.32,0,-.067]),.117,'e8986b')
   })
   place([0,0,.571-.109*hit],turn*.62,lean-.166,0,()=>{
    lathe(zero,[[-.085,.252,.33],[.14,.278,.357],[.531,.381,.447],[.693,.26,.375]],color)
    lathe(zero,[[.09,.33,.397],[.206,.305,.381]],leather)
    jewel([.332,0,.175],.107,ember)
    if(big){
     for(let i=0;i<3;i++)lathe(zero,[[.265+i*.126,.371,.465],[.323+i*.126,.425,.503]],i%2?steel:iron,8)
     strip([[[-.21,-.43,.63],[-.21,.43,.63]],[[-.46,-.471,.21],[-.46,.471,.21]],[[-.71,-.554,-.23],[-.71,.53,-.25]]],plume,leather)
    }
    orb([.213,0,.791],[.331,.395,.382],big?iron:'362437')
    if(big){
     lathe([.213,0,.791],[[.005,.449],[.116,.401],[.329,.269],[.388,.081]],steel,10)
     tube([[-.22,0,1.14],[-.112,0,1.336],[.244,0,1.354],[.434,0,1.144]],[.069,.127,.14,.077],red)
     block([.54,0,.745],[.163,.49,.31],iron)
     block([.535,0,.714],[.138,.092,.37],steel)
    }else{
     orb([.387,0,.619],[.197,.29,.135],plume)
     for(let i=-1;i<=1;i++)ray([.505,.081*i,.582],[.582,.085*i,.693],.039,paper)
    }
    sides(s=>{
     horn([[.09,.28*s,.905],[.105,.424*s,1.06],[.165,.493*s,1.223],[.327,.436*s,1.411]],big?.17:.125,big?gilt:'eeae6f')
     const a=[.036,.444*s,.522],b=[.021-.181*s*sin(t),.649*s,.313]
     const hand=[.422-.19*walk*sin(t)*s+(s>0?.453*hit-.34*back:0),s*.563,.121+(s>0?.728*back+.195*hit:0)]
     tube([a,b,hand],[.166,.148,.121],color)
     orb(hand,.162,iron)
     if(big){
      orb(a,[.32,.264,.295],steel)
      ray(add(a,[0,.1*s,.133]),add(a,[-.117,s*.387,.558]),.138,silver)
     }
     if(s===1)place(hand,-turn,1.44+.44*back-1.535*hit,0,()=>{
      rod([-.178,0,0],[.6,0,0],.055,.055,leather)
      if(big){
       orb([.658,0,0],.249,iron,7,5)
       for(let i=0;i<6;i++)ray([.658,0,0],[.672,.42*cos(i*tau/6),.42*sin(i*tau/6)],.123,steel)
      }else{
       block([.219,0,0],[.066,.087,.297],gilt)
       tube([[.22,0,0],[.66,0,0],[.966,0,.169]],[[.035,.081],[.04,.15],.001],silver,5)
      }
     })
     else if(big)place(hand,-.274,0,0,()=>{
      block(zero,[.21,.603,.881],iron,.47)
      block([.037,0,0],[.215,.476,.72],plume,.42)
      jewel([.143,0,0],.159,steel)
     })
    })
    eyes([big?.578:.483,0,.747],.14,.124,ember,-.32)
   })
  },scale)
 }
 
 function moth(){
  const wingbeat=walk?sin(t):arm?back-hit:sin(f)
  place([.091+drive,0,1+z+.064*sin(f)],.25*turn,lean*.53,0,()=>{
   sides(s=>{
    place([0,s*.08,0],s*.03,0,s*(.39+wingbeat*.655),()=>{
     const rim='81234e'
     for(let a of [-1,1]){
      const center=[.48*a-.16,s*.694,.07]
      const pts=[[0,.19*s,0],[.23*a+.04,.71*s,.1],[.52*a,s*1.29,.16],[.83*a,s*1.39,.13],[.936*a,1.096*s,.054],[1.055*a,s*.77,.014],[.927*a,.472*s,0],[.376*a,.273*s,-.031],[.061*a,.21*s,-.023]]
      const bow=pts.map(q=>[q[0]-.21,q[1],q[2]+q[0]*.21])
      for(let j=1;j<bow.length;j++){
       panel([center,bow[j-1],bow[j]],j%2?'dc507f':'ffad9d')
       rod(center,bow[j],.022,.014,gilt,5)
      }
      tube(bow,.053,rim)
      place([center[0],center[1]+.23*s,center[2]+.12],0,.19,0,()=>{
       orb(zero,[.213,.233,.041],sun)
       orb([0,0,.017],[.158,.162,.056],rim)
       orb([.023,0,.053],[.071,.118,.052],'*ffd0d2')
      })
     }
    })
    tube([[.206,.089*s,.241],[.412,s*.196,.65],[.486,s*.327,.733]],[.043,.025,.016],dark)
    jewel([.486,s*.327,.733],.072,sun)
    ribbon([-.41,s*.147,-.11],.116,'ffadb5',s)
   })
   tube([[-.85,0,-.314],[-.379,0,-.108],[.026,0,.056],[.329,0,.116]],[.06,.204,.289,.171],'772441')
   orb([.355,0,.144],[.284,.271,.253],'fff6c8')
   eyes([.547,0,.15],.145,.113,'cf3654')
   flower([.211,0,.366],.167,'eb7396')
  })
 }
 function river(){
  const body=[],rs=[]
  for(let i=0;i<12;i++){
   const v=i/11
   body.push([-.948+.65*sin(pi*v)+.946*v+hit*v*.42,.16*cos(v*tau+t*.37),.1+v*(1.25+.17*back)+z])
   rs.push(.055+.248*sin(pi*v*.82))
  }
  tube(body,rs,'1889c2',14)
  for(let j=0;j<3;j++)tube(body.map((q,i)=>add(q,[cos(j*2.1+i*.62)*rs[i],sin(j*2.1+i*.62)*rs[i],0])),.044,j%2?ice:'83e7ff')
  place(body.at(-1),turn*.34,.38*lean,0,()=>{
   orb([.011,0,.12],[.372,.329,.37],'76cfe9')
   eyes([.294,0,.141],.153,.123,glow)
   sides(s=>{
    for(let i=0;i<3;i++)ray([0,.26*s,.066+i*.08],[-.23,.578*s,.17+i*.154],.086,'39a8db')
    tube([[.081,.222*s,-.177],[.11,.43*s,-.53],[.48+.36*hit,.405*s,-.423+.36*back]],[.146,.109,.179],'63dffe')
    orb([.515+.366*hit,.405*s,-.42+.36*back],.139,glow)
   })
   for(let i=-2;i<=2;i++)tube([[.16,.112*i,.296],[-.19,.142*i,.6],[-.561,.182*i,.54],[-.8,.203*i,.266],[-.46,.22*i,.22]],[.131,.159,.143,.12,.01],i%2?'83efff':'3071b7')
   jewel([.294,0,.386],.125,gilt)
  })
  for(let j=0;j<5;j++){
   const a=j*tau/5+t*.14
   orb([.539*cos(a),.549*sin(a),.35+.13*j],.056+.033*(j%2),ice)
  }
 }
 function floatingMask(){
  const color=id===19?'3c4996':'9d275f'
  place([drive,0,.85+.106*sin(f*.55)],turn*.53,lean*.68,0,()=>{
   lathe(zero,[[-.541,.55,.59,-.15],[-.115,.235],[.21,.355],[.41,.242]],color)
   for(let i=0;i<8;i++)place(zero,tau*i/8,0,0,()=>{
    strip([[[.26,-.12,.218],[.26,.12,.218]],[[.381,-.14,-.17],[.381,.14,-.17]],[[.52,-.11,-.56],[.546,.124,-.456]],[[.676,.03,-.764-.066*sin(i+f)],[.676,.076,-.681]]],i%2?'291c4e':color,gilt,.012)
   })
   orb([0,0,.632],[.379,.398,.433],dark)
   if(id===19){
    lathe(zero,[[.336,.417],[.684,.44],[1.014,.296],[1.211,.029,.053,-.22]],'3a3a82',10)
    orb([.249,0,.67],[.21,.343,.336],dark)
    eyes([.417,0,.64],.115,.088,'*7bf4ff')
    place([.821+.188*hit,0,.119+.289*back],0,lean,turn,()=>{
     for(const j of [-1,1]){
      block([0,0,j*.412],[.47,.493,.079],gilt)
      rod([0,0,j*.32],[0,0,0],.211,.046,j===1?'*fff079':'*f6a438')
      rod([0,.199*j,-.369],[0,.199*j,.377],.035,.035,gilt)
     }
    })
   }else{
    lathe([.192,0,.641],[[-.385,.096,.12],[-.038,.222,.339],[.217,.188,.352],[.331,.12,.227]],paper)
    eyes([.369,0,.689],.173,.123,'*f269b3',-.31)
    ray([.39,0,.513],[.354,.01,.39],.058,'902039')
    sides(s=>{
     const tip=[.06,.735*s,.731+.139*s+.135*hit]
     tube([[-.08,0,.861],[0,.245*s,1.206],[.046,.55*s,1.14],tip],[.222,.211,.129,.038],s===1?'ee4760':'5c3378')
     orb(tip,.094,sun)
    })
    jewel([.346,0,.886],.118,gilt)
   }
   sides(s=>{
    const hand=[.524+.396*hit,.474*s,.222+.416*back+.125*hit]
    tube([[0,.26*s,.28],[.121,.557*s,.018],hand],[.226,.16,.118],color)
    orb(hand,.143,paper)
    if(id===16){
     rod(add(hand,[0,-.228,.034]),add(hand,[0,.228,.034]),.028,.028,gilt)
     for(let j of [-1,1])rod(add(hand,[0,j*.195,.038]),add(hand,[-.1,j*.06,-.51]),.012,.012,silver)
     orb(add(hand,[-.1,0,-.477]),.143,'b98070')
     jewel(add(hand,[.016,0,-.478]),.087,sun)
    }
   })
  })
 }
 function circus(){
  const l=drive+.188*hit,p=[l,0,.373+z]
  orb(add(p,[-.37,0,-.063]),[.814,.445,.28],'253344')
  tube([add(p,[-.24,0,0]),add(p,[.122,0,.218]),add(p,[.291,0,.641])],[.511,.429,.302],'485877')
  orb(add(p,[.329,0,.284]),[.165,.298,.368],'e1d7bf')
  sides(s=>{
   tube([add(p,[-.9,.116*s,0]),add(p,[-1.17,.31*s,.096]),add(p,[-1.324,.427*s,.222+.083*sin(t)])],[.196,.171,.041],'374360')
   const a=add(p,[0,s*.326,.246]),b=add(a,[.155+.26*hit,s*.47,-.31+.527*back+.213*sin(t)*s])
   tube([a,b,add(b,[.147,.08*s,0])],[.122,.178,.038],'25304c')
  })
  place(add(p,[.343,0,.775]),0,lean*1.12,0,()=>{
   lathe(zero,[[-.283,.501],[-.21,.483],[-.121,.302]],'c91e35')
   orb([0,0,.146],[.361,.364,.349],'586481')
   eyes([.281,0,.21],.151,.081,dark,.01)
   sides(s=>orb([.345,s*.092,.09],[.134,.149,.103],paper))
   orb([.478,0,.156],.091,dark)
   place([-.18,0,.409],0,.2,0,()=>{
    lathe(zero,[[0,.229],[.042,.229],[.057,.14],[.271,.181]],dark)
    lathe(zero,[[.042,.149],[.111,.164]],red)
   })
   if(hit<.66){
    orb([.518+.112*hit,0,.506-.088*back],.243,paper)
    sides(s=>orb([.516+.112*hit,.118*s,.49-.088*back],[.15,.142,.235],red))
    orb([.51+.112*hit,0,.744-.088*back],.062,gilt)
   }
  })
 }
 function cauldron(){
  for(const s of [-1,1])for(const d of [-1,1]){
   const a=[.367*d,.33*s,.46],b=[.539*d+.145*sin(t)*s,.47*s,.114+max(0,d*s*cos(t)*.152*walk)]
   rod(a,b,.107,.076,gilt);block(b,[.264,.165,.146],iron)
  }
  place([drive,0,.614+z],.31*turn,.42*lean,0,()=>{
   lathe(zero,[[-.443,.346],[-.26,.629],[.044,.705],[.307,.575],[.366,.619]],iron,16)
   lathe(zero,[[.286,.65],[.35,.699],[.408,.61]],gilt)
   lathe(zero,[[.405,.543],[.427,.55]],'*a7ee35')
   for(const i of [-2,-1,0,1,2])orb([.41,.178*i,.412+.178*abs(sin(.53*f+i))],.113-.016*abs(i),'*d5ff76')
   jewel([.683,0,-.024],.146,gilt)
   orb([-.085,0,.632],[.342,.33,.342],'6d307a')
   orb([0,0,.938],[.293,.271,.261],'dcb98a')
   eyes([.251,0,.949],.101,.071,dark)
   ray([.21,0,.904],[.428,0,.839],.087,'9ca655')
   lathe([-.038,0,1.061],[[0,.66],[.094,.578],[.127,.367],[.501,.213,.192,-.108],[.701,.156,.134,-.37],[.692,.038,.03,-.69]],'592777')
   lathe([-.045,0,1.177],[[0,.392],[.13,.36,.34,-.028]],gilt)
   sides(s=>{
    orb([0,.265*s,.856],[.223,.141,.191],'8da92b')
    const hand=[.369+.581*hit,s*.477,.676+.487*back]
    rod([-.09,.223*s,.677],hand,.156,.089,'883e74')
    orb(hand,.114,'89a53b')
    if(s>0){orb(add(hand,[.068,0,.196]),.168,'*b1ef31');rod(add(hand,[.062,0,.3]),add(hand,[.085,0,.479]),.086,.059,gilt)}
   })
  })
 }
 function vessel(){
  const gold=gilt
  place([drive,0,.98+z+.06*sin(f*.73)],turn*.18,lean*.62,.079*sin(t),()=>{
   lathe(zero,[[-.634,.391,.11],[-.443,.909,.351],[-.164,1.114,.535],[0,1.16,.522]],'4f3062',14)
   lathe(zero,[[-.118,1.18,.549],[.017,1.154,.568],[.056,1.078,.51]],gold,14)
   lathe(zero,[[.056,1.034,.472],[.077,.99,.429]],'8a5b3b')
   rod([-.113,0,-.03],[-.111,0,1.11],.088,.049,gilt)
   for(const s of [-1,1]){
    const pts=[[-.304,.25*s,.051],[-.353,.65*s,.386],[-.1,.595*s,.979],[-.094,0,.99]]
    panel(pts,'3d4ca2');tube(pts,.035,gold)
    jewel([-.43,.474*s,.531],.129,'*ffe689')
    wing([-.15,s*.43,-.241],s,.31+sin(t)*.26,'c2d7ff',gilt,.604)
    for(let j=-1;j<=1;j++){
     const p=[.505*j,s*.451,-.24]
     rod(p,add(p,[0,s*.161,.032]),.13,.1,iron);orb(add(p,[0,s*.152,.032]),.079,ice)
    }
   }
   ray([-.14,0,1.09],[-.75,.136,.964],.116,'ed5534')
   orb([.638,0,.232],[.32,.281,.285],iron)
   const e=[1.416-.23*hit,0,.428+.26*back]
   rod([.591,0,.27],e,.161,.216,steel)
   band([.591,0,.27],e,.774,.947,.246,gilt)
   orb(e,.193,hit>.5?glow:'582445')
   jewel([-1.03,0,.112],.21,'*ffef98')
  })
 }
 function eyes(p,w,d,col,slant=.22){
  sides(s=>place(add(p,[0,s*w,0]),s*.24,0,s*slant,()=>{
   orb(zero,[.044,d,d*.55],dark,8,4)
   orb([.023,0,0],[.038,d*.84,d*.31],col,8,4)
  }))
 }
 function flower(p,r,color){
  place(p,0,0,0,()=>{
   for(let j=0;j<6;j++)place(zero,j*tau/6,0,0,()=>orb([.64,0,0],[.61,.5,.46],color,8,5))
   jewel([0,0,.35],.55,gilt)
  },r)
 }
 function ribbon(p,r,c,side){
  strip(Array.from({length:6},(_,j)=>{
   const a=add(p,[-(.13+.03*hit)*j,side*(.02*j+.11*sin(t*.85+j)),.065*j-.027*j*j+sin(j+f*.34)*.076])
   return [a,add(a,[0,side*r*.35,r*(1-j*.13)])]
  }),c,gilt,.01)
 }
 function cloak(zTop,width,drop,color){
  const rings=[]
  for(let k=0;k<5;k++){
   const v=k*.25
   const parts=[]
   for(let j=0;j<=8;j++){
    const w=(j-4)/4
    parts.push([-.22-.45*v-.26*v*hit+.12*w*w+.055*cos(j*pi)*v,
     w*width*(.74+.57*v)+sin(t)*.095*v,zTop-drop*v+.085*cos(j*2)*v+.18*hit*v+.08*walk*sin(t*2)*v])
   }
   if(k>0)for(let j=1;j<=8;j++)panel([rings.at(-1)[j-1],rings.at(-1)[j],parts[j],parts[j-1]],color)
   if(k===4)tube(parts,.025,trim,5)
   rings.push(parts)
  }
  for(let j of [0,8])tube(rings.map(r=>r[j]),.022,trim,6)
 }
 function human(){
  const dwarf=id===5,automaton=id===8,woodland=id===9,bell=id===17,heavy=[5,6,8,9,14,17].includes(id)
  const woman=id===0||id===6||id===7
  const gWidth=heavy?.37:.29
  const hip=(dwarf?.46:woodland?.48:automaton||bell?.52:.74)+z-.116*hit-.075*back-(stun?.13:0)
  const chest=hip+.6,legGap=heavy?.23:.166
  // Opposing support and swing legs. Plant the leading foot during the strike.
  sides(s=>{
   const stride=walk?.32*sin(t)*s:s*(.13+.27*hit)
   const lift=walk?.26*max(0,s*cos(t)):s===1&&f===9?.22:0
   const toe=[stride,legGap*s*1.22,.115+lift],knee=[.12+.70*stride+.15*back,legGap*s*1.2,hip*.62+.76*lift]
   const base=[drive,legGap*s,hip],r=heavy?.175:.122
   rod(base,knee,r*1.05,r*.94,woodland?wood:cloth)
   rod(knee,toe,r,r*.74,woodland?wood:heavy?iron:leather)
   band(knee,toe,.09,.31,r*1.1,trim)
   block(add(toe,[.06,0,-.018]),[r*2.5,r*1.65,.2],woodland?wood:heavy?main:dark,.37)
   if(heavy)orb(knee,[r*1.07,r,r*.96],secondary)
   if(woodland)for(let i=-1;i<=1;i++)ray(toe,add(toe,[.43-.04*i*i,.14*i,-.112]),.104,'795038')
  })
  const root=[drive,0,hip]
  place(root,turn*.34,lean*.25,0,()=>{
   if(!automaton&&!woodland&&!bell){
    const d=heavy?.29:.22,end=id===0||id===7||id===12?-.52:-.36
    lathe(zero,[[end,d*1.44,gWidth*1.43,-.10],[-.1,d*1.08,gWidth*1.12],[.11,d,gWidth]],main,12)
    lathe(zero,[[end,d*1.47,gWidth*1.48,-.1],[end+.052,d*1.43,gWidth*1.43,-.092]],trim)
    block([d+.005,0,-.12],[.07,gWidth*.85,.45],cloth,.2)
    jewel([d+.044,0,-.2],.064,trim)
   }
  })
  place(root,turn+.105*sin(t),lean,0,()=>{
   if(!woodland&&!automaton&&!bell){
    cloak(.67,gWidth*1.3,dwarf?.83:1.19,id===0?'~d3e7bf':id===2?'cf1820':cloth)
    const s=heavy?.31:.235
    lathe(zero,[[0,s,gWidth],[.23,s*.91,gWidth*.88],[.51,s*1.14,gWidth*1.15],[.67,s*.87,gWidth],[.73,.13,.19]],main)
    lathe(zero,[[.025,s*1.02,gWidth*1.08],[.15,s*1.06,gWidth*1.04]],dark)
    lathe(zero,[[.096,s*1.08,gWidth*1.08],[.15,s*1.09,gWidth*1.08]],trim)
    block([s+.04,0,.084],[.05,.17,.15],gilt)
    if(id===2||id===14)for(let j=0;j<4;j++){
     const u=.187+j*.109
     lathe(zero,[[u,s*1.1,gWidth*1.18],[u+.063,s*1.15,gWidth*1.17]],j%2?secondary:main)
     lathe(zero,[[u-.022,s*1.13,gWidth*1.2],[u,s*1.17,gWidth*1.19]],iron)
    }
    sides(sgn=>{
     tube([[.035,.24*sgn,.705],[s*.91,.18*sgn,.605],[s*1.13,0,.42]],.039,trim)
    })
    jewel([s*1.21,0,.43],.094,gem)
    if(id===0||id===3||id===12)ribbon([-.11,.22,.59],.11,id===0?'e18e25':id===3?'3379b4':red,1)
    if(id===3){
     // Back quiver and a folded hunting falcon.
     rod([-.34,.21,.03],[-.4,.3,.84],.12,.135,leather)
     for(let k=-1;k<=1;k++)rod([-.4,.3,.7],[-.49,.33+k*.08,1.09+k*.085],.021,.03,paper)
     orb([-.15,-.45,.87],[.19,.135,.22],'81503e')
     orb([-.07,-.46,1.04],.14,paper);ray([.02,-.46,1.06],[.2,-.46,1.01],.084,gilt)
    }
   }else if(automaton){
    orb([0,0,.45],[.54,.54,.57],main,14,8)
    lathe(zero,[[.23,.52],[.32,.574],[.55,.571],[.64,.51]],secondary)
    rod([.38,0,.52],[.59,0,.52],.31,.285,iron)
    rod([.592,0,.52],[.63,0,.52],.275,.25,trim)
    orb([.636,0,.52],[.117,.196,.196],ice)
    lathe(zero,[[.89,.35],[1.06,.23],[1.095,.08]],gilt)
    sides(s=>{
     rod([-.26,.29*s,.72],[-.35,.32*s,1.32],.105,.138,steel)
     rod([-.35,.32*s,1.32],[-.35,.32*s,1.38],.16,.15,gilt)
    })
   }else if(bell){
    lathe(zero,[[-.12,.65],[.02,.58],[.3,.46],[.87,.42],[1.1,.28],[1.22,.11]],main,16)
    for(const [a,r] of [[-.089,.66],[.07,.58],[.41,.50],[.92,.45],[1.06,.336]]){
     lathe(zero,[[a,r],[a+.036,r+.025],[a+.086,r-.012]],trim)
    }
    for(let j=0;j<12;j++)place(zero,j*tau/12,0,0,()=>jewel([.493,0,.28],.09,gilt))
    rod([0,0,1.03],[0,0,1.47],.18,.13,sun)
    orb([0,0,1.45],.13,gem)
    block([.45,0,.68],[.04,.53,.21],dark)
    eyes([.468,0,.67],.116,.112,gem)
    sides(s=>ribbon([-.12,s*.25,1.02],.13,red,s))
   }else{
    lathe(zero,[[-.19,.48],[.04,.32],[.67,.55],[1,.39]],wood,10)
    for(let j=0;j<10;j++)place(zero,tau*j/10,0,0,()=>{
     tube([[.5,0,-.19],[.39,.08,.4],[.49,.02,.74],[.4,0,.94]],[.09,.13,.105,.04],j%2?'936538':'5b361d')
    })
    eyes([.5,0,.67],.16,.14,gem,-.35)
    for(let j=-2;j<=2;j++)ray([.5,j*.105,.55],[.47,j*.09,.07+.095*abs(j)],.114,'987343')
    for(let j=0;j<8;j++)place(zero,tau*j/8,0,0,()=>{
     tube([[.2,0,.7],[.4,0,1.08],[.63,.06,1.35],[.72,.24,1.5]],[.136,.102,.072,.012],wood)
     orb([.51,.015,1.24+.19*(j%2)],[.39,.38,.31],['47762a','83ad30','acc736','427232'][j%4],8,4)
    })
    orb([0,0,1.48],[.48,.48,.41],'87b339',10,5)
   }
   if(!automaton&&!bell&&!woodland)head(id===5?.99:1.005)
   if(id===6)sides(s=>wing([-.26,s*.19,.64],s,.14+.2*back,paper,sun,.77))
   if(id===7)sides(s=>{
    panel([[-.12,.24*s,.55],[-.38,.42*s,1.11],[-.46,.52*s,.65],[-.5,.34*s,.35]],'990935')
    tube([[-.11,.25*s,.59],[-.38,.42*s,1.13],[-.46,.52*s,.65]],.035,silver)
   })
   if(id===11){
    rod([.35,0,.31],[.74,0,.43],.35,.395,red,16)
    band([.35,0,.31],[.74,0,.43],.86,1,.414,gilt)
    rod([.74,0,.43],[.77,0,.438],.38,.38,paper,16)
    orb([.775,0,.438],[.041,.17,.17],red)
   }
   arms({dwarf,bell,woodland,automaton,heavy,gWidth})
  })
 }

function head(height){
  const bearded=id===5||id===12||id===14
  place([.01,0,height],-.74*turn,-lean*.64,stun?.18:0,()=>{
   orb(zero,[.245,.254,.293],face,14,9)
   orb([.241,0,-.013],[.066,.048,.07],face)
   eyes([.211,0,.043],.099,.064,id===12||id===14?gem:dark)
   sides(s=>{
    rod([.23,.064*s,.105],[.194,.181*s,.154],.028,.034,hair)
    orb([0,.241*s,-.007],[.07,.036,.095],face)
   })
   if(bearded){
    sides(s=>tube([[.252,0,-.062],[.29,s*.127,-.095],[.29,s*.24,-.086]],[.074,.074,.021],hair))
    for(let j=-2;j<=2;j++){
     const p=[.152,j*.079,-.139],b=[.307,j*.09,-.36],q=[.384,j*.086,-.64+.17*abs(j)]
     tube([p,b,q],[.105,.094,.02],j%2&&id===5?'d55412':hair)
    }
    band([.29,0,-.36],[.384,0,-.62],.33,.49,.092,trim)
   }
   if(id===2){
    lathe(zero,[[-.02,.32],[.05,.385],[.26,.312],[.39,.17]],iron,14)
    lathe(zero,[[.03,.398],[.085,.384]],red,14)
    lathe(zero,[[.14,.35],[.18,.336]],gilt,14)
    block([.23,0,-.021],[.16,.417,.276],dark,.28)
    eyes([.297,0,.01],.101,.098,gem,-.32)
    sides(s=>{
     horn([[.18,s*.16,.16],[.29,s*.32,.33],[.19,s*.465,.53],[.09,s*.49,.75]],.108)
     for(let j=0;j<3;j++)block([-.12,s*(.28+.035*j),-.04-.096*j],[.46,.133,.119],j===1?iron:red)
    })
    jewel([.385,0,.17],.109,gilt)
    tube([[-.13,0,.28],[-.34,0,.5],[-.64,0,.35],[-.85,0,.09+hit*.32]],[.11,.176,.18,.005],red)
   }else if(id===5){
    lathe(zero,[[.075,.33],[.16,.33],[.31,.261],[.394,.08]],steel)
    lathe(zero,[[.05,.35],[.127,.36]],gilt);block([.32,0,.117],[.08,.099,.257],silver)
    sides(s=>horn([[0,.22*s,.12],[.04,.416*s,.151],[.06,.529*s,.28],[.039,.484*s,.485]],.121,silver))
    jewel([.01,0,.432],.138,ice)
   }else if(id===11||id===12){
    const fox=id===12
    orb([0,0,.052],[.384,.375,.367],fox?paper:red)
    sides(s=>{
     if(fox){
      ray([-.06,.236*s,.18],[-.18,.44*s,.65],.182,paper)
      ray([0,.293*s,.26],[-.086,.38*s,.52],.081,red)
     }else{
      orb([-.06,.36*s,.2],.177,gilt);horn([[-.08,.18*s,.24],[-.02,.21*s,.395],[.1,.23*s,.55],[.22,.239*s,.637]],.117,sun)
     }
     orb([.27,s*.198,.135],[.148,.18,.147],fox?dark:paper)
     orb([.372,s*.18,.12],[.075,.085,.092],fox?red:dark)
     orb([.442,s*.164,.145],.028,glow)
     orb([.286,.101*s,-.064],[.205,.152,.123],paper)
     tube([[.34,.09*s,.21],[.28,.191*s,.3],[.1,.36*s,.33]],.046,fox?red:sun)
    })
    jewel([.461,0,.011],.086,dark)
    for(let j=0;j<10;j++){
     const a=j*tau/10
     orb([-.218,.386*cos(a),.082+.386*sin(a)],.15,fox?'bfcfe6':j%2?paper:'efae3c')
    }
   }else{
    orb([-.08,0,.083],[.227,.276,.292],hair)
    lathe(zero,[[.14,.278],[.31,.226],[.37,.16]],hair)
    if(id===3){
     lathe(zero,[[.166,.332],[.319,.27],[.52,.06]],'723e26',14)
     lathe(zero,[[.086,.332],[.204,.35]],'efddb6')
     jewel([.36,0,.153],.09,gilt)
     sides(s=>tube([[0,.235*s,.11],[-.03,.278*s,-.18],[-.016,.225*s,-.333]],[.097,.118,.052],hair))
     ray([-.056,0,.325],[-.55,.126,.635],.097,'33899f')
    }else if(id===14){
     lathe([-.12,0,.35],[[0,.169],[.1,.12],[.13,.176],[.29,.11]],hair)
     lathe([-.12,0,.35],[[.12,.164],[.175,.176]],trim)
     lathe(zero,[[.116,.278],[.18,.28]],main)
    }else{
     const silk=id===0||id===7
     sides(s=>{
      tube([[.12,0,.297],[.18,.18*s,.214],[.1,.232*s,-.049],[0,.259*s,-.38]],[.08,.102,.056,.005],hair)
      ray([-.026,.25*s,.224],[-.16,.26*s,id===6?.67:.47],.089,trim)
      if(silk)orb([-.227,.12*s,.39],.18,hair)
      tube([[-.157,.144*s,.128],[-.34,.196*s,-.182],[-.36-.29*hit,.295*s,-.59]],[.15,.164,.018],hair)
     })
     lathe(zero,[[.147,.283],[.186,.29]],trim)
     jewel([.31,0,.171],.071,gem)
     if(id===7)flower([-.146,.259,.346],.165,secondary)
     if(id===0)tube([[-.2,0,.33],[-.4,0,.47],[-.64,.13,.325],[-.8,.14,-.18+.16*hit]],[.145,.174,.116,.017],hair)
    }
   }
  })
 }
 function arms({dwarf,bell,woodland,automaton,heavy,gWidth}){
  const broad=bell||woodland||automaton,swing=walk?.22*sin(t):0
  sides(s=>{
   const u=s===1,shoulder=[0,s*(broad?.488:gWidth+.067),.565]
   let hand=u?[.4-swing+.55*hit-.51*back,.46+.22*back-.58*follow,.14+.88*back+.1*hit-.21*follow]:[.45+swing-.16*hit,-.442-.28*hit,.335+.22*back]
   if(id===3){
    hand=u?[.41-.37*back-.326*hit,.116,.46+.21*back+.24*hit]:[.69+.16*back+.09*hit,-.11,.48+.245*back+.22*hit]
   }else if(id===11)hand=[.58+.22*(u?hit:back),.42*s,.549+.25*(u?back:hit)]
   else if(id===0)hand=u?[.32+.5*hit-.21*back,.39+.17*back-.25*hit,.357+.56*back+.09*hit]:[.32+.23*hit,-.36,.37+.19*back]
   else if(id===8)hand=u?[.69+.16*back-.18*hit,.52,.486+.26*back]:[.21,-.675,.03]
   else if(woodland||bell)hand=[.38+(u?.73*hit-.42*back:-.19*hit),s*(.645+.2*back-.32*hit),.05+(u?.89*back+.166*hit:.09*hit)]
   if(casting&&u)hand=[.42+.54*hit,.38,.358+.91*back+.25*hit]
   const elbow=add(lerp(shoulder,hand,.48),[-.093,s*(id===3?.304:.14),-.132+.153*back])
   const r=broad?.204:heavy?.136:.109
   const glove=woodland?wood:id===14?main:heavy?iron:leather
   rod(shoulder,elbow,r*1.2,r,woodland?main:cloth)
   rod(elbow,hand,r*1.16,r*.77,main)
   band(elbow,hand,.51,.69,r*1.1,trim)
   if(bell||woodland){
    orb(shoulder,.295,woodland?'754126':main)
    orb(hand,[.29,.26,.29],woodland?'935c31':secondary)
    for(let j=-1;j<=1;j++)orb(add(hand,[.184,s*.12*j,.065]),[.129,.107,.179],woodland?wood:main)
    if(woodland)ray(add(elbow,[0,s*.15,.03]),add(elbow,[-.14,s*.54,.46]),.14,'b0d538')
   }else{
    if(heavy||id===2||id===3){
     const dia=id===2||id===14?.19:.21
     lathe(shoulder,[[-.11,dia*1.23],[.08,dia],[.18,dia*.71]],secondary)
     lathe(shoulder,[[-.124,dia*1.3],[-.06,dia*1.22]],trim)
     if(id===6)jewel(add(shoulder,[.116,.101*s,.137]),.104,gilt)
    }else orb(shoulder,.137,secondary)
    orb(hand,r*1.14,glove)
   }
   const dir=-turn
   if(u&&id===2||u&&id===14)place(hand,dir-.92*follow+.58*back,1.28+back*.7-hit*1.47-follow*.22,0,()=>{
    rod([-.383,0,0],[.26,0,0],.043,.047,dark)
    band([-.383,0,0],[.26,0,0],.67,.92,.061,gilt)
    if(id===2){
     block([.19,0,0],[.062,.14,.395],gilt)
     const line=[[.217,0,0],[.86,0,.03],[1.3,0,.11],[1.524,0,.21]]
     const edge=line.map((v,j)=>add(v,[0,0,j===3?0:-.115]))
     strip(line.map((a,j)=>[a,edge[j]]),silver,glow,.018)
     tube(line,[.048,.054,.036,.002],'+9babbc')
    }else{
     rod([-.85,0,0],[.99,0,0],.064,.064,leather)
     rod([.84,0,0],[1,0,0],.132,.101,gilt)
     ray([1,0,0],[1.596,0,0],.159,silver)
     for(let j=-1;j<=1;j++)ray([.86,0,0],[.42,.168*j,-.19],.091,red)
    }
   })
   if(id===6&&u)place(hand,dir+.19,1.24+.88*back-hit*1.22-.39*follow,0,()=>{
    rod([-.32,0,0],[.91,0,0],.068,.076,leather)
    block([.889,0,0],[.428,.383,.76],silver,.36)
    block([.881,0,0],[.464,.4,.32],gilt)
    sides(j=>jewel([.92,.22*j,0],.123,gem))
   })
   if(id===6&&!u)place(hand,-.324,0,0,()=>{
    lathe(zero,[[-.66,.092,.04],[-.26,.15,.379],[.24,.16,.395],[.446,.099,.26]],gilt,8)
    lathe([.064,0,0],[[-.526,.061,.021],[-.176,.11,.33],[.22,.12,.336],[.39,.082,.21]],secondary,8)
    orb([.194,0,.02],[.06,.167,.188],gilt);ray([.205,0,0],[.216,0,-.418],.088,sun)
   })
   if(id===3&&!u)place(hand,dir,-.04,0,()=>{
    const flex=.35+.18*back
    for(const j of [-1,1]){
     const tip=[-flex,.046*j,j*.795]
     tube([[0,0,0],[-.06,0,.39*j],[-flex,.032*j,.66*j],tip],[.052,.054,.04,.026],gilt)
     rod(tip,[-.31-.53*back,0,0],.012,.011,paper,5)
     ray([-.055,0,j*.29],[.08,0,j*.56],.061,red)
    }
    if(!hit){rod([-.75,0,0],[.55,0,0],.024,.019,wood);ray([.49,0,0],[.69,0,0],.09,silver)}
   })
   if(id===0&&u)place(hand,dir+.3-.92*follow,1.24+.72*back-1.27*hit,0,()=>{
    rod([-.63,0,0],[.784,0,0],.051,.095,wood)
    rod([.687,0,0],[.89,0,0],.135,.15,gilt)
    tube([[.838,0,0],[1.032,0,0],[1.307,0,-.068],[1.506,0,-.211]],[.14,.19,.116,.001],paper)
    ray([1.228,0,-.046],[1.591,0,-.23],.151,'065159')
   })
   if(id===5&&u)place(hand,dir,1.35+.29*back-.95*hit,0,()=>{
    rod([-.51,0,0],[.846,0,0],.064,.076,leather)
    rod([.71,0,0],[.85,0,0],.143,.18,trim)
    for(let j=-1;j<=1;j++)ray([.76,0,.102*j],[1.416-.22*abs(j),0,.41*j],.178,ice)
   })
   if(id===7&&u){
    rod(hand,add(hand,[0,0,.51]),.035,.04,'307451')
    flower(add(hand,[0,0,.535]),.24,'bd1435')
   }
   if(id===8&&u){
    const muzzle=add(hand,[.526-.09*hit,-.24*hit,.03])
    rod(hand,muzzle,.193,.211,steel)
    band(hand,muzzle,.67,.86,.226,gilt)
    orb(muzzle,.13,ice)
   }
   if(id===11){
    const tip=add(hand,[.12,-.235*s,.512-.521*(u?hit:back)])
    rod(hand,tip,.039,.049,leather)
    orb(tip,.114,gilt)
   }
   if(id===12&&u)place(hand,dir,1.37-hit,0,()=>{
    for(let j=-4;j<=4;j++){
     const point=[.77*cos(j*.26),.25*sin(j*.26),.77*sin(j*.26)]
     if(j<4)panel([zero,point,[.77*cos((j+1)*.26),.25*sin((j+1)*.26),.77*sin((j+1)*.26)]],j%2?paper:'f6cdaa')
     rod(zero,point,.019,.022,gilt,5)
    }
   })
  })
 }


 function fourFeet(tiger=false,runner=false){
  const coat=tiger?'e8f3ff':runner?'693033':'157e74'
  const hide=tiger?'a1adc9':runner?'412437':'37ae91'
  const mane=tiger?'596998':runner?'8f2631':'50d2a4'
  const fang=tiger?'23203e':runner?'2f1326':gilt
  const lunge=.32*hit-.206*back,root=[lunge,0,(runner?.645:.788)+z-.128*hit-.174*back]
  const bob=walk?.057*sin(t*2):0
  orb(root,[.761,.403,.376],coat,14,8)
  orb(add(root,[.376,0,.067]),[.535,.435,.482],hide)
  for(const fore of [-1,1]){
   sides(s=>{
    const phase=t+(fore===s?pi:0)
    const footX=fore*.464+s*.088+.266*sin(phase)*walk+(fore>0?lunge:0)
    const lift=walk?.215*max(0,cos(phase)):fore>0?.335*hit+.136*back:0
    const paw=[footX,.292*s,.117+lift],a=add(root,[.478*fore,.223*s,.01])
    if(fore>0&&s===1){paw[0]+=.78*hit;paw[2]+=.27*hit}
    const b=lerp(a,paw,.56);b[0]-=.145*fore
    orb(a,[.246,.18,.24],coat)
    tube([a,b,paw],[.185,.143,.098],coat)
    band(b,paw,.39,.65,.135,fang)
    orb(paw,[.226,.158,.126],hide)
    for(let j=-1;j<=1;j++)ray(add(paw,[.135,j*.081,0]),add(paw,[.306,j*.091,-.08]),.066,runner?'edb391':silver)
   })
  }
  for(let j=0;j<4;j++)sides(s=>{
   const x=.317-.235*j
   tube([add(root,[x,0,.36]),add(root,[x-.049,s*.29,.279]),add(root,[x+.042,s*.417,-.034])],[.072,.055,.005],fang,6)
  })
  const tail=[add(root,[-.594,0,0]),add(root,[-.99,.061,.155]),add(root,[-1.108,.16*sin(t+f),.61]),add(root,[-1.367,.3*sin(t+f*.3),.89])]
  tube(tail,[.135,.116,.087,.033],coat)
  if(!tiger)orb(tail.at(-1),[.246,.189,.266],mane)
  else for(let j=0;j<3;j++)band(tail[j],tail[j+1],.54,.71,.127-j*.02,dark)
  place(add(root,[.809+.146*hit,0,.446+bob+.26*back]),turn*.315,lean*.72+.018,stun?.33:0,()=>{
   orb([-.106,0,.02],[.5,.54,.546],coat)
   for(let i=0;i<10;i++){
    const a=tau*i/10,v=[-.236,.439*cos(a),.464*sin(a)]
    const q=add(v,[-.215,.116*cos(a),.126*sin(a)])
    if(tiger||runner)ray(v,add(q,[-.18,.068*cos(a),.053*sin(a)]),.17,i%2?mane:coat)
    else{
     orb(v,.207,i%2?mane:hide);orb(q,.172,mane)
     tube([v,add(q,[.061,0,.136]),add(q,[-.239,0,0])],[.12,.116,.011],mane)
    }
   }
   orb([.122,0,.015],[.427,.463,.381],coat)
   const jawOpen=.031+.145*hit+.061*back
   block([.421,0,-.175],[.39,.396,.142+jawOpen],dark)
   orb([.407,0,-.232-jawOpen],[.214,.25,.11],runner?'842837':paper)
   sides(s=>{
    const y=s*.315
    ray([-.046,y,.283],[-.181,y*1.38,.595],.17,coat)
    ray([.058,y,.319],[-.056,y*1.266,.526],.082,runner?red:'e7978a')
    orb([.423,.145*s,-.066],[.229,.198,.154],runner?'bb4640':paper)
    ray([.566,.187*s,-.136],[.618,.172*s,-.3-.63*jawOpen],.067,paper)
    tube([[.516,.106*s,.214],[.416,.29*s,.272],[.266,.48*s,.308]],[.082,.105,.016],tiger?dark:runner?red:gilt)
    if(tiger)for(let j=0;j<2;j++)ray([.185,.43*s,.145-.17*j],[.458,.312*s,.093-.132*j],.075,dark)
   })
   eyes([.452,0,.122],.24,.146,tiger?ice:'*ffb027',-.32)
   orb([.633,0,0],[.093,.145,.073],dark)
   if(!tiger&&!runner)horn([[.107,0,.347],[.23,0,.55],[.414,0,.757],[.647,0,.94]],.151,sun)
   else for(let j=0;j<3;j++)ray([.009,0,.395],[.438-.107*j,0,.279+j*.07],.086,fang)
  },runner?.79:1)
 }
 function dragon(){
  const body=[],radii=[]
  for(let i=0;i<=14;i++){
   const v=i/14
   body.push([.617-v*1.96+.29*hit*(1-v),.51*sin(-v*tau*1.3)+.109*sin(t+v*tau),1.29+.277*cos(v*tau+.084*t)-.82*v-.29*hit+.249*back+.091*sin(f+v*4)])
   radii.push(.338*(1-.972*v))
  }
  tube(body,radii,'1c5989',12)
  for(let j=1;j<13;j++){
   const p=body[j],q=body[j-1]
   band(p,q,.09,.31,radii[j]*1.145,j%4===0?gilt:'7adcfb')
   ray(add(p,[0,0,radii[j]*.71]),add(p,[-.21,0,radii[j]*1.68]),radii[j]*.536,silver)
  }
  sides(s=>{
   for(const j of [2,8]){
    const p=body[j],end=add(p,[.22+hit*.277,s*.48,-.491])
    tube([p,add(p,[-.163,s*.45,-.17]),end],[.139,.089,.077],'3483b0')
    for(let k=-1;k<=1;k++)ray(end,add(end,[.247,.07*k,-.083]),.044,gilt)
   }
   for(let j=0;j<4;j++){
    const p=add(body[1],[.084-.124*j,s*.332,.15*j])
    tube([p,add(p,[-.38,.141*s,.089]),add(p,[-.972,.24*s,.242-.08*j])],[.157,.136,.001],paper)
   }
  })
  place(body[0],.13*turn,.093+lean,0,()=>{
   orb(zero,[.485,.4,.357],'4ea5c6')
   orb([.396,0,-.079],[.399,.277,.171],'8ecbe3')
   orb([.432,0,-.246-.12*hit],[.373,.206,.095],silver)
   eyes([.321,0,.089],.23,.121,sun,-.34)
   sides(s=>{
    const j=[-.211,.3*s,.398]
    horn([[0,.192*s,.231],j,[-.38,.395*s,.54],[-.71,.488*s,.72]],.11,gilt)
    ray(j,[-.121,.272*s,.817],.068,sun)
    tube([[.681,.216*s,-.091],[.82,.551*s,-.278],[.72,.728*s,.054],[.369,.868*s,.129]],[.041,.033,.024,.008],sun)
    ray([.608,.182*s,-.106],[.636,.176*s,-.324],.068,paper)
    orb([.713,.105*s,.014],.052,dark)
   })
   jewel([.246,0,.285],.124,ice)
  })
 }
 function frog(){
  const h=.543+z-.118*back-.125*hit
  const p=[drive,0,h]
  sides(s=>{
   const knee=add(p,[-.242,s*.569,.028]),foot=[-.513+sin(t)*.32*s,s*.515,.123+.086*walk]
   orb(knee,[.362,.255,.351],'5e9225')
   rod(knee,foot,.185,.139,'aec63a')
   for(let j=-1;j<=1;j++)ray(foot,add(foot,[.377,j*.161,-.089]),.088,'d5d945')
   const q=[.563+.676*hit,s*(.464-.2*hit),.091+.376*hit+.247*back]
   tube([add(p,[.113,.343*s,0]),[.323,s*.63,.421],q],[.19,.117,.096],'7d9920')
   for(let j=-1;j<=1;j++)orb(add(q,[.106,.093*j,.021]),[.129,.053,.084],'e1e841')
  })
  orb(p,[.658,.637,.533],'739d2d')
  orb(add(p,[.276,0,-.017]),[.53,.512,.447],'f5de6f')
  place(add(p,[-.37,0,.455]),0,.14,0,()=>{
   lathe(zero,[[-.41,.3],[-.017,.48],[.27,.36],[.35,.325],[.416,.36]],'ab4c24')
   lathe(zero,[[.225,.4],[.29,.44],[.36,.376]],gilt)
   lathe(zero,[[.388,.425],[.486,.414]],red)
   lathe(zero,[[.487,.337],[.493,.331]],dark)
   for(let j=0;j<10;j++)place(zero,j*tau/10,0,0,()=>jewel([.453,0,.114],.056,sun))
  })
  place(add(p,[.433+.15*hit,0,.327+.078*back]),turn*.21,lean*.689,0,()=>{
   orb(zero,[.457,.577,.358],'b9cc2d')
   orb([.265,0,-.076],[.289,.498,.072+.16*hit],dark)
   orb([.215,0,-.163-.177*hit],[.333,.5,.135],'eee06c')
   if(hit>.2)tube([[.31,0,-.148],[.686,0,-.164],[.387+.755*hit,0,-.266]],[.159,.113,.118],'ef6170')
   sides(s=>{
    orb([.184,.293*s,.211],.228,'879f1f');orb([.29,.267*s,.242],.18,paper)
    orb([.415,.273*s,.266],.132,gilt);orb([.513,.273*s,.282],.076,dark)
   })
  })
 }
 if(id!==16&&swatches[id]?.length)human()
 else if(id===1||id===22||id===24)fourFeet(id===22,id===24)
 else if(id===4)dragon()
 else if(id===10)frog()
 else if(id===13)moth()
 else if(id===15)river()
 else if(id===16||id===19)floatingMask()
 else if(id===18)circus()
 else if(id===20)cauldron()
 else if(id===21)vessel()
 else if(id===23||id===25)mob(id===25)
 else throw Error('Unsculpted figure '+id)
 return g.facets
}
module.exports={miniature,pose}
