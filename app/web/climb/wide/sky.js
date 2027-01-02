// The sky and the meadow for a wide window, cut out of old paintings (sources: lab/agents/climb/sources.md). Same form as ../sky.js.
// All places and sizes are CSS pixels of a scene 2880 wide, its middle (1440) on the middle of the window. Multiply them by k(w), w = width of the window.
// Window wider than 2880*k: set the same strip and the same bank again beside it, 2880*k further left and right, NOT mirrored. Both ends fit each other.
export const SKY={k:w=>Math.max(.7,Math.min(1,w/2560)),
  clouds:[
  {f:'cloud1.webp',w:1023,h:533},
  {f:'cloud2.webp',w:1048,h:560},
  {f:'cloud3.webp',w:758,h:447},
  {f:'cloud4.webp',w:1029,h:361},
  {f:'cloud5.webp',w:1042,h:434},
  {f:'cloud7.webp',w:854,h:302},
  {f:'cloud8.webp',w:940,h:573},
  {f:'cloud9.webp',w:975,h:365},
  {f:'cloud10.webp',w:820,h:1020},
  {f:'cloud11.webp',w:681,h:269}],
  // the cloud bank: [cloud, left, top, width, mirrored, depth], far ones first. depth 1 = nearest, moves most. Top 0 = upper edge of the sky
  bank:[
  ['cloud9',-130,-70,1200,1,.3],['cloud11',960,-60,1000,1,.3],['cloud7',1700,-70,1080,1,.3],
  ['cloud9',2180,-120,900,1,.3],['cloud10',2330,-260,760,0,.35],['cloud10',580,10,540,1,.5],
  ['cloud8',1480,20,900,1,.5],['cloud5',330,-20,1160,0,.55],['cloud4',1830,90,1150,0,.55],
  ['cloud3',-190,30,800,1,.6],['cloud8',640,230,900,0,.6],['cloud2',1010,110,1260,0,.8],
  ['cloud1',-260,210,1120,0,.85],['cloud3',2270,150,860,1,.9],['cloud7',1960,340,960,0,.95],
  ['cloud4',560,420,920,1,1],['cloud5',1480,370,900,1,1],['cloud9',2090,400,1000,0,1]],
  bankH:780,                                     // height of the closed bank
  text:{x:1440,y:330,w:470,h:130},               // the calm, light place for the next milestone: its middle and its size. By night cloud2, which lies behind it, gets a second multiply with #a6a4be, so that pale letters read well
  ground:{f:'ground_front.webp',w:2880,h:1180,   // the strong strip, stands BEFORE the stem
    x:.5,y:.81,                                  // where the stem goes into the earth, as a share of the strip
    top:[.17,.44],                               // where the grass ends at the top: at the sides, and in the middle
    back:{f:'ground_back.webp',w:2160,h:885}}};   // the paler strip, stands BEHIND the stem, in the same box (width:100%)
