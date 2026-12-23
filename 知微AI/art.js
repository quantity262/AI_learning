const glyphs={
 home:'M3 10 12 3l9 7v10H3z M9 20v-7h6v7',lab:'M9 3h6m-5 0v7L4 20q0 1 2 1h12q2 0 2-1l-6-10V3M7 15h10',book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',star:'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',ok:'M4 12l5 5L20 6',play:'M8 5v14l11-7z',clock:'M12 7v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',chart:'M4 20v-7m7 7V4m7 16V9',edit:'M14 5l5 5M4 20l5-1L21 7l-5-5L4 14z',down:'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4',refresh:'M20 10a8 8 0 1 0-1 7M20 4v6h-6',cup:'M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10',note:'M6 3h14v18H6zM3 7h5M3 12h5M3 17h5M11 8h5m-5 4h3'
}
const icon=(name,size=19)=>`<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[name]}"/></svg>`
const ink='#282443',vio='#9275fa',yellow='#ffcd53',mint='#69d6c3',pink='#ff8ea2',blue='#73b8ff'
const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const box=(x,y,w,h,c,r=5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const path=(d,c='none')=>`<path d="${d}" fill="${c}"/>`
const group=(t,s)=>`<g transform="${t}">${s}</g>`
const spark=(x,y,s,c=yellow)=>group('translate('+x+' '+y+') scale('+s+')',path('M0 -14Q2 -2 12 0Q2 2 0 14Q-2 2 -12 0Q-2 -2 0 -14Z',c))
const svg=(body,v='0 0 200 130',sw=2.6)=>`<svg viewBox="${v}" fill="none" stroke="${ink}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
function bot(){
return path('M0 1v-18')+circle(0,-19,7,yellow)+box(-62,17,124,39,vio,13)+box(-55,0,110,75,'#fff',31)+path('M-51 46Q-53 72-17 75H23Q52 74 54 45Q47 66 22 66H-20Q-44 66-51 46','#ddd9ff')+box(-43,15,86,43,ink,20)+box(-24,26,8,17,'#c2f9ff',4)+box(14,26,8,17,'#c2f9ff',4)+'<path stroke="#fff" d="M-6 41q6 7 12 0"/><path stroke="#fd9ca9" stroke-width="4" d="M-32 42h5m46 0h5"/>'
}
const logo=svg(group('translate(25 14) scale(.37)',bot()),'0 0 50 46',5)
function heroArt(){
let book=path('M-108 3Q-45-2 0 29Q55-4 108 3L93 85Q44 80 0 106Q-55 79-94 85Z',ink)+path('M-110 0Q-53-3 0 26Q47-6 110 0L95 80Q44 75 0 101Q-48 74-95 80Z',vio)+path('M-100-9Q-52-10 0 22Q49-10 100-9L88 73Q46 71 0 95Q-42 70-88 73Z','#fff')+path('M-89-18Q-40-13 0 20Q40-13 89-18L79 67Q36 70 0 92Q-36 69-79 67Z','#ffdf83')+path('M0 20v72M-65 5l39 14m-38-2 45 18m-43-5 28 11M25 24l37-17m-41 29 39-17M27 46l29-13')+path('M52 57l14-5-2 35-7-5-8 11z',pink)
let tag=box(-37,-25,74,50,ink,11)+box(-40,-29,74,50,'#fff',11)+path('M-17-13l-10 9 10 8m28-17 10 9-10 8M2-18-7 10')
let atom=[0,60,120].map(d=>group('rotate('+d+')','<ellipse rx="39" ry="13"/>')).join('')+circle(0,0,7,vio)+circle(32,7,5,yellow)
return svg('<ellipse cx="273" cy="261" rx="125" ry="10" stroke="none" fill="#bfb1ef" opacity=".5"/><path stroke-dasharray="6 9" stroke-width="2" stroke="#a692e7" d="M97 208C-30 188 309 -5 429 65S208 293 139 243"/>'+group('translate(258 44) rotate(-8) scale(1.49)',bot())+group('translate(267 155) rotate(4)',book)+group('translate(159 192) rotate(-18)',box(-13,-14,34,42,'white',15)+path('M-12-1h10m-10 11h10'))+group('translate(373 194) rotate(22)',box(-20,-14,34,42,'white',15)+path('M13-1H3m10 11H3'))+group('translate(110 90) rotate(-14)',tag)+group('translate(418 115) rotate(20)',atom)+spark(63,160,1.2)+spark(156,40,.8,'white')+spark(432,213,1.45)+spark(385,46,.8,'white')+circle(113,230,7,mint)+circle(471,163,4,pink),'0 0 515 286',3)
}
function artwork(n){
let body=''
if(n===0)body=group('translate(100 36) rotate(-5) scale(.97)',bot())
if(n===1)body=group('translate(100 64) rotate(-6)',box(-53,-37,116,83,mint,8)+box(-59,-43,116,83,'white',8)+path('M-44-26v51h85 M-36-20Q-4 63 36-26')+circle(-29,-6,6,yellow)+circle(20,1,6,vio)+path('M-4-25V-6l-6-6m6 6 6-6'))
if(n===2)body=path('M52 86l74-56 25 39-76 41z',yellow)+group('rotate(-12 100 60)',circle(90,55,38,ink)+circle(87,52,38,'white')+circle(87,52,30,'#cfeaff')+path('M68 37q10-12 22-8')+path('M108 81l14-11 33 29q5 8-6 14-5 3-10-1Z',vio)+circle(75,50,5,pink)+circle(89,62,5,pink)+circle(100,40,5,mint))
if(n===3||n===5){let pts=n===3?[[49,41],[49,88],[100,22],[100,66],[100,108],[151,45],[151,87]]:[[56,39],[102,17],[149,40],[145,90],[100,111],[52,87],[100,62]];body=n===3?path('M49 41L100 22 151 45 100 66 49 41 100 108 151 87 100 66 49 88 100 108M49 88L100 22 151 87M100 108L151 45'):path('M56 39L102 17 149 40 145 90 100 111 52 87Z M56 39L145 90M102 17L100 111M149 40L52 87','#fff');body+=pts.map(([x,y],i)=>circle(x+2,y+3,10,ink)+circle(x,y,10,[yellow,pink,vio,'white',mint,blue,yellow][i])).join('')}
if(n===4)body=group('rotate(7 110 55)',path('M65 21h79q13 0 13 13v28q0 12-13 12h-5l2 14-21-14H65Z',blue))+group('rotate(-7 90 68)',path('M55 38h62q14 0 14 14v26q0 13-14 13H78l-22 16 3-16h-4q-14 0-14-13V52q0-14 14-14Z','white')+[66,86,106].map(x=>circle(x,65,5,vio)).join(''))
if(n===6)body=[86,64,42].map((y,i)=>group('translate(100 '+y+')',path('M-56-4v11L0 31 56 7V-4Z',ink)+path('M-56-4 0-28 56-4 0 20Z',[vio,mint,'white'][i]))).join('')+spark(100,34,1.35)
if(n===7)body=group('rotate(-7 92 62)',box(49,22,85,86,vio,6)+box(42,15,85,86,'white',6)+path('M58 35h50M58 49h30M58 63h26M58 77h28'))+circle(128,71,26,mint)+path('M116 71l9 9 16-19')
return svg('<ellipse cx="100" cy="116" rx="55" ry="5" stroke="none" fill="#372458" opacity=".09"/>'+body+spark(28,78,.64,'white')+spark(167,30,.86)+circle(161,96,3,'white')+circle(37,32,3,ink))
}
