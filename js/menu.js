let allProducts=[],category='all',query='',favs=new Set();

function paintFavs(){
  document.querySelectorAll('[data-fav]').forEach(btn=>{
    const id=Number(btn.dataset.fav);
    btn.classList.toggle('active',favs.has(id));
    btn.textContent=favs.has(id)?'♥':'♡';
  });
}

function renderMenu(){
  const grid=document.getElementById('menuGrid');
  const list=allProducts.filter(p=>(category==='all'||p.category===category)&&(p.name+' '+p.description).toLowerCase().includes(query));
  grid.innerHTML=list.length?list.map(p=>`
    <article class="card menu-card">
      <img src="images/pizzas/${p.image}.svg" alt="${p.name}">
      <span class="pill">${p.category==='meat'?'Мясная':p.category==='veggie'?'Овощная':'Классика'}</span>
      <button class="fav-btn" data-fav="${p.id}" title="В избранное">♡</button>
      <h3>${p.name}</h3><p>${p.description}</p>
      <div class="menu-card-foot">
        <strong>${money(p.price)}</strong>
        <button data-add="${p.id}">В корзину +</button>
      </div>
    </article>`).join(''):'<div class="empty-state">Ничего не найдено. Попробуй изменить запрос.</div>';
  paintFavs();
}

document.addEventListener('DOMContentLoaded',async()=>{
  try{ allProducts=await api('/pizzas'); }catch(err){ allProducts=[]; }
  if(getToken()){
    try{ favs=new Set((await api('/favorites')).map(Number)); }catch{}
  }
  renderMenu();

  document.getElementById('categories').addEventListener('click',e=>{
    const b=e.target.closest('[data-category]');if(!b)return;
    category=b.dataset.category;
    document.querySelectorAll('.category-btn').forEach(x=>x.classList.toggle('active',x===b));
    renderMenu();
  });
  document.getElementById('menuSearch').addEventListener('input',e=>{
    query=e.target.value.toLowerCase().trim();renderMenu();
  });
  document.getElementById('menuGrid').addEventListener('click',async e=>{
    const f=e.target.closest('[data-fav]');
    if(f){
      e.stopPropagation();
      if(!getToken()){location.href='auth.html';return}
      const id=Number(f.dataset.fav);
      try{
        if(favs.has(id)){await api('/favorites/'+id,{method:'DELETE'});favs.delete(id);}
        else{await api('/favorites/'+id,{method:'POST'});favs.add(id);}
        paintFavs();
      }catch(err){alert(err.message)}
      return;
    }
    const b=e.target.closest('[data-add]');if(!b)return;
    const p=allProducts.find(x=>String(x.id)===b.dataset.add);
    if(!p)return;
    addToCart({id:p.slug,name:p.name,desc:p.description,price:p.price,image:p.image,pizzaId:p.id,custom:false});
  });
});