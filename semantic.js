/* Bedrock Concept Index. Offline, transparent curated synonym/topic vocabulary (RU/EN). */
(function(root){
'use strict';
const themes=[
 ['Разработка ПО','программирован разработчик кодирован код coding programming developer software алгоритм algorithm javascript python typescript api интерфейс ui frontend backend репозитор git github тестирование unit-test'],
 ['Нейросети и данные','нейросет искусственн интеллект машинн обучен machine-learning neural artificial-intelligence ai ml embedding transformers llm датасет dataset модел обуча inference статистик'],
 ['Учёба и исследования','учеб учёб обучен студент лекци семинар экзамен конспект диплом диссертац исследован научн education study school university lecture course exam research paper thesis'],
 ['Финансы','финанс бюджет экономик расход доход зарплат накоплен вклад инвестици акци банк кредит balance finance budget money expenses savings banking investments'],
 ['Здоровье','здоров болезн врач лекарств терапи диагностика медицин поликлиник health doctor medicine hospital treatment diagnosis'],
 ['Спорт','спорт тренировк фитнес workout exercise бег run jogging кардио волейбол volleyball баскетбол football gym физкультур'],
 ['Путешествия','путешеств поездк турист маршрут прогулк парк набережн отел гостиниц билет экскурси trip travel tourism vacation hotel walk itinerary sightseeing'],
 ['Еда и кулинария','еда пищ приготовлен рецепт кулинар кухн продукт блюд столов cook cooking food recipe meal lunch dinner ingredient portions'],
 ['Рабочие задачи','задач задачник дедлайн совещан встреч планирован календарь календар мероприят напоминан task deadline meeting planning schedule reminder checklist'],
 ['Игры и разработка игр','игр геймер игровой геймплей game gaming gameplay unity roblox godot unreal боссы boss game-design level-design'],
 ['Графика и дизайн','дизайн график визуал цвет композиц типографик иллюстрац макет прототип design graphic layout typography illustration mockup prototype palette'],
 ['IT и сеть','компьютер сервер маршрутизатор коммутатор интернет сеть ip ethernet wifi network computer router switch server firewall printer принтер'],
 ['Закупки и учёт','закуп поставщик склад товар оборудован инвентаризац остатк доставк procurement supplier warehouse stock product inventory purchasing equipment'],
 ['Книги и культура','книг литератур чтени роман писател поэзи фильм театр искусств book reading literature novel author poetry film cinema art theater'],
 ['Дом и хозяйство','квартир дом ремонт мебель уборк хозяйств garden apartment home household furniture cleaning repair'],
 ['Природа и экология','природ дерев растен животн экологи окружающ лес климат nature forest environment ecology climate animals plants'],
 ['Люди и общение','друз дружб родствен семь отношен общени коммуникац коллеги friend friendship family relationships communication colleagues'],
 ['Психология и саморазвитие','психолог стресс привычк мотивац эмоцион саморазвит mindfulness psychology stress habit motivation emotion self-improvement'],
];
const concepts=[
 ['Покупка','куп покуп приобрет закуп purchase buy buying shopping procur'],
 ['Оплата','оплат платёж платеж транзакц payment pay transfer'],
 ['Бюджет','бюджет финанс планировани-расходов budget finance budgeting'],
 ['Сбережения','накоплен сбережен экономи savings save thrift'],
 ['Путешествие','путешеств поездк туризм отпуск каникул поезд travel trip holiday vacation journey'],
 ['Прогулка','прогулк гулять пешком пеший walk hike hiking stroll'],
 ['Проживание','гостиниц отел ночлег hotel accommodation hostel lodging'],
 ['Велосипед','велосипед велоспорт велопоездк bicycle bike cycling'],
 ['Бег','бег пробеж марафон jogging running marathon'],
 ['Еда','еда пищ питани трапез meal food nutrition dining'],
 ['Готовка','рецепт приготовлен готовк кулинар cook cooking recipe culinary'],
 ['Здоровье','врач доктор медицин здоров health doctor physician medicine'],
 ['Лечение','лечен терапи лекарств медикамент pharmaceutical treatment therapy medication'],
 ['Персональный компьютер','компьютер ноутбук laptop computer pc workstation'],
 ['Сетевая связь','сеть сетев интернет wifi ethernet internet network'],
 ['Хранение данных','база-данных бд database sqlite postgres хранилищ storage'],
 ['Разработка программ','программирован кодирован разработчик programming coding developer software'],
 ['Дефекты ПО','баг баги ошибк неисправн дефект bug bugs defect malfunction error'],
 ['Нейросети','нейросет нейрон искусственн-интеллект machine-learning neural ai llm'],
 ['Опыт и учёба','учеб обучен изучени образование learning study education training'],
 ['Экзамен','экзамен аттестаци зачёт зачет exam assessment test'],
 ['Управление задачами','задач дел task todo to-do'],
 ['Срок выполнения','дедлайн сроки просроч deadline due-date'],
 ['Встречи','совещан переговор встреч conference meeting negotiation appointment'],
 ['Чтение','книг чтени литератур book reading literature'],
 ['Дизайн','дизайн макет прототип design prototype mockup layout'],
 ['Доставка','достав перевоз транспортирован shipping delivery logistics'],
 ['Запасы','склад запас остатк inventory stock warehouse'],
 ['Ремонт','ремонт почин обслуживан repair maintenance fix'],
 ['Автомобиль','машин автомобил авто car automobile vehicle'],
 ['Спорт','спорт физкультур тренировк fitness sport training exercise workout'],
 ['Сон','сон спать бессон sleep insomnia rest'],
 ['Погода','погод прогноз температур rain weather forecast temperature'],
 ['Растения','растен флор дерев цветок цветы plant flower tree flora'],
 ['Кот','кошка кошек коты кот котик feline cat kitten'],
 ['Собака','собак пёс пес puppy dog canine'],
 ['Сотрудничество','кооперац команд сотрудничеств team teamwork cooperation collaboration'],
 ['Оформление','визуал оформлен эстетик visual aesthetic appearance'],
 ['Видеоигра','игра игры геймплей videogame video-game gaming gameplay'],
 ['Сюжет','сюжет повествован рассказ story narrative plot'],
 ['Заметки','заметк заметок запис дневник конспект note notebook journal'],
 ['Спокойствие','спокойств медитац релаксац mindfulness calm relaxation meditation']
];
const toks=s=>(String(s||'').toLocaleLowerCase('ru').replace(/ё/g,'е').match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu)||[]).slice(0,2500);
const lex=rows=>rows.map(([name,terms])=>({name,terms:terms.split(' ').map(s=>s.replace(/ё/g,'е'))}));
const C=lex(concepts), T=lex(themes);
function matches(term,token){return term===token||(term.length>=4&&token.startsWith(term));}
function words(note){return toks(String(note.title||'')+' '+String(note.body||'').replace(/https?:\/\/[^\s]+/g,' '))}
const lexIndex=new WeakMap();
function classify(tokens,rows){
 let data=lexIndex.get(rows);if(!data){let exact=new Map(),prefix=new Map();for(const {name,terms} of rows)for(const term of terms){let map=term.length<4?exact:prefix;if(!map.has(term))map.set(term,[]);map.get(term).push(name)}data={exact,prefix};lexIndex.set(rows,data)}
 const hits=new Map();
 for(const token of new Set(tokens)){
  // Match the same first configured term per group as original, even for nested prefixes.
  const possible=new Map();const add=(term,names)=>{for(const name of names||[])if(!possible.has(name))possible.set(name,term)};
  add(token,data.exact.get(token));
  for(let i=4;i<=token.length;i++){const term=token.slice(0,i);add(term,data.prefix.get(term))}
  for(const [name,term] of possible){if(!hits.has(name))hits.set(name,new Set());hits.get(name).add(term)}
 }
 return new Map([...hits].map(([k,v])=>[k,v.size]));
}
const cache=new WeakMap();
function profile(note){const prev=cache.get(note);if(prev&&prev.title===note.title&&prev.body===note.body)return prev.value;const text=words(note),heading=toks(note.title);const c=classify(text,C),t=classify(text,T);for(const [k,v] of classify(heading,C))c.set(k,(c.get(k)||0)+v*2);for(const [k,v] of classify(heading,T))t.set(k,(t.get(k)||0)+v*2);const value={concepts:c,themes:t,tokens:new Set(text)};cache.set(note,{title:note.title,body:note.body,value});return value;}
function category(p){const rank=[...p.themes].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ru'));return rank[0]&&rank[0][1]>=2&&(!rank[1]||rank[0][1]>rank[1][1])?rank[0][0]:null}
function intersection(a,b){return [...a.keys()].filter(k=>b.has(k)).sort((x,y)=>Math.min(b.get(y),a.get(y))-Math.min(b.get(x),a.get(x)))}
function related(a,b){
 const shared=intersection(a.concepts,b.concepts), relatedThemes=intersection(a.themes,b.themes).filter(k=>a.themes.get(k)>=2&&b.themes.get(k)>=2);
 const weight=shared.reduce((r,k)=>r+Math.min(3,Math.min(a.concepts.get(k),b.concepts.get(k))),0);
 const score=weight*2+relatedThemes.length;
 return {score, concepts:shared, themes:relatedThemes, strong:shared.length>=2||(shared.length===1&&weight>=2)||(shared.length&&relatedThemes.length>0)||(relatedThemes.length>=1&&relatedThemes.some(k=>Math.min(a.themes.get(k),b.themes.get(k))>=3))};
}
function search(query,notes,edges=[]){
 const q=toks(query);if(!q.length)return notes.map(n=>({id:n.id,score:1,reason:''}));
 const normalized=String(query).toLocaleLowerCase('ru').trim(), qp=profile({title:query});const scores=new Map();
 for(const n of notes){const p=profile(n), text=(String(n.title)+' '+String(n.body)+' '+String(n.folder||'')).toLocaleLowerCase('ru'),name=String(n.title).toLocaleLowerCase('ru');
  const hits=q.filter(w=>text.includes(w)).length, sem=related(qp,p);let score=(name.includes(normalized)?45:0)+(text.includes(normalized)?20:0)+hits*5+sem.score*3;
  if(!hits&&!sem.strong&&sem.concepts.length===0)score=0;
  if(score)scores.set(n.id,{id:n.id,score,reason:hits?'Совпадение текста':sem.concepts.length?'Смысл: '+sem.concepts.slice(0,2).join(', '):'Тема: '+sem.themes.slice(0,2).join(', ')});
 }
 const neural=root.BedrockNeural?.search(query,notes)||[];
 for(const item of neural){const prev=scores.get(item.id);if(!prev)scores.set(item.id,item);else scores.set(item.id,{...prev,score:prev.score+item.score*.5,reason:prev.reason+' · '+item.reason})}
 const seed=new Map(scores);
 for(const e of edges){for(const [a,b] of [[e.a,e.b],[e.b,e.a]])if(seed.has(a)&&seed.get(a).score>=15&&!seed.has(b)){const score=Math.min(12,seed.get(a).score*.2);if(!scores.has(b)||scores.get(b).score<score)scores.set(b,{id:b,score,reason:'Связанные заметки'});}}
 return [...scores.values()].sort((a,b)=>b.score-a.score);
}
const api={profile,category,related,search};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BedrockSemantic=api;
})(typeof globalThis==='object'?globalThis:this);
