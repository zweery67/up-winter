const basePrice = 590;
const state = { 
  size: 25, 
  dough: 'Традиционное', 
  sauce: 'Томатный', 
  leftPizza: { id: 'margherita', name: 'Маргарита', ingredients: ['Моцарелла', 'Томаты', 'Базилик'] },
  rightPizza: { id: 'four-cheese', name: '4 Сыра', ingredients: ['Моцарелла', 'Чеддер', 'Дорблю', 'Пармезан'] }
};

const ingredientPrices = {
  'Моцарелла': 80, 'Томаты': 40, 'Базилик': 30,
  'Чеддер': 90, 'Дорблю': 110, 'Пармезан': 100,
  'Пепперони': 100, 'Грибы': 60, 'Оливки': 50,
  'Халапеньо': 45, 'Бекон': 90, 'Ананас': 55
};

const availablePizzas = [
  { id: 'margherita', name: 'Маргарита', ingredients: ['Моцарелла', 'Томаты', 'Базилик'] },
  { id: 'four-cheese', name: '4 Сыра', ingredients: ['Моцарелла', 'Чеддер', 'Дорблю', 'Пармезан'] },
  { id: 'pepperoni', name: 'Пепперони', ingredients: ['Моцарелла', 'Пепперони', 'Томаты'] },
  { id: 'meat', name: 'Мясная', ingredients: ['Моцарелла', 'Бекон', 'Пепперони', 'Грибы'] }
];

let currentScale = 1;

function calculatePrice() {
  let total = basePrice + (state.size === 30 ? 150 : state.size === 35 ? 280 : 0);
  
  const doughBtn = document.querySelector('[data-group="dough"] .choice.active');
  if (doughBtn) total += Number(doughBtn.dataset.price || 0);

  const allIngredients = new Set([...state.leftPizza.ingredients, ...state.rightPizza.ingredients]);
  
  allIngredients.forEach(ing => {
    total += ingredientPrices[ing] || 0;
  });

  return total;
}

function updateUI() {
  // 1. Меняем картинки
  const leftImg = document.getElementById('pizzaLeft');
  const rightImg = document.getElementById('pizzaRight');
  
  leftImg.src = `images/pizzas/${state.leftPizza.id}.svg`;
  rightImg.src = `images/pizzas/${state.rightPizza.id}.svg`;

  // 2. Обновляем список ингредиентов
  const allIngredients = Array.from(new Set([...state.leftPizza.ingredients, ...state.rightPizza.ingredients]));
  const list = document.getElementById('addedIngredientsList');
  
  if (allIngredients.length === 0) {
    list.innerHTML = '<li class="empty">Выбери половинки</li>';
  } else {
    list.innerHTML = allIngredients.map(name => {
      const price = ingredientPrices[name] || 0;
      return `<li><span>${name}</span><b>+${price} ₽</b></li>`;
    }).join('');
  }

  // 3. Обновляем цену
  document.getElementById('builderPrice').textContent = money(calculatePrice());
  
  // 4. Обновляем активные кнопки в панели выбора
  updatePickerButtons();
}

function updatePickerButtons() {
  document.getElementById('leftOptions').querySelectorAll('.picker-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.id === state.leftPizza.id);
  });
  document.getElementById('rightOptions').querySelectorAll('.picker-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.id === state.rightPizza.id);
  });
}

// Смена пиццы для конкретной стороны
function changePizza(side, pizzaId) {
  const selectedPizza = availablePizzas.find(p => p.id === pizzaId);
  if (!selectedPizza) return;

  if (side === 'left') {
    state.leftPizza = selectedPizza;
  } else {
    state.rightPizza = selectedPizza;
  }

  updateUI();
  
  // Небольшой эффект "нажатия"
  const imgId = side === 'left' ? 'pizzaLeft' : 'pizzaRight';
  const img = document.getElementById(imgId);
  img.style.transform = `scale(${currentScale * 0.95})`;
  setTimeout(() => { img.style.transform = `scale(${currentScale})`; }, 150);
}

document.addEventListener('DOMContentLoaded', () => {
  // 1. Рендерим кнопки внизу под пиццей
  const renderPicker = (containerId, side) => {
    const container = document.getElementById(containerId);
    container.innerHTML = availablePizzas.map(p => `
      <button class="picker-btn" data-id="${p.id}">${p.name}</button>
    `).join('');
    
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('.picker-btn');
      if (btn) changePizza(side, btn.dataset.id);
    });
  };

  renderPicker('leftOptions', 'left');
  renderPicker('rightOptions', 'right');

  // 2. Клик по самой пицце
  document.getElementById('pizzaArea').addEventListener('click', (e) => {
    // Определяем, по какой половине кликнули
    const half = e.target.closest('.pizza-half');
    if (!half) return;
    
    const side = half.dataset.side;
    const currentPizza = side === 'left' ? state.leftPizza : state.rightPizza;
    
    // Находим индекс текущей пиццы и берем следующую по кругу
    const currentIndex = availablePizzas.findIndex(p => p.id === currentPizza.id);
    const nextIndex = (currentIndex + 1) % availablePizzas.length;
    const nextPizza = availablePizzas[nextIndex];

    changePizza(side, nextPizza.id);
  });

  // 3. Обработка размера/теста
  document.querySelectorAll('[data-group]').forEach(group => {
    group.addEventListener('click', e => {
      const b = e.target.closest('.choice');
      if (!b) return;
      
      group.querySelectorAll('.choice').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      state[group.dataset.group] = b.dataset.value;
      
      if (group.dataset.group === 'size') {
        if (state.size == 30) currentScale = 1.15;
        else if (state.size == 35) currentScale = 1.3;
        else currentScale = 1;
        
        document.querySelectorAll('.pizza-half img').forEach(img => {
          img.style.transform = `scale(${currentScale})`;
        });
      }
      
      updateUI();
    });
  });

  // 4. Добавление в корзину
  document.getElementById('addCustomPizza').addEventListener('click', () => {
    const allIngredients = Array.from(new Set([...state.leftPizza.ingredients, ...state.rightPizza.ingredients]));
    const desc = `Левая: ${state.leftPizza.name}. Правая: ${state.rightPizza.name}. (${state.size} см, ${state.dough})`;

    addToCart({
      id: 'custom-pizza',
      name: 'Пицца пополам',
      desc: desc,
      price: calculatePrice(),
      image: state.leftPizza.id,
      custom: true,
      options: {
        size: state.size,
        dough: state.dough,
        left: state.leftPizza.name,
        right: state.rightPizza.name,
        ingredients: allIngredients
      },
      pizzaId: null,
    });
  });

  updateUI();
});