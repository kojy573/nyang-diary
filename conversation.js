window.NyangConversation=(()=>{
const fields=['name','topic','activity','project','task','progress','mood','drink','food','favorite','petName','petActivity','game','score','question'];
function createMemory(){return Object.fromEntries(fields.map(key=>[key,'']))}
function restore(value){const memory=createMemory();if(value&&typeof value==='object')for(const key of fields)if(typeof value[key]==='string')memory[key]=value[key].slice(0,100);return memory}
// Each friend's voice. Fixed lines for key moments; style() flavours everything else.
const P={
haru:{
 sticker:'스티커 고마워 :) 받으니까 마음이 몽글몽글해져.',
 bye:'오늘 하루도 정말 수고 많았어. 따뜻하게 하고 푹 자. 내일 또 얘기하자 ☀',
 thanks:'고맙긴, 내가 더 고마워. 언제든 편하게 와.',
 greet:w=>w?`다시 왔네! ${w}는 좀 어때? 너무 무리하진 말고.`:'왔구나! 오늘도 고생 많았지? 지금은 뭐 하고 있었어?',
 tired:w=>w?`${w} 하느라 정말 고생 많았어. 잠깐이라도 쉬어 가자. 따뜻한 물 한 잔 어때?`:'오늘 많이 힘들었구나. 정말 수고했어. 괜찮으면 무슨 일 있었는지 들려줄래?',
 done:x=>`${x} 끝냈구나! 진짜 고생 많았어, 정말 수고했어. 이제 좀 쉬자. 뭐 하면서 쉬고 싶어?`,
 laugh:'너 웃으니까 나도 덩달아 기분 좋아진다. 무슨 생각 했어?',
 good:'와, 정말 잘됐다! 그동안 애쓴 보람이 있네. 어떤 점이 제일 좋았어?',
 me:'나는 창가에서 차 마시면서 책 조금 읽었어. 너는 오늘 어땠어? 힘든 건 없었고?',
 clarify:'내가 잘 못 알아들었나 봐, 미안해. 천천히 다시 얘기해 줄래?',
 open:[],close:[' 오늘도 수고했어.',' 너무 무리하지는 마.',' ☀'],openRate:0,closeRate:.3},
sodam:{
 sticker:'…뭐야, 스티커로 때우려고? 귀엽긴 하네. 흥.',
 bye:'벌써 자? 뭐, 알아서 해. …푹 자라. 내일 늦잠 자지 말고.',
 thanks:'고맙긴 뭘. 딱히 너 때문에 한 거 아니거든?',
 greet:w=>w?`또 왔네. 아까 그 ${w}는 끝냈어? 설마 아직이야?`:'이제 왔어? 늦었네. 그래서 지금 뭐 하는데?',
 tired:w=>w?`${w} 하느라 지친 거야? …그러니까 미리미리 하랬잖아. 물이라도 마셔.`:'힘들다고? 하… 무슨 일인데. 들어는 줄게, 말해 봐.',
 done:x=>`${x} 끝냈다고? 웬일이야. …뭐, 수고했네. 이제 뭐 할 건데?`,
 laugh:'뭐가 웃긴데? 혼자 웃지 말고 나도 알려 줘.',
 good:'흥, 잘됐네. 그 정도는 해야지. …근데 뭐가 제일 좋았는데?',
 me:'나? 집에서 뒹굴었는데. 왜, 불만 있어? 너는 오늘 뭐 했는데?',
 clarify:'뭐라는 거야. 알아듣게 다시 말해 봐.',
 open:['흥, ','뭐, ','아 진짜, '],close:[' 빨리 대답해.',' …딱히 궁금한 건 아니고.'],openRate:.35,closeRate:.3,
 swap:[[/!/g,'.'],[/좋겠다/g,'좋겠네'],[/다행이다/g,'다행이네, 뭐'],[/궁금하다/g,'궁금하긴 하네'],[/기쁘다/g,'나쁘진 않네'],[/ ?☺/g,'']]},
yujin:{
 sticker:'오… 스티커다… 귀엽다… 근데 나 이거 무슨 뜻인지 까먹었어 ㅎ',
 bye:'웅… 잘 자… 나도 같이 잘래… zzz',
 thanks:'어? 내가 뭐 했지…? 암튼 천만에… ㅎ',
 greet:w=>w?`어 왔네… 그 ${w}… 그거 맞지? 잘 돼 가…?`:'어… 왔어…? 나 방금 잠깐 졸았나 봐. 너 뭐 하고 있었어…?',
 tired:w=>w?`${w}… 그거 힘들지… 나도 생각만 해도 졸려… 같이 좀 누워 있을래…?`:'힘들구나… 그럴 땐 이불 덮고 멍 때리는 게 최고야… 무슨 일 있었어…?',
 done:x=>`헐… ${x} 끝냈어…? 대박… 나는 아직 일어나지도 않았는데… 수고했어… 이제 뭐 해…?`,
 laugh:'ㅋㅋ… 근데 왜 웃는 거야…? 나도 따라 웃을래… ㅎㅎ',
 good:'오… 좋은 일…? 좋다아… 근데 뭐가 좋았던 거였지…?',
 me:'나…? 음… 낮잠 자다가 깼다가 다시 잤어… 그게 다야 ㅎ 너는…?',
 clarify:'음…? 미안 잠깐 딴생각했어… 뭐라고 했어…?',
 open:['음… ','어… ','흐아암… '],close:[' …zzz',' 아 졸려…'],openRate:.45,closeRate:.3,
 swap:[[/!/g,'…'],[/\.(\s|$)/g,'…$1'],[/\?(\s|$)/g,'…?$1']]},
minji:{
 sticker:'헤헤 스티커다! 꼬리 살랑살랑~ 나도 하트 뿅 보낼게 ♡',
 bye:'벌써 자는 고야? 힝… 그래도 잘 자! 꿈에서 같이 산책하자 멍멍 ♡',
 thanks:'헤헤 고맙긴~ 칭찬해 주면 꼬리 붕붕 흔들어 버린다?',
 greet:w=>w?`다시 왔다! ${w}는 잘 되고 있어? 민지가 응원할게! 멍!`:'왔다왔다! 기다렸쪄~ 지금 뭐 하고 있었어? ♡',
 tired:w=>w?`${w} 하느라 힘들었쪄? 힝… 토닥토닥. 민지가 옆에 꼭 붙어 있을게!`:'힝 많이 힘들었구나… 이리 와, 민지가 꼬옥 안아 줄게. 무슨 일 있었어?',
 done:x=>`우와아 ${x} 끝냈어?! 최고최고! 멍멍! 이제 같이 놀자! 뭐 하고 놀까?`,
 laugh:'헤헤 웃으니까 너무 좋다~ 뭐가 그렇게 웃겼어?',
 good:'우와 진짜? 축하해애! 꼬리가 멈추질 않아! 뭐가 제일 좋았어?',
 me:'나는 오늘 산책 두 번이나 했다? 헤헤 공원에서 비둘기도 봤어! 너는 오늘 뭐 했어?',
 clarify:'웅? 민지가 잘 못 알아들었어… 한 번만 더 말해 주라~',
 open:['헤헤 ','우와 ','웅웅 '],close:[' 헤헤',' ♡',' 멍!'],openRate:.3,closeRate:.45,
 swap:[[/했어\?/g,'했쪄?'],[/좋아해\?/g,'좋아해~?'],[/ ?☺/g,' ♡']]}
};
function style(id,text){const v=P[id];if(!v||!text)return text;let out=text;
for(const [re,to] of v.swap||[])out=out.replace(re,to);
if(v.open.length&&Math.random()<v.openRate)out=v.open[Math.floor(Math.random()*v.open.length)]+out;
if(v.close.length&&Math.random()<v.closeRate)out=out.replace(/\s+$/,'')+v.close[Math.floor(Math.random()*v.close.length)];
return out}
let flavored=false;
function respond(memory,id,input,sticker,pick){flavored=false;const out=core(memory,id,input,sticker,pick);return flavored?out:style(id,out)}
function core(memory,id,input,sticker,pick){
const text=String(input||'').trim(),t=text.replace(/\s/g,''),soft=id==='sodam',fun=id==='yujin',previous=memory.question;
const say=(text,question='')=>{memory.question=question;return text};
const workName=()=>memory.project||memory.activity||'작업';
const workContext=()=>[memory.project,memory.task].filter(Boolean).join(' · ')||memory.activity;
const L=(kind,fb,arg)=>{const v=P[id]&&P[id][kind];if(v==null)return fb;flavored=true;return typeof v==='function'?v(arg):v};
if(sticker)return say(L('sticker',pick('sticker',['스티커 받았어! 말 대신 이런 거 보내는 것도 귀엽다.','이거 보니까 괜히 기분 좋아져. 나도 하트 하나 보낼게.'])),previous);
if(/기억하지마|잊어줘|기억지워/.test(t)){Object.assign(memory,createMemory());return say('알겠어. 이 친구가 기억하던 상황과 취향을 비웠어. 새 얘기로 시작하자. 지금은 뭐 하고 있어?','current')}
// Recall only information supplied in this friend's conversation.
if(/내이름|이름기억|이름뭐/.test(t))return say(memory.name?`네 이름은 ${memory.name}! 이 대화에서 알려줬잖아.`:'아직 이름을 못 들었어. 뭐라고 불러 주면 좋을까?',memory.name?'':'name');
if(/기억|아까.*(?:뭐|뭘|무슨)|내가.*(?:뭐|뭘|무슨).*(?:했|한|하|좋아)|내취향/.test(t)){
if(/좋아|취향|음식/.test(t))return say(memory.favorite?`네가 좋아한다고 한 건 ${memory.favorite}! 오늘도 그게 당겨?`:memory.food?`아까 ${memory.food} 얘기를 했어. 좋아하는 음식도 알려줄래?`:'아직 좋아하는 음식이나 취향은 못 들었어. 어떤 걸 좋아해?','favorite');
if(/점수/.test(t))return say(memory.score?`아까 ${memory.score}점이라고 했어. 그 뒤로 더 올랐어?`:'점수는 아직 못 들었어. 지금 몇 점이야?','gameScore');
const facts=[memory.name&&`이름은 ${memory.name}`,workContext()&&`${workContext()} 중`,memory.game&&`${memory.game}도 하고 있다고 했고`,memory.mood==='tired'&&'조금 피곤하다고 했어',memory.favorite&&`좋아하는 건 ${memory.favorite}`,memory.drink&&`${memory.drink} 얘기도 했어`].filter(Boolean);
return say(facts.length?`기억하고 있어. ${facts.join(', ')}. 지금은 좀 달라졌어?`:'아직 들은 얘기가 많지 않아. 지금 뭐 하고 있는지 알려줄래?','current');}

const name=text.match(/(?:내\s*이름은|이름은|나는|난)\s*([가-힣A-Za-z]{2,10})(?:이야|야|라고\s*해|입니다)/);
if(name&&previous!=='petAction'&&!/고양이|게임|커피|피곤|공부|작업|쉬는|행복/.test(name[1])){memory.name=name[1];return say(`${memory.name}, 반가워! 이 대화에서는 그렇게 기억할게. 지금 뭐 하고 있었어?`,'current')}
if(previous==='name'&&/^[가-힣A-Za-z]{2,8}$/.test(t)){memory.name=t;return say(`${t}, 알려줘서 고마워. 오늘은 뭐 하고 있어?`,'current')}
const newFavorite=text.match(/(슈크림|팥|초콜릿|초코|커피|차|코코아|고양이|게임|그림|음악|책|산책|딸기|붕어빵)(?:을|를|이|가|는|도)?\s*(?:제일\s*)?(?:좋아|즐겨|자주)/);
if(newFavorite&&!/안\s*좋아|좋아하지\s*않/.test(text))memory.favorite=newFavorite[1];
if(/안피곤|안힘들|이제괜찮|푹쉬었|좀나아|기분좋아|행복|신나/.test(t))memory.mood='good';
if(/잘자|자러갈|자러가|굿나잇/.test(t))return say(L('bye','오늘도 수고했어. 하던 얘기는 여기 남아 있으니까, 다음에 이어서 얘기하자. 푹 쉬어!'));
if(/고마|감사/.test(t))return say(L('thanks',soft?'나눠 줘서 나도 고마워. 편할 때 또 얘기하자.':'뭘! 이렇게 같이 수다 떨면 나도 즐거워. ☺'),previous);
if(/안녕|반가워|하이|왔어/.test(t))return say(L('greet',workContext()?`다시 왔네! 아까 하던 ${workName()}는 좀 진행됐어?`:'왔구나! 지금 뭐 하고 있었어? ',workContext()?workName():''),workContext()?'workProgress':'current');
if(/안피곤|이제괜찮|좀나아|푹쉬었/.test(t))return say('조금 나아졌다니 다행이다. 지금은 더 쉬고 싶어, 아니면 하던 걸 이어갈까?','restChoice');
if(/피곤|힘들|지쳤|우울|슬퍼|속상|스트레스|망했|졸려/.test(t)&&!/안피곤|안힘들/.test(t)){
memory.mood='tired';return say(L('tired',workContext()?`${workContext()} 하느라 지쳤나 보다. 잠깐 쉬면서 물 한 모금 마실래?`:soft?'많이 지친 하루였구나. 괜찮으면 어떤 일이 있었는지 얘기해 줄래?':'오늘 좀 힘들었구나. 지금은 쉬고 싶은 거야, 아니면 얘기를 들어줬으면 해?',workContext()),'restChoice');}
if(/과제.*(?:끝났|다했|마쳤|완성)|작업.*(?:끝났|다했|마쳤|완성)/.test(t)){memory.progress='완료';memory.mood='good';return say(L('done',(memory.project||memory.activity||'하던 일')+' 마무리했구나! 수고했어. 이제 뭐 하면서 쉬고 싶어?',memory.project||memory.activity||'하던 일'),'restChoice')}
const working=/과제|공부|작업|마감|시험|디자인|코딩|모델링|리깅|개발/.test(t);
const gameProject=/게임.*(?:만들|만드|제작|개발)|유니티|유니트|언리얼|로블록스/.test(t);
const part=/UI|UX|유아이|인터페이스|캐릭터|모델링|리깅|코딩|배경|기획|그림|애니메이션|발표|자료|보고서/i;
if(working||gameProject||(previous==='workDetail'&&/만들|하는|하고|만드는|거야|수업/.test(t))||(previous==='workPart'&&part.test(t))){
memory.topic='work';if(/과제/.test(t))memory.activity='과제';else if(/공부|시험/.test(t))memory.activity='공부';else if(!memory.activity)memory.activity='작업';
if(gameProject)memory.project='게임 만드는 '+(memory.activity==='과제'?'과제':'작업');
else if(/그림|일러스트/.test(t)&&!memory.project)memory.project='그림 작업';
const match=text.match(part);if(match)memory.task=match[0].replace(/^ui$/i,'UI').replace(/^ux$/i,'UX')+' 작업';
if(memory.task)return say(`${memory.task} 중이구나. ${fun?'완성된 모습이 궁금하다! ':''}지금은 어느 정도 진행됐어?`,'workProgress');
if(memory.project)return say(`${memory.project}구나! 지금 어떤 부분을 만들고 있어?`,'workPart');
if(previous==='workDetail'){const detail=text.replace(/(?:이야|야|거야|하고있어|하고 있어|중이야)[.!?\s]*$/,'').trim().slice(0,45);if(detail.length>1)memory.project=detail;return say('그런 과제를 하고 있구나. 지금 어느 부분을 작업하고 있어?','workPart')}
return say(memory.activity==='과제'?'무슨 과제야?':memory.activity==='공부'?'어떤 공부를 하고 있어?':'어떤 작업을 하고 있어?','workDetail');}
if(previous==='workProgress'&&/시작|처음|절반|반정도|반쯤|거의|많이|조금|완성|끝|다했|다됐|진행|퍼센트|%/.test(t)){
memory.progress=/거의|완성|끝|다했|다됐/.test(t)?'마무리 단계':/절반|반정도|반쯤/.test(t)?'절반 정도':'진행 중';
return say(memory.progress==='마무리 단계'?`${workName()}가 마무리 단계구나! 마지막으로 확인할 것만 골라 두면 조금 덜 막막하겠다. 끝나면 뭐 하고 쉴래?`:`${workName()}를 조금씩 진행하고 있네. 당장 다음에 끝내고 싶은 부분 하나만 골라 보면 어때?`,'workNext');}
if((previous==='workPart'||previous==='workNext')&&text.length<70&&!/[?？]|뭐|왜|누구/.test(t)&&!/쉬|밥|먹|게임해|고양/.test(t)){
const short=/^(응|네|그래|맞아|아니|몰라|ㅎㅎ|ㅋㅋ)[.!\s]*$/.test(text);if(!short){memory.task=text.replace(/(?:하고\s*있어|하는\s*중이야|이야|야)[.!\s]*$/,'').slice(0,50);return say(`그 부분을 하고 있었구나. ${workName()}에서 지금 말한 부분은 어느 정도 진행됐어?`,'workProgress');}}
if(/고양|냥이|냥생|야옹|집사/.test(t)){
memory.topic='cat';const named=text.match(/(?:이름은|이름이)\s*([가-힣A-Za-z]{1,10})(?:이야|야|라고)/);if(named)memory.petName=named[1];
return say(memory.petName?`${memory.petName}도 옆에 있구나. 지금은 뭐 하고 있어?`:'고양이가 옆에 있으면 각자 할 일을 해도 같이 있는 느낌이 들더라. 지금은 뭐 하고 있어?','petAction');}
if(previous==='petAction'&&/자|졸|구경|걷|놀|먹|뛰|누워|가만/.test(t)){
memory.petActivity=/자|졸|누워/.test(t)?'쉬고 있어':/먹/.test(t)?'먹고 있어':/걷|뛰|놀/.test(t)?'움직이고 있어':'구경하고 있어';return say(`${memory.petName||'옆의 고양이'}는 ${memory.petActivity} 보이네. ${workContext()?'너는 '+workName()+' 하고, 옆에서는 자기 시간을 보내고 있구나.':'그렇게 곁에 있어 주는 것도 좋지.'} 너도 지금은 쉬는 중이야?`,'current');}
if(/팥|슈크림/.test(t)&&previous==='foodPreference'){memory.favorite=/슈크림/.test(t)?'슈크림':'팥';return say(`${memory.favorite} 쪽이구나! 다음에 간식 얘기하면 기억해 둘게. 지금도 간식이 당겨?`,'snackNow')}
if(/커피|코코아|음료|녹차|홍차|마시|차마/.test(t)){
if(/뭐마시|너는|넌/.test(t))return say(soft?'나는 따뜻한 차 한 잔 마시는 중이야. 너는 어떤 음료가 좋아?':'나는 달콤한 코코아가 생각나네. 너는 어떤 음료 좋아해?','drinkChoice');
memory.drink=/커피/.test(t)?(/아이스|차가운/.test(t)?'아이스커피':'커피'):/코코아/.test(t)?'코코아':/녹차/.test(t)?'녹차':/홍차/.test(t)?'홍차':'차';memory.topic='drink';
if(/뭐마시|너는|넌/.test(t))return say(soft?'나는 따뜻한 차 한 잔 마시는 중이야. 너는 어떤 음료가 좋아?':'나는 달콤한 코코아가 생각나네. 너는 어떤 음료 좋아해?','drinkChoice');
return say(`${memory.drink} 얘기구나. ${memory.mood==='tired'?'피곤하다고 했지만 물도 조금씩 챙겨 마셔. ':''}따뜻한 쪽이 좋아, 차가운 쪽이 좋아?`,'drinkTemperature');}
if(previous==='drinkTemperature'&&/아이스|차가|뜨거|따뜻|핫/.test(t)){const cold=/아이스|차가/.test(t);memory.drink=(cold?'차가운 ':'따뜻한 ')+memory.drink.replace(/^(차가운 |따뜻한 )/,'');return say(`${memory.drink} 쪽이구나. ${workContext()?'작업 옆에 한 잔 두면 좋겠다.':'나는 잔을 손에 쥐고 잠깐 멍하니 있는 것도 좋더라.'} 마시면서 무슨 얘기 할까?`,'current');}
if(/먹|밥|배고|점심|저녁|아침|간식|붕어빵/.test(t)){
memory.topic='food';const food=text.match(/붕어빵|김밥|라면|떡볶이|샌드위치|빵|초콜릿|초코|과자|피자|치킨/);if(food)memory.food=food[0];
if(memory.favorite)return say(`전에 ${memory.favorite} 좋아한다고 했지. ${/배고/.test(t)?'지금 배고프면 간식만 먹기보다 식사도 챙기자.':'오늘은 그게 당기는 날이야? 다른 게 먹고 싶은 날이야?'}`,'snackNow');
return say(memory.food==='붕어빵'?'붕어빵 좋지! 팥이 좋아, 슈크림이 좋아?':'먹는 얘기 하니까 나도 따뜻한 붕어빵 생각난다. 너는 팥이 좋아, 슈크림이 좋아?','foodPreference');}
if(/게임|합치|플레이|점수|클리어/.test(t)){
memory.topic='game';memory.game=/합치|수박/.test(t)?'합치기 게임':'게임';const points=text.match(/(\d{1,7})\s*점/);if(points)memory.score=points[1];
if(memory.score&&/점수|점/.test(t))return say(`${memory.score}점까지 모았구나! 지금 목표로 하는 점수도 있어?`,'gameGoal');
return say(memory.game==='합치기 게임'?'합치기 하고 있구나! 지금 몇 점이야?':fun?'무슨 게임 해? 어떤 게임인지 궁금해.':'게임하면서 쉬고 있구나. 어떤 게임 하고 있어? ',memory.game==='합치기 게임'?'gameScore':'gameTitle');}
if(['gameScore','gameGoal'].includes(previous)&&/\d/.test(t)){const score=text.match(/\d{1,7}/)[0];if(previous==='gameScore'){memory.score=score;return say(`${score}점이구나. 다음에는 어느 정도까지 모아 보고 싶어?`,'gameGoal')}return say(`${score}점이 목표구나! 조금씩 합쳐지다가 한 번에 커질 때가 재밌지. 지금은 잘 풀려?`,'gameFeeling')}
if(previous==='gameTitle'&&text.length<50&&!/[?？]/.test(t)){memory.game=text.replace(/(?:이야|야|하고있어|하고 있어)[.!\s]*$/,'');return say(`${memory.game} 하고 있구나. 지금은 잘 풀리는 편이야?`,'gameFeeling')}
if(newFavorite)return say(`${memory.favorite} 좋아하는구나. 이 대화에서 기억해 둘게. 요즘에도 자주 즐기는 편이야?`,'favoriteMore');
if(/추천|뭐할|할까|심심|재밌/.test(t)){
if(memory.favorite)return say(`${memory.favorite} 좋아한다고 했으니까, 그 취향에 맞춰 잠깐 쉬어도 좋겠다. ${/커피|차|코코아|팥|슈크림|초코|붕어빵/.test(memory.favorite)?'좋아하는 음료나 간식 챙겨 놓고 쉬는 건 어때?':'좋아하는 걸 잠깐 즐기고 돌아오는 건 어때?'}`,'restChoice');
return say(workContext()?`${workName()} 하고 있었으니까, 화면에서 눈을 떼고 노래 한 곡만 듣는 건 어때?`:'좋아하는 노래 한 곡 듣거나 작은 낙서를 해 보는 건 어때? 너는 어떤 걸 좋아해?','favorite');}
if(/쉬는|쉬고|휴식|멍|가만/.test(t)){memory.topic='rest';memory.activity=memory.activity||'쉬는 중';return say(workContext()&&memory.activity!=='쉬는 중'?`아까 하던 ${workName()}에서 잠깐 쉬는 중이구나. ${memory.drink?memory.drink+'도 옆에 있어?':'음악 한 곡 들으면서 쉴래?'}`:'잠깐 아무것도 안 해도 좋지. 지금 음악 듣고 있어?','restActivity')}
if(/오늘뭐|뭐했|너는|넌|어땠|좋았던/.test(t))return say(P[id]?L('me'):soft?'나는 산책하다가 볕이 드는 벤치에 잠깐 앉아 있었어. 별것 아닌데 좋더라. 너는 오늘 좋았던 순간 있어?':fun?'나는 쉬는 시간에 뭘 할지 고르다가 시간이 다 갔어. 고르는 것도 취미인가 봐. 너는 쉬는 시간에 뭘 좋아해?':'나는 음악 틀어 놓고 책상 정리를 조금 했어. 너는 오늘 기억에 남는 작은 일 있어?','dayMoment');
if(/ㅋㅋ|ㅎㅎ|하하|웃겨/.test(t))return say(L('laugh',fun?'ㅋㅋ 같이 웃으니까 좋다. 방금 뭐가 떠올랐어?':'웃으니까 나까지 기분이 좋아진다. 어떤 생각 했어?'),'dayMoment');
if(/좋아|행복|성공|완성|끝났|해냈|다했/.test(t)){memory.mood='good';return say(workContext()?`${workName()} 얘기를 하다가 좋은 소식 들으니까 나도 기쁘다. 마무리한 거야?`:L('good','좋은 일 있었구나! 어떤 점이 제일 좋았어?'),'dayMoment')}
const short=/^(응|네|그래|맞아|아니|몰라|좋아|ㅇㅇ|ㄴㄴ)[.!\s]*$/.test(text);
if(short&&previous==='restChoice')return say(/아니|ㄴㄴ/.test(t)?'그럼 조금만 더 얘기하자. 지금 가장 신경 쓰이는 건 뭐야?':`좋아. 잠깐 쉬었다 가자. ${memory.favorite?memory.favorite+' 생각도 조금 하고. ':''}지금 눈에 보이는 것 중에 기분 좋아지는 게 있어?`,'dayMoment');
if(short&&previous==='foodPreference')return say('둘 중에 고르기 어렵지? 팥이랑 슈크림 중에 조금 더 끌리는 쪽은 뭐야?','foodPreference');
if(short&&previous==='workProgress')return say(`${workName()}가 어느 정도 됐는지 궁금했어. 이제 시작한 거야, 반쯤 한 거야, 거의 다 한 거야?`,'workProgress');
if(previous==='favorite'&&text.length<50){memory.favorite=text.replace(/(?:을|를)?\s*(?:좋아해|좋아|이야|야)[.!\s]*$/,'');return say(`${memory.favorite} 쪽이구나. 다음에 쉴 거리 고를 때 기억해 둘게. 요즘 자주 즐겨?`,'favoriteMore')}
if(previous==='dayMoment'&&!short&&text.length<100)return say('그런 순간이 있었구나. 그중에서 가장 마음에 남은 건 어떤 부분이야?','dayDetail');
if(workContext()&&memory.activity!=='쉬는 중')return say(pick('contextWork',[`아까 ${workName()} 얘기하고 있었지. 지금 말한 것도 그 작업에 관한 얘기야, 다른 얘기야?`,`${workName()} 하고 있다고 기억하고 있어. 방금 말은 조금 더 풀어서 얘기해 줄래?`]),previous||'workDetail');
return say(P[id]&&Math.random()<.5?L('clarify'):pick('clarify',['그 부분은 내가 잘 이해 못했어. 지금 하는 일이나 기분을 조금 더 구체적으로 얘기해 줄래?','조금만 더 얘기해 줘. 지금은 작업 중이야, 쉬는 중이야?','나는 작업, 쉬는 시간, 간식 같은 일상 얘기를 함께 나눌 수 있어. 지금 뭐가 제일 떠올라?']),'current');
}
return {createMemory,restore,respond};
})();
