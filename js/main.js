const API = 'http://localhost:3000/api';
const PIZZARIO_KEYS = { cart:'pizzario_cart', token:'pizzario_token', user:'pizzario_user' };

function readData(key, fallback){try{return JSON.parse(localStorage.getItem(key)) ?? fallback}catch{return fallback}}
function writeData(key,value){localStorage.setItem(key,JSON.stringify(value))}

function getToken(){return localStorage.getItem(PIZZARIO_KEYS.token)}
function setToken(t){localStorage.setItem(PIZZARIO_KEYS.token,t)}
function clearAuth(){localStorage.removeItem(PIZZARIO_KEYS.token);localStorage.removeItem(PIZZARIO_KEYS.user)}

function getCurrentUser(){return readData(PIZZARIO_KEYS.user,null)}
function setCurrentUser(u){writeData(PIZZARIO_KEYS.user,u)}

function getCart(){return readData(PIZZARIO_KEYS.cart,[])}
function saveCart(cart){writeData(PIZZARIO_KEYS.cart,cart);updateCartCount()}

function money(value){return new Intl.NumberFormat('ru-RU').format(value)+' ₽'}

function updateCartCount(){const el=document.getElementById('cartCount');if(el)el.textContent=getCart().reduce((s,x)=>s+x.quantity,0)}
function updateHeaderUser(){const user=getCurrentUser();const text=document.getElementById('accountText');const link=document.getElementById('accountLink');if(text&&user){text.textContent='Кабинет';link.href='account.html'}}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers||{}) };
  const token = getToken();
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch(API + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Ошибка запроса');
  return data;
}

function addToCart(product){
  const cart=getCart();
  const key=product.id+'_'+(product.custom?JSON.stringify(product.options):'');
  const found=cart.find(x=>x.key===key);
  if(found)found.quantity+=1;
  else cart.push({...product,key,quantity:1});
  saveCart(cart);
  alert('Добавлено в корзину!');
}

document.addEventListener('DOMContentLoaded',()=>{
  updateCartCount();
  updateHeaderUser();
  const toggle=document.getElementById('menuToggle');
  const nav=document.getElementById('navigation');
  if(toggle&&nav)toggle.addEventListener('click',()=>nav.classList.toggle('open'));
});