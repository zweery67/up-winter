const basePrice = 590;
const state = { 
  size: 25, 
  dough: 'Традиционное', 
  sauce: 'Томатный', 
  // Здесь храним выбранные пиццы для половинок
  leftPizza: { id: 'margherita', name: 'Маргарита', ingredients: ['Моцарелла', 'Томаты', 'Базилик'] },
  rightPizza: { id: 'four-cheese', name: '4 Сыра', ingredients: ['Моцарелла', 'Чеддер', 'Дорблю', 'Пармезан'] }
};

// Справочник ингредиентов для подсчета цены
const ingredientPrices = {
  'Моцарелла': 80, 'Томаты': 40, 'Базилик': 30,
  'Чеддер': 90, 'Дорблю': 110, 'Пармезан': 100,
  'Пепперони': 100, 'Грибы': 60, 'Оливки': 50,
  'Халапеньо': 45, 'Бекон': 90, 'Ананас': 55
};

// Доступные пиццы для левой и правой половинки
const availablePizzas = [
  { id: 'margherita', name: 'Маргарита', ingredients: ['Моцарелла', 'Томаты', 'Базилик'] },
  { id: 'four-cheese', name: '4 Сыра', ingredients: ['Моцарелла', 'Чеддер', 'Дорблю', 'Пармезан'] },
  { id: 'pepperoni', name: 'Пепперони', ingredients: ['Моцарелла', 'Пепперони', 'Томаты'] },
  { id: 'meat', name: 'Мясная', ingredients: ['Моцарелла', 'Бекон', 'Пепперони', 'Грибы'] }
];

// Текущий масштаб (для размера)
let currentScale = 1;

function calculatePrice() {
  let total = basePrice + (state.size === 30 ? 150 : state.size === 35 ? 280 : 0);
  
  // Добавляем к цене за тесто (если выбрано)
  const doughBtn = document.querySelector('[data-group="dough"] .choice.active');
  if (doughBtn) total += Number(doughBtn.dataset.price || 0);

  // Собираем все уникальные ингредиенты с двух половинок
  const allIngredients = new Set([...state.leftPizza.ingredients, ...state.rightPizza.ingredients]);
  
  // Прибавляем стоимость каждого ингредиента
  allIngredients.forEach(ing => {
    total += ingredientPrices[ing] || 0;
  });

  return total;
}

function updateUI() {
  // 1. Меняем картинки половинок
  document.getElementById('pizzaLeft').src = `images/pizzas/${state.leftPizza.id}.svg`;
  document.getElementById('pizzaRight').src = `images/pizzas/${state.rightPizza.id}.svg`;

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
}

// Функция для рендера миниатюр
function renderThumbnails(containerId, side) {
  const container = document.getElementById(containerId);
  container.innerHTML = availablePizzas.map(pizza => `
    <button class="thumbnail-btn" data-pizza-id="${pizza.id}" title="${pizza.name}">
      <img src="images/pizzas/${pizza.id}.svg" alt="${pizza.name}">
    </button>
  `).join('');

  // Обработчик кликов
  container.addEventListener('click', (e) => {
    const btn = e.target.closest('.thumbnail-btn');
    if (!btn) return;

    // Убираем активный класс со всех кнопок в этой ленте
    container.querySelectorAll('.thumbnail-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // Находим выбранную пиццу
    const selectedPizza = availablePizzas.find(p => p.id === btn.dataset.pizzaId);
    
    // Обновляем состояние
    if (side === 'left') {
      state.leftPizza = selectedPizza;
    } else {
      state.rightPizza = selectedPizza;
    }

    // Обновляем интерфейс
    updateUI();
    
    // Анимация легкого "пружинного" эффекта для картинки
    const imgId = side === 'left' ? 'pizzaLeft' : 'pizzaRight';
    const img = document.getElementById(imgId);
    img.style.transform = `scale(${currentScale * 1.05})`;
    setTimeout(() => { img.style.transform = `scale(${currentScale})`; }, 150);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  // Рендерим миниатюры для левой и правой стороны
  renderThumbnails('thumbnailsLeft', 'left');
  renderThumbnails('thumbnailsRight', 'right');

  // Делаем первые миниатюры активными по умолчанию
  document.querySelector('#thumbnailsLeft .thumbnail-btn:nth-child(1)').classList.add('active');
  document.querySelector('#thumbnailsRight .thumbnail-btn:nth-child(2)').classList.add('active');

  // Обработка кнопок размера и теста
  document.querySelectorAll('[data-group]').forEach(group => {
    group.addEventListener('click', e => {
      const b = e.target.closest('.choice');
      if (!b) return;
      
      group.querySelectorAll('.choice').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      state[group.dataset.group] = b.dataset.value;
      
      // Масштабируем картинки, если меняется размер
      if (group.dataset.group === 'size') {
        if (state.size == 30) currentScale = 1.15;
        else if (state.size == 35) currentScale = 1.3;
        else currentScale = 1;
        
        document.getElementById('pizzaLeft').style.transform = `scale(${currentScale})`;
        document.getElementById('pizzaRight').style.transform = `scale(${currentScale})`;
      }
      
      updateUI();
    });
  });

  // Добавление в корзину
  document.getElementById('addCustomPizza').addEventListener('click', () => {
    const allIngredients = Array.from(new Set([...state.leftPizza.ingredients, ...state.rightPizza.ingredients]));
    
    // Формируем описание для корзины
    const desc = `Левая: ${state.leftPizza.name}. Правая: ${state.rightPizza.name}. (${state.size} см, ${state.dough})`;

    addToCart({
      id: 'custom-pizza',
      name: 'Пицца пополам',
      desc: desc,
      price: calculatePrice(),
      image: state.leftPizza.id, // Для картинки в корзине берем левую часть (или можно создать общую)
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

  // Первичная инициализация
  updateUI();
});