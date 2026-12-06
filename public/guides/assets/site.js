const languagePicker=document.querySelector('.language-picker');
document.addEventListener('click',event=>{
 if(languagePicker?.open&&!languagePicker.contains(event.target))languagePicker.open=false;
});
languagePicker?.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&languagePicker.open){
  languagePicker.open=false;
  languagePicker.querySelector('summary').focus();
 }
});

const search=document.querySelector('#search');
if(search){
 const normalize=value=>value.toLocaleLowerCase(document.documentElement.lang).normalize('NFD').replace(/\p{M}/gu,'');
 const cards=[...document.querySelectorAll('.library .story-card')].map(card=>({card,searchText:normalize(card.dataset.search)}));
 const buttons=[...document.querySelectorAll('[data-filter]')];
 const results=document.querySelector('.results');
 const empty=document.querySelector('.empty');
 let selected='all';
 function filter(){
  const query=normalize(search.value.trim());
  let count=0;
  for(const {card,searchText} of cards){
   const visible=(selected==='all'||card.dataset.category===selected)&&searchText.includes(query);
   card.hidden=!visible;
   if(visible)count++;
  }
  results.textContent=(count===1?results.dataset.one:results.dataset.many).replace('{count}',count);
  empty.hidden=count>0;
 }
 for(const button of buttons)button.addEventListener('click',()=>{
  selected=button.dataset.filter;
  for(const candidate of buttons)candidate.setAttribute('aria-pressed',String(candidate===button));
  filter();
 });
 search.addEventListener('input',filter);
 filter();
}
