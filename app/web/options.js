import {LANGS} from '/lang.js';
// Every option in one list. The settings panel, its search box and the defaults are all built from this.
export const THEMES = {
  Butter:   {bg:'#fdf5dc',panel:'#fffbee',ink:'#1e2547',accent:'#4547d6',on:'#ffffff',word:'#ffc12e',sent:'#ffe9a8'},
  Paper:    {bg:'#f6f6f3',panel:'#ffffff',ink:'#22262b',accent:'#2563c9',on:'#ffffff',word:'#8fc4ff',sent:'#dcebfb'},
  Peach:    {bg:'#fdeee2',panel:'#fff7f0',ink:'#40231a',accent:'#c2452d',on:'#ffffff',word:'#ffab87',sent:'#fbd8c6'},
  Mint:     {bg:'#e6f4ea',panel:'#f4fbf5',ink:'#12352a',accent:'#0d7a55',on:'#ffffff',word:'#7fdcae',sent:'#c6ecd4'},
  Sky:      {bg:'#e4f0fa',panel:'#f3f9fe',ink:'#14304a',accent:'#0b6bb5',on:'#ffffff',word:'#ffd257',sent:'#c5e1f6'},
  Lilac:    {bg:'#f0eafa',panel:'#f9f6fe',ink:'#2d2250',accent:'#7040c9',on:'#ffffff',word:'#c9a7ff',sent:'#e0d2f9'},
  Rose:     {bg:'#fbe9ee',panel:'#fff5f8',ink:'#45182a',accent:'#bd2f63',on:'#ffffff',word:'#ff9dba',sent:'#f8cfdb'},
  Sepia:    {bg:'#efe3cb',panel:'#f8efdd',ink:'#43321f',accent:'#8c5219',on:'#ffffff',word:'#e8b15f',sent:'#e5d0a6'},
  Stone:    {bg:'#d9dad6',panel:'#e7e8e4',ink:'#23262a',accent:'#39525f',on:'#ffffff',word:'#f2c14e',sent:'#c3c8c4'},
  Dusk:     {bg:'#2f3040',panel:'#3a3b4e',ink:'#efeaf2',accent:'#ffb27d',on:'#2a1a10',word:'#a8562c',sent:'#4b4a63'},
  Midnight: {bg:'#12162e',panel:'#1b2042',ink:'#e3e6f7',accent:'#ffc12e',on:'#1e1a05',word:'#4b4fe0',sent:'#262d5e'},
  Forest:   {bg:'#14241d',panel:'#1c3129',ink:'#dcebdf',accent:'#8fd694',on:'#0c2012',word:'#2f7d55',sent:'#24443a'},
  Ember:    {bg:'#241716',panel:'#32201e',ink:'#f5e2d6',accent:'#ff9666',on:'#2b0f05',word:'#9c3f24',sent:'#4a2b26'},
  Black:    {bg:'#000000',panel:'#141414',ink:'#dedede',accent:'#6cb6ff',on:'#00182e',word:'#1f5d9e',sent:'#1c2733'},
  Contrast: {bg:'#000000',panel:'#0c0c0c',ink:'#ffffff',accent:'#ffe600',on:'#000000',word:'#0050ff',sent:'#333333'},
};
export const FONTS = {Lexend:'Lexend',Atkinson:'Atkinson Hyperlegible',OpenDyslexic:'OpenDyslexic',Andika:'Andika',ComicNeue:'Comic Neue',Nunito:'Nunito',Literata:'Literata',SourceSerif:'Source Serif',Verdana:'Verdana',Georgia:'Georgia'};
const R=(k,l,d,min,max,step,u='',help)=>({k,l,d,t:'range',min,max,step,u,help}), T=(k,l,d,help)=>({k,l,d,t:'toggle',help}), S=(k,l,d,o,help)=>({k,l,d,t:'select',o,help}), C=(k,l)=>({k,l,d:'',t:'color'});
export const OPTIONS = {
  Voice:{icon:'voice',groups:{
    'Narrator':[{k:'voice',l:'Who reads to you',d:'warm_man',t:'voice'}],
    'Speed and sound':[R('speed','Speed',1,.5,4.5,.05,'x'),R('volume','Volume',1,0,1,.05),
      S('steps','Voice quality',10,{6:'Quick',10:'Normal',16:'Extra detail (slow)',20:'Storyteller (most natural)'},'For the most human voices. Quick is made faster, so it suits high speeds. Storyteller reads whole paragraphs at once, so it flows like a person, but it starts later.'),
      R('cfg','Steadiness',2,1.4,3,.1,'','Lower is freer and livelier. Higher sticks closer to the narrator.')],
    'Pauses':[R('pauseSentence','After a sentence',.25,0,2,.05,'s'),R('pauseParagraph','After a paragraph',.6,0,4,.1,'s'),R('pauseHeading','After a heading',.9,0,4,.1,'s'),T('pauseScale','Shorter pauses at high speed',true)],
    'Playing':[T('autoNext','Go on to the next chapter',true),R('rewind','Step back when you resume',0,0,5,1,' sentences'),S('repeat','Repeat',0,{0:'Off',1:'Each sentence twice',2:'Each sentence three times',99:'Keep repeating this sentence'}),
      R('ahead','Sentences made ahead',8,2,40,1),T('clickPlays','Click a word to read from there',true)],
    'Your phone':[{k:'_link',l:'Make speech for my phone',t:'link'}]}},
  Skip:{icon:'skip',groups:{
    'Leave out when reading aloud':[T('skipEdges','Headers and footers',true,'Lines that repeat at the edge of every page, and page numbers'),T('skipBraces','Braces',true,'{text like this}'),T('skipCites','Citations',true,'(Smith, 2019) and [12]'),T('skipParens','Parentheses',false,'(text like this)'),T('skipBrackets','Brackets',true,'[text like this]'),
      T('skipUrls','Web addresses',true,'URLs, such as www.example.org'),T('skipNotes','Footnotes',true,'Notes at the bottom of a page, and their numbers in the text'),T('skipTables','Tables',false,'Rows and columns'),T('skipHeadings','Headings',false,'Titles of chapters and parts')],
    'Say it my way':[{k:'pronounce',l:'Words and how to say them',d:{},t:'pairs',help:'Example: Kahneman becomes Kah-nuh-mun'}]}},
  Text:{icon:'text',groups:{
    'Letters':[{k:'font',l:'Font',d:'Lexend',t:'font'},R('size','Text size',22,12,64,1,'px'),R('weight','Thickness',400,300,800,50),T('bionic','Bold start of each word',false,'The first letters act as an anchor for the eye.')],
    'Space':[R('line','Between lines',1.8,1.1,3.2,.05),R('letter','Between letters',.01,-.02,.3,.01,'em'),R('wordGap','Between words',.08,0,1,.02,'em'),R('para','Between paragraphs',1,0,3,.1,'em'),R('indent','First line indent',0,0,4,.25,'em'),R('margin','Side margins',0,0,30,1,'%')],
    'Shape':[S('fill','Text fills','full',{full:'The whole screen',wide:'Most of the screen',line:'A narrow column'}),R('width','Column width',38,18,90,1,' letters','Used when the text fills a narrow column.'),S('align','Alignment','left',{left:'Left',justify:'Even edges',center:'Center'}),T('hyphens','Split long words at line ends',false),R('headSize','Heading size',1.35,1,2.5,.05,'x'),T('upper','ALL CAPITALS',false)]}},
  Colors:{icon:'color',groups:{
    'Theme':[{k:'theme',l:'Theme',d:'Butter',t:'theme'},S('night','Evening theme','',{'':'Off',...Object.fromEntries(Object.keys(THEMES).map(k=>[k,k]))},'Switches by itself between 8 in the evening and 6 in the morning.')],
    'Behind the library':[{k:'paintings',l:'Painting',d:{},t:'art',help:'Each theme remembers its own painting.'}],
    'Your own colors':[C('cBg','Background'),C('cInk','Text'),C('cHead','Headings'),C('cAccent','Buttons')],
    'Comfort':[S('glass','Glass','clear',{clear:'Clear',frost:'Frosted',off:'Solid'},'How much shows through the buttons and menus. Solid is easiest on a slow computer.'),R('tint','Warm tint',0,0,60,1,'%'),R('dim','Dim the screen',0,0,70,1,'%'),S('pageColor','PDF page colors','plain',{plain:'As printed',blend:'Match my theme',dark:'Inverted (night)'})]}},
  Focus:{icon:'focus',groups:{
    'Line being read':[{k:'cSent',l:'Highlight color',d:'',t:'hue'},R('sentPower','Highlight strength',40,10,100,5,'%','For a color you pick yourself.'),S('unit','Highlight','sent',{sent:'The whole sentence',line:'Only one line',para:'The whole paragraph'}),S('sentStyle','Style','fill',{fill:'Soft background',line:'Underline',bar:'Bar at the side',none:'Off'}),R('fade','Fade everything else',0,0,90,5,'%')],
    'Box on each word':[S('wordStyle','Box that follows each word','none',{none:'Off',pill:'Rounded box',box:'Square box',frame:'Outline',line:'Thick underline',ink:'Colored letters'}),{k:'cWord',l:'Box color',d:'',t:'hue'},T('wordBold','Make the word bold',false),R('wordGrow','Make the word bigger',1,1,1.6,.02,'x'),T('wordGlide','Glide smoothly between words',true)],
    'Reading ruler':[S('ruler','Ruler','none',{none:'Off',band:'Light band on the line',shade:'Shade above and below',under:'Line underneath'}),R('rulerLines','Ruler height',1,1,6,1,' lines')],
    'Big word':[S('bigWord','Show the spoken word large','off',{off:'Off',top:'At the top',bottom:'Above the player'}),R('bigSize','Big word size',64,30,160,2,'px')]}},
  Screen:{icon:'screen',groups:{
    'Opening a book':[S('openFor','Books open for','read',{read:'Reading',listen:'Listening, with the player'}),S('view','PDF books open as','text',{text:'Clean text, like an EPUB',page:'Original pages'})],
    'Reading view':[R('zoom','Page zoom',100,25,300,5,'%','For original PDF pages. Also Ctrl and the mouse wheel.'),S('follow','Keep the voice','upper',{upper:'In the upper third',center:'In the middle',off:'Do not scroll for me'}),T('smooth','Smooth scrolling',true),R('autoSpeed','Auto Scroll speed',40,5,250,5,' px/s','Start it from the three dots, or press A.'),T('scrollbar','Show the scroll bar',true)],
    'Buttons at the top':[T('barHide','Hide them when the mouse rests',false),T('tb_contents','Chapters',true),T('tb_bare','Eye: show only the book',true),T('tb_full','Full screen',true),T('tb_search','Search',true),T('tb_marks','Bookmarks',true,'Anything you turn off here moves into the three dots.'),T('showPct','Show how much of the book you have read',false)],
    'Player':[S('player','Size','full',{full:'Full',small:'Small'}),S('playerHide','When the mouse rests','wake',{wake:'Hide the player',always:'Keep the player open'},'Move the mouse to bring it back. While the voice reads it comes back faintly, and a click opens it fully.'),R('playerDelay','Hide it after',3.5,1,20,.5,'s'),R('playerFaint','How visible when faint',62,15,100,1,'%'),S('playerPos','Place','bottom',{bottom:'At the bottom',top:'At the top'}),T('showTime','Show time left',true)],
    'App':[S('lang','Language','en',LANGS,'Tungumál · Språk · Kieli · 语言 · Language'),R('ui','Size of buttons and menus',100,80,150,5,'%'),T('motion','Animations',true)],
    'Library':[S('libView','Show books as','covers',{covers:'Covers',list:'List'}),R('coverSize','Cover size',168,110,300,4,'px')],
    'Computer':[R('sleepAfter','Free graphics memory after',10,0,60,1,' min idle','The human voices use about 7 GB. 0 keeps them ready all the time.'),R('cacheGb','Space for saved speech',8,1,60,1,' GB')]}},
  Keys:{icon:'keys',groups:{'Keyboard shortcuts':[{k:'keys',l:'Click a shortcut, then press the new key',d:{play:'Space',next:'ArrowRight',prev:'ArrowLeft',nextPara:'Ctrl+ArrowRight',prevPara:'Ctrl+ArrowLeft',nextChap:'Ctrl+ArrowDown',prevChap:'Ctrl+ArrowUp',faster:'ArrowUp',slower:'ArrowDown',again:'KeyR',bookmark:'KeyB',search:'Ctrl+KeyF',bigger:'Ctrl+Equal',smaller:'Ctrl+Minus',view:'KeyV',width:'KeyW',bare:'KeyH',auto:'KeyA',contents:'KeyC',options:'KeyO',find:'KeyG',full:'F11',home:'Escape'},t:'keys'}]}},
  Profiles:{icon:'profile',groups:{'Saved looks':[{k:'_profiles',l:'Save all options under a name, and switch in one click',t:'profiles'}]}},
};
export const KEYNAMES={play:'Play or pause',next:'Next sentence',prev:'Previous sentence',nextPara:'Next paragraph',prevPara:'Previous paragraph',nextChap:'Next chapter',prevChap:'Previous chapter',faster:'Faster',slower:'Slower',again:'Say this sentence again',bookmark:'Add a bookmark',search:'Search in the book',bigger:'Bigger text or page',smaller:'Smaller text or page',view:'Original pages or simple text',width:'Change text width',bare:'Show only the book',auto:'Auto Scroll',contents:'Chapters',options:'Options',find:'Go back to the voice',full:'Full screen reading',home:'Back to library'};
export const DEFAULTS=Object.fromEntries(Object.values(OPTIONS).flatMap(t=>Object.values(t.groups).flat()).filter(o=>o.k[0]!='_').map(o=>[o.k,o.d]));
export const LOOKS={
  'Easy reading':{font:'Lexend',size:24,line:2,letter:.03,wordGap:.16,width:36,theme:'Butter',sentStyle:'fill',fade:0,ruler:'none'},
  'Strong focus':{font:'Atkinson',size:28,line:2.1,letter:.03,wordGap:.18,width:32,theme:'Mint',sentStyle:'fill',fade:65,ruler:'none'},
  'OpenDyslexic':{font:'OpenDyslexic',size:22,line:2.1,letter:0,wordGap:.14,width:36,theme:'Sky',sentStyle:'fill',fade:30,ruler:'none'},
  'Night':{font:'Literata',size:23,line:1.85,letter:.01,wordGap:.08,width:38,theme:'Midnight',sentStyle:'fill',fade:25,ruler:'none',pageColor:'dark'},
  'Classic book':{font:'SourceSerif',size:21,line:1.65,letter:0,wordGap:0,width:42,theme:'Sepia',sentStyle:'none',fade:0,align:'justify',hyphens:true,indent:1.5,para:.2}};
