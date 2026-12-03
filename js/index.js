document.addEventListener('DOMContentLoaded',async()=>{
    const grid=document.getElementById('popularGrid');
    if(!grid)return;
    let list=[];
    try{
      const all=await api('/pizzas');
      list=all.filter(p=>['pepperoni','margherita','four-cheese'].includes(p.slug));
    }catch{ list=[]; }
    grid.innerHTML=list.map(p=>`
      <article class="card pizza-card">
        <img src="images/pizzas/${p.image}.svg" alt="${p.name}">
        <h3>${p.name}</h3><p>${p.description}</p>
        <div class="pizza-bottom">
          <span class="pizza-price">${money(p.price)}</span>
          <button class="small-add" data-add="${p.id}" aria-label="Добавить ${p.name}">+</button>
        </div>
      </article>`).join('');
    grid.addEventListener('click',e=>{
      const b=e.target.closest('[data-add]');if(!b)return;
      const p=list.find(x=>String(x.id)===b.dataset.add);
      if(!p)return;
      addToCart({id:p.slug,name:p.name,desc:p.description,price:p.price,image:p.image,pizzaId:p.id,custom:false});
    });
  });