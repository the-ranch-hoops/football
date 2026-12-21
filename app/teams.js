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
   c1:'#CFB87C',c2:'#111111',ink:'#8B6F1E',on1:'#111111',coach:'Kevin Mason / Niko Sirios',approver:'Coach Kevin or Coach Niko'},
 flong:{k:'flong',path:'longhorns',short:'Longhorns',name:'Texas Longhorns',grade:'3/4',girls:true,label:'3/4 Girls Flag Football',division:'3rd & 4th grade girls',
   c1:'#BF5700',c2:'#333F48',ink:'#BF5700',on1:'#FFFFFF',coach:'Brett Wininger / Kyle Clark',approver:'Coach Brett'}
};
self.P2P_ORDER=['fbears','fbuf34','flong','fbuf56']; // by grade: 1/2, 3/4, 3/4 girls, 5/6
(function(){for(const k of P2P_ORDER){const t=P2P_TEAMS[k];
  Object.assign(t,{font:"'Saira Extra Condensed',sans-serif",skew:'-9deg',city:P2P_CITY,venue:P2P_VENUE,season:'P2P Flag Football · '+P2P_SEASON,
    others:P2P_ORDER.filter(x=>x!==k).map(x=>({path:P2P_TEAMS[x].path,short:P2P_TEAMS[x].short,label:P2P_TEAMS[x].label}))})}})();

// Season guide defaults (parent apps' News tab; coaches can rewrite or hide any line from the Hub's Parents tab).
// Facts from the P2P "For Coaches" page: game times, ball sizes, substitution rules, eyewear and safety policies.
self.P2P_BALL={'K/1':'Mini (size 5)','1/2':'Mini (size 5)','3/4':'Pee-wee (size 6)','5/6':'Junior (size 7)','7/8':'Youth (size 8)'};
self.P2P_GUIDE=[
 ['games','🏈','Game nights',t=>`Games are on Fridays at ${self.P2P_VENUE}, starting at 5:30, 6:30, 7:30 or 8:30 PM. Each game on the Schedule shows its start time, field number and arrive-by time.`],
 ['homeaway','🏁','Home or away',t=>'The team on the top line of the league bracket is the home team. The Schedule marks every game Home or Away.'],
 ['fmt','⏱️','Game format',t=>'Six players a side, four 10-minute running quarters with a water break between quarters and a 5-minute halftime, about an hour start to finish. Ties go to a quick overtime. Weeks 1–9 are the regular season, week 10 is the playoffs and week 11 is championship night.'],
 ['time','🔄','Playing time',t=>'Every player plays at least three quarters. The league’s substitution rules set who sits: with 7 or 8 players, one or two sit each quarter; with 9, everyone sits one quarter and everyone plays the “All Play Quarter.” If your player will be late or miss a game, tap Can’t go on the Schedule so the coaches can plan the lineup.'],
 ['ball','🏉','Ball',t=>self.P2P_BALL[t.grade]?`${t.grade} plays with a ${self.P2P_BALL[t.grade]} football. Great for practicing catches at home.`:''],
 ['bring','🎒','What to wear and bring',t=>'A mouthpiece (required, no exceptions), the P2P team jersey, solid-color shorts with no stripes or pockets, cleats (no metal spikes) or athletic shoes, and a full water bottle. No jewelry or baseball caps on the field.'],
 ['eyewear','🕶️','Sunglasses',t=>'Sunglasses and tinted fashion eyewear aren’t allowed on the field during games (they’re fine on the sideline). Prescription glasses are OK; tell the coaches about any medical eyewear before the game.'],
 ['safety','🩹','Safety',t=>'A player who may have hit their head sits out the rest of the day and comes back only with a doctor’s clearance. On hot days the league follows the city’s field closures and adds water breaks.'],
 ['practice','📋','Practices',t=>'Practice times and places are on the Schedule and Team tabs. Changes and cancellations show up there right away, with an alert if you’ve turned alerts on.'],
 ['stands','📣','On the sideline',t=>'Cheer for every kid on both teams, and let the referees and coaches run the game.']];
