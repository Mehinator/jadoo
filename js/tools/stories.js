// Original interactive stories. No wish text or game input goes to storage.
import { h, pick, shuffle, sleep, fa, field, select } from '../core.js';

const action = (label, onclick) => h('button',{class:'btn',type:'button',onclick},label);
const paragraph = text => h('p',{class:'big'},text);
const stones = [
  ['آمتیست','#b177f6','خلوت','وقت کوتاهی می‌خواهی که در آن کسی از تو چیزی نخواهد.','امشب چند دقیقه گوشی را کنار بگذار و صدای محیط را بشنو.'],
  ['فیروزه','#38e1dc','گفت‌وگو','بخشی از حرفت هنوز پشت یک لبخند پنهان مانده است.','جمله‌ای را که گفتنش سخت بوده، یک بار برای خودت بنویس.'],
  ['کهربا','#ffb347','دلگرمی','چیزی که برای تو عادی شده، شاید آرزوی سال پیشت بوده باشد.','سه لحظهٔ ساده را که ارزش تکرار دارند یادداشت کن.'],
  ['یشم','#6ee999','رشد','از کاری که به‌آرامی پیش می‌رود دل‌سرد شده‌ای. ریشه‌ها دور از چشم قد می‌کشند.','به کوچک‌ترین بخش یک کار نیمه‌تمام ده دقیقه وقت بده.'],
  ['کوارتز صورتی','#ff95bc','مهربانی','از خودت انتظار داری حرف نگفتهٔ همه را بفهمی. تو هم حق داری بپرسی.','برای کسی که دوستش داری از یک خاطرهٔ مشترک بگو.'],
  ['لاجورد','#689bff','کنجکاوی','دلت می‌خواهد راه دیگری هم برای رسیدن به مقصدت پیدا کنی.','این بار از کسی که نگاه متفاوتی دارد بخواه راهش را برایت تعریف کند.']
];
const gems = {
  id:'gems',cat:'stories',title:'فال سنگ‌ها',tags:'سنگ کریستال جواهر رنگ',
  blurb:'دو سنگ انتخاب کن. اولی از حال دلت می‌گوید و دومی پیشنهادی برای امروز دارد.',
  about:'در این بازی هر رنگ را به یک حس و یک کار کوچک پیوند داده‌ایم. ترتیب انتخاب تو قصه را عوض می‌کند.',
  render(stage,ui) {
    const grid=h('div',{class:'stones'}), note=h('p',{role:'status'});
    let first=null;
    const reset=()=>{
      first=null; ui.clear(); note.textContent='اولین سنگی را که نگاهت را می‌گیرد انتخاب کن.';
      grid.replaceChildren(...shuffle(stones).map(stone=>{
        const el=h('button',{type:'button',style:'--gem:'+stone[1]},h('i'),stone[0]);
        el.onclick=()=>{
          el.disabled=true; el.classList.add('chosen');
          if (!first) {first=stone; note.textContent=`سنگ اولت ${first[0]} است. یک سنگ دیگر بردار.`;return;}
          for (const other of grid.children) other.disabled=true;
          note.textContent=`${first[0]} و ${stone[0]}`;
          const title=first[2]+' و '+stone[2];
          ui.result([h('h2',{},title),h('h3',{},first[0]+'، حال دلت'),paragraph(first[3]),h('h3',{},stone[0]+'، قدم بعدی'),h('p',{},stone[4])],
            {title:'فال سنگ‌ها · '+title,lines:[first[3],stone[4]]});
        };
        return el;
      }));
    };
    reset();stage.append(note,grid,action('انتخاب دوباره',reset));
  }
};
const letters = [
  ['یک ماه دیگر','امروز بالاخره همان صفحهٔ سفیدی را پیدا کردم که آن‌قدر از پر کردنش می‌ترسیدی. خط اولش کج بود و جملهٔ دومش را خط زده بودی. کاش می‌دیدی چقدر دوستش دارم.','یک شروع کوچک'],
  ['یک سال دیگر','هنوز فنجان لب‌پریدهٔ محبوبت را داریم. امروز کسی روبه‌رویم نشست و از روزی گفت که برای اولین بار به او فرصت دادی خودش را توضیح بدهد. از آن روز یک دوستی ماند.','یک گفت‌وگو'],
  ['پنج سال دیگر','در جیب یک پالتوی قدیمی بلیت شهری را پیدا کردم که فکر می‌کردی هیچ‌وقت نمی‌بینی. از تمام سفر، صدای بارانی که به سقف ایستگاه می‌خورد یادم مانده است.','یک سفر'],
  ['یک ماه دیگر','گلدان پشت پنجره جوانه زده است. اگر هر صبح خاک را کنار می‌زدی تا رشد ریشه‌اش را ببینی، این برگ کوچک هیچ‌وقت آفتاب را نمی‌دید.','کمی صبر'],
  ['یک سال دیگر','از آن همه عکس، تارترینشان را چاپ کردم. آن‌قدر خندیده بودیم که دستت لرزید. هنوز با دیدنش می‌خندم. ممنون که آن شب دوربین را برداشتی.','یک خاطره'],
  ['پنج سال دیگر','امروز وقت جمع کردن کتابخانه، دفتر طراحی‌ات را پیدا کردم. طرح‌های اولت را کنار کارهای امروزم گذاشتم. کاش همان وقت می‌دانستی مشق‌های ساده‌ات چه ارزشی دارند.','یک مهارت']
];
const letter = {
  id:'letter',cat:'stories',title:'نامه‌ای از آینده',tags:'نامه آینده داستان پیام',
  blurb:'یک پاکت را باز کن و بخوان که خودِ آینده‌ات از کدام لحظهٔ امروز یاد می‌کند.',
  about:'این نامه‌ها داستانک‌های خیالی جادو هستند. هر بار که پاکت‌ها را جابه‌جا می‌کنی، سه داستان از شش داستان انتخاب می‌شوند.',
  render(stage,ui) {
    const row=h('div',{class:'mail-row'});
    const reset=()=>{
      ui.clear();
      row.replaceChildren(...shuffle(letters).slice(0,3).map(([time,text,theme],i)=>{
        const b=h('button',{type:'button','aria-label':`باز کردن نامهٔ ${fa(i+1)}`},h('span',{},fa(i+1)));
        b.onclick=()=>{
          for (const other of row.children) other.disabled=true;
          b.classList.add('chosen');
          ui.result([h('h2',{},`${time}، ${theme}`),h('p',{},'سلام، خودِ امروزم!'),paragraph(text),h('p',{},'با مهر، خودت در آینده')],
            {title:'نامه‌ای از '+time,lines:[text,'با مهر، خودت در آینده']});
        };
        return b;
      }));
    };
    reset(); stage.append(row,action('جابه‌جایی پاکت‌ها',reset));
  }
};
const wishes = [
  ['دوستی و عشق','دو فانوس لحظه‌ای کنار هم می‌مانند و با هم اوج می‌گیرند.','به یاد آخرین باری بیفت که کسی به حرفت خوب گوش کرد. امروز نوبت چه کسی است که تو پای حرفش بنشینی؟'],
  ['تجربه‌ای تازه','باد فانوس را به آن سوی تپه می‌برد، جایی که هنوز ندیده‌ای.','اگر فقط یک عصر برای امتحان کردن آرزویت وقت داشتی، از کجا شروع می‌کردی؟'],
  ['آرامش','فانوس از بالای برکه می‌گذرد و تصویرش روی آب آرام می‌گیرد.','یکی از کارهایی را که لازم نیست همین امروز تمام شوند انتخاب کن. با زمان آزادش چه می‌کنی؟'],
  ['یادگیری','فانوس کمی بالا و پایین می‌رود، بعد جریان باد را پیدا می‌کند.','کدام اشتباه به تو چیزی یاد داد که با خواندن هیچ کتابی یاد نمی‌گرفتی؟']
];
const wish = {
  id:'wish',cat:'stories',title:'فانوس آرزوها',tags:'آرزو نیت فانوس شب',
  blurb:'آرزویت را در دل نگه دار، موضوعش را انتخاب کن و فانوس را به آسمان بفرست.',
  about:'این فانوس کاغذی در آسمان خیال پرواز می‌کند. با هر پرواز، قصه‌ای کوتاه و یک پرسش دربارهٔ آرزویت می‌خوانی.',
  render(stage,ui) {
    const theme=select(wishes.map(([label],i)=>[i,label]));
    const night=h('div',{class:'wish-sky','aria-hidden':'true'},h('i'));
    const send=action('پرواز فانوس',async()=>{
      ui.clear();send.disabled=theme.disabled=true;night.classList.add('flying');
      const [topic,msg,question]=wishes[+theme.value];
      const scene=pick(['اولین ستارهٔ شب که پیدا می‌شود،','کمی پیش از سپیده‌دم،','در سکوت کوچه‌های شهر،','در شبی که ماه کامل است،']);
      const story=scene+' '+msg;
      await sleep(1450);
      ui.result([h('h2',{},topic),paragraph(story),h('p',{},question)],{title:'فانوس آرزوها · '+topic,lines:[story,question]});
      night.classList.remove('flying');send.disabled=theme.disabled=false;send.textContent='پرواز دوباره';
    });
    theme.onchange=ui.clear;
    stage.append(field('آرزویت به کدام نزدیک‌تر است؟',theme),night,send);
  }
};
const fireflies = {
  id:'fireflies',cat:'stories',title:'رقص شب‌تاب‌ها',tags:'تمرکز بازی حافظه عدد',
  blurb:'ترتیب روشن شدن شب‌تاب‌ها را به خاطر بسپار و همان ترتیب را تکرار کن.',
  about:'این بازیِ حافظه را می‌توانی به‌تنهایی یا نوبتی با یک دوست بازی کنی. هر دور ترتیب تازه‌ای دارد و برای پاسخ دادن محدودیت زمانی نداری.',
  render(stage,ui) {
    const level=select([[3,'آسان · ۳ نور'],[5,'متوسط · ۵ نور'],[7,'سخت · ۷ نور']]);
    const note=h('p',{role:'status'},'وقتی آماده‌ای، نمایش را شروع کن.');
    let sequence=[],step=0;
    const cells=Array.from({length:9},(_,i)=>h('button',{type:'button',disabled:true,onclick:()=>{
      const ok=sequence[step]===i;
      if(ok) step++;
      if(ok && step<sequence.length) {note.textContent=`آفرین! ${fa(step)} از ${fa(sequence.length)} نور را پیدا کردی.`;return;}
      cells.forEach(c=>c.disabled=true);
      const title=ok?'همه را به ترتیب پیدا کردی!':`${fa(step)} نور را درست پیدا کردی.`;
      const answer=sequence.map(n=>fa(n+1)).join('، سپس ');
      note.textContent=title;
      ui.result([h('h2',{},title),h('p',{},'ترتیب روشن شدن از راست به چپ'),paragraph(answer)],
        {title:'رقص شب‌تاب‌ها',lines:[`${fa(step)} از ${fa(sequence.length)} نور را به خاطر سپردم.`]});
      play.disabled=level.disabled=false;
    }},fa(i+1)));
    const play=action('شروع نمایش',async()=>{
      ui.clear();play.disabled=level.disabled=true;step=0;
      sequence=shuffle(cells.map((_,i)=>i)).slice(0,+level.value);
      note.textContent='ترتیب نورها را به خاطر بسپار…';
      for(const i of sequence){
        if(!stage.isConnected)return;
        cells[i].classList.add('lit'); note.textContent='شمارهٔ '+fa(i+1);
        // Keep the game legible even when reduced motion disables animations.
        await new Promise(resolve=>setTimeout(resolve,950));
        cells[i].classList.remove('lit');
      }
      note.textContent='حالا نوبت توست. از اولین نور شروع کن.';
      cells.forEach(c=>c.disabled=false);cells[0].focus({preventScroll:true});play.textContent='یک دور دیگر';
    });
    stage.append(field('درجهٔ سختی',level),note,h('div',{class:'bugs'},cells),play);
  }
};
export default [gems,letter,wish,fireflies];
