function showAuthTab(tab){
    document.querySelectorAll('.auth-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
    document.getElementById('loginPanel').hidden=tab!=='login';
    document.getElementById('registerPanel').hidden=tab!=='register';
  }
  document.addEventListener('DOMContentLoaded',()=>{
    document.querySelectorAll('[data-tab],[data-open]').forEach(b=>b.addEventListener('click',()=>showAuthTab(b.dataset.tab||b.dataset.open)));
    const message=document.getElementById('authMessage');
  
    document.getElementById('loginForm').addEventListener('submit',async e=>{
      e.preventDefault();
      const email=document.getElementById('loginEmail').value.trim();
      const password=document.getElementById('loginPassword').value;
      try{
        const data=await api('/auth/login',{method:'POST',body:JSON.stringify({email,password})});
        setToken(data.token);setCurrentUser(data.user);
        location.href='account.html';
      }catch(err){
        message.innerHTML='<div class="notice" style="background:#fff0e9;color:#a52d22">'+err.message+'</div>';
      }
    });
  
    document.getElementById('registerForm').addEventListener('submit',async e=>{
      e.preventDefault();
      const name=document.getElementById('regName').value.trim();
      const email=document.getElementById('regEmail').value.trim();
      const phone=document.getElementById('regPhone').value.trim();
      const password=document.getElementById('regPassword').value;
      try{
        const data=await api('/auth/register',{method:'POST',body:JSON.stringify({name,email,phone,password})});
        setToken(data.token);setCurrentUser(data.user);
        location.href='account.html';
      }catch(err){
        message.innerHTML='<div class="notice" style="background:#fff0e9;color:#a52d22">'+err.message+'</div>';
      }
    });
  });