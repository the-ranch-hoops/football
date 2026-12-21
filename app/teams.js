/* P2P Flag Football — the teams. One list for the team apps, the landing page and the Coaches' Hub.
   Keys must never collide with MVYB basketball's (buf, nug, lal): every football key starts with "f".
   Team names are placeholders until spring teams are assigned in January. */
self.P2P_SEASON='Spring 2027';
self.P2P_VENUE='Patricia H. Birdsall Sports Park';
self.P2P_CITY='Temecula CA';
self.P2P_TEAMS={
 fbears:{k:'fbears',path:'bears',short:'Bears',name:'Chicago Bears',grade:'1/2',label:'1/2 Flag Football',division:'1st & 2nd grade',
   c1:'#C83803',c2:'#0B162A',ink:'#C83803',on1:'#FFFFFF',coach:'Adam Alfaro / Brett Wininger',approver:'Coach Adam or Coach Brett'},
 fbuf34:{k:'fbuf34',path:'buffs34',short:'Buffaloes',name:'Colorado Buffaloes',grade:'3/4',label:'3/4 Flag Football',division:'3rd & 4th grade',
   c1:'#CFB87C',c2:'#111111',ink:'#8B6F1E',on1:'#111111',coach:'Niko Sirios / Adam Alfaro (assistant)',approver:'Coach Niko'},
 fbuf56:{k:'fbuf56',path:'buffs56',short:'Buffaloes',name:'Colorado Buffaloes',grade:'5/6',label:'5/6 Flag Football',division:'5th & 6th grade',
   c1:'#CFB87C',c2:'#111111',ink:'#8B6F1E',on1:'#111111',coach:'Kevin Mason / Niko Sirios',approver:'Coach Kevin or Coach Niko'}
 // Maybe later: flong (Lady Longhorns, Coach Brett). The key is already reserved in the Firestore rules.
};
self.P2P_ORDER=['fbears','fbuf34','fbuf56'];
(function(){for(const k of P2P_ORDER){const t=P2P_TEAMS[k];
  Object.assign(t,{font:"'Saira Extra Condensed',sans-serif",skew:'-9deg',city:P2P_CITY,venue:P2P_VENUE,season:'P2P Flag Football · '+P2P_SEASON,
    others:P2P_ORDER.filter(x=>x!==k).map(x=>({path:P2P_TEAMS[x].path,short:P2P_TEAMS[x].short,label:P2P_TEAMS[x].label}))})}})();
