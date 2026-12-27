const shopGroups = [
  { category: "Fashion", names: ["Bhubaneswar Fashion", "Galleria Couture", "Odia Ethnic", "Street Style", "Denim House", "Silk & Cotton", "Kids Fashion", "Sneaker Street", "Bridal Boutique", "Classic Wear"], icon: "◆", color: "#9a7ab1", baseCost: 1800, income: 360 },
  { category: "Beauty", names: ["Glow Makeup", "Mirror Makeover", "Nail Studio", "Hair Lounge", "Beauty Lab", "Perfume Bar", "Skincare Studio", "Brow Studio", "Wedding Glam", "Spa & Relax"], icon: "✦", color: "#dc87a7", baseCost: 1500, income: 320 },
  { category: "Food", names: ["Dalma Food Court", "Bhubaneswar Cafe", "Pakhala Point", "Pizza Corner", "Burger Bay", "Fresh Juice Bar", "Ice Cream Studio", "Biryani House", "Chaat Bazaar", "Odisha Sweets"], icon: "♨", color: "#ef8e57", baseCost: 1400, income: 290 },
  { category: "Fun", names: ["Odisha Arcade", "VR Game Zone", "Bowling Alley", "Cinema Kiosk", "Kids Play Zone", "Claw Machine", "Air Hockey", "Table Tennis", "Photo Booth", "Prize Arcade"], icon: "✚", color: "#5d8eb6", baseCost: 2600, income: 520 },
  { category: "Lifestyle", names: ["Techno Hub", "Odia Book Store", "Sports Center", "Toy World", "Home Decor", "Jewelry Plaza", "Gift Gallery", "Watch House", "Mobile Market", "Garden & Gifts"], icon: "▦", color: "#62a573", baseCost: 2200, income: 430 },
  { category: "Essentials", names: ["Fresh Mart", "Pharmacy", "ATM Lounge", "Home Essentials", "Pet Corner", "Travel Store", "Eyewear Studio", "Luggage World", "Gift Cards", "Mall Services"], icon: "●", color: "#56a66d", baseCost: 1300, income: 270 }
];

const shops = shopGroups.flatMap((group, groupIndex) =>
  group.names.map((name, index) => ({
    id: `${group.category.toLowerCase()}-${groupIndex}-${index}`,
    name,
    category: group.category,
    icon: group.icon,
    cost: group.baseCost + index * 100,
    income: group.income + index * 25,
    rating: 0.08 + ((index + groupIndex) % 4) * 0.025,
    color: group.color
  }))
);

const state = {
  cash: 12500,
  visitors: 24,
  rating: 3.8,
  day: 1,
  selected: null,
  lots: Array(24).fill(null),
  pendingIncome: 0,
  running: true,
  category: "All",
  sound: true
};

const catalog = document.querySelector("#catalog");
const floorPlan = document.querySelector("#floorPlan");
const mallMap = document.querySelector("#mallMap");
const toast = document.querySelector("#toast");
const template = document.querySelector("#shopTemplate");

function formatCash(value) {
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

function renderCatalog() {
  catalog.innerHTML = "";
  const visibleShops = state.category === "All"
    ? shops
    : shops.filter((shop) => shop.category === state.category);

  visibleShops.forEach((shop) => {
    const card = template.content.firstElementChild.cloneNode(true);
    card.dataset.shopId = shop.id;
    card.querySelector(".shop-visual").textContent = shop.icon;
    card.querySelector(".shop-visual").style.background = shop.color;
    card.querySelector("strong").textContent = shop.name;
    card.querySelector("span").textContent = `+${formatCash(shop.income)} / day`;
    card.querySelector("b").textContent = formatCash(shop.cost);
    card.classList.toggle("locked", state.cash < shop.cost);
    card.addEventListener("click", () => selectShop(shop.id));
    catalog.appendChild(card);
  });
}

function selectShop(shopId) {
  const shop = shops.find((item) => item.id === shopId);
  if (!shop) return;
  if (state.cash < shop.cost) {
    showToast(`Need ${formatCash(shop.cost)} to build ${shop.name}`);
    return;
  }
  state.selected = state.selected === shopId ? null : shopId;
  document.querySelectorAll(".shop-card").forEach((card) => {
    card.classList.toggle("selected", card.dataset.shopId === state.selected);
  });
  document.querySelectorAll(".lot").forEach((lot) => {
    const lotIndex = Number(lot.dataset.shopIndex);
    lot.classList.toggle("valid", Boolean(state.selected) && !state.lots[lotIndex]);
  });
}

function renderLots() {
  floorPlan.innerHTML = "";
  state.lots.forEach((shopId, index) => {
    const lot = document.createElement("button");
    lot.type = "button";
    lot.className = "lot";
    lot.dataset.shopIndex = index;
    lot.setAttribute("aria-label", shopId ? "Manage shop" : "Empty shop lot");

    if (shopId) {
      const shop = shops.find((item) => item.id === shopId);
      const placed = document.createElement("div");
      placed.className = "placed-shop";
      placed.style.background = shop.color;
      placed.innerHTML = `<span class="shop-sign">${shop.icon} ${shop.name}</span><span class="shop-level">LEVEL 1</span>`;
      lot.appendChild(placed);
    }

    lot.addEventListener("click", () => placeShop(index));
    floorPlan.appendChild(lot);
  });
}

function placeShop(index) {
  if (!state.selected) {
    if (state.lots[index]) showToast("Shop selected! Use Next Day to collect income.");
    else showToast("Choose a shop from the catalog first.");
    return;
  }
  if (state.lots[index]) {
    showToast("This shop lot is already occupied");
    return;
  }
  const shop = shops.find((item) => item.id === state.selected);
  if (state.cash < shop.cost) {
    showToast("Not enough cash");
    return;
  }

  state.cash -= shop.cost;
  state.lots[index] = shop.id;
  state.visitors += 4 + Math.floor(shop.rating * 20);
  state.rating = Math.min(5, state.rating + shop.rating);
  state.pendingIncome += shop.income;
  state.selected = null;
  document.querySelectorAll(".shop-card").forEach((card) => card.classList.remove("selected"));
  document.querySelectorAll(".lot").forEach((lot) => lot.classList.remove("valid"));
  renderLots();
  renderCatalog();
  updateStats();
  showToast(`${shop.name} opened!`);
  spawnVisitors(2);
}

function nextDay() {
  const openShops = state.lots.filter(Boolean);
  const income = openShops.reduce((total, shopId) => {
    const shop = shops.find((item) => item.id === shopId);
    return total + shop.income;
  }, 0);

  const demand = openShops.length ? 2 + openShops.length : 0;
  state.cash += income;
  state.pendingIncome += income;
  state.visitors += demand;
  state.day += 1;
  state.rating = Math.min(5, state.rating + (openShops.length ? 0.015 : 0));

  document.querySelector("#dayLabel").textContent = `Day ${state.day}`;
  updateStats();
  renderCatalog();

  const eventBar = document.querySelector("#eventBar");
  const events = [
    ["✦", "A busy morning", "Shoppers are arriving throughout the mall."],
    ["★", "Promotion Day", "Great exposure brought in new visitors."],
    ["◒", "Relaxed weekend", "Families are exploring all your shops."],
    ["◆", "Sales Rush", "Your stores are having a profitable day."]
  ];
  const event = openShops.length ? events[state.day % events.length] : ["◆", "Keep Building", "Open a shop to start earning income."];
  eventBar.querySelector(".event-icon").textContent = event[0];
  eventBar.querySelector("strong").textContent = event[1];
  eventBar.querySelector("span").textContent = event[2];

  showToast(income ? `Day ${state.day}: earned ${formatCash(income)}` : `Day ${state.day}: no shops open`);
  spawnVisitors(openShops.length ? Math.min(8, openShops.length * 2) : 3);
}

function updateStats() {
  document.querySelector("#cash").textContent = formatCash(state.cash);
  document.querySelector("#visitors").textContent = state.visitors.toLocaleString("en-IN");
  document.querySelector("#rating").textContent = state.rating.toFixed(1);
  document.querySelector("#collectIncome").textContent = `Collect ${formatCash(state.pendingIncome)}`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 1800);
}

function spawnVisitors(count) {
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const visitor = document.createElement("div");
      visitor.className = "visitor";
      visitor.style.left = `${40 + Math.random() * 48}%`;
      visitor.style.bottom = "12px";
      visitor.style.setProperty("--dx", `${-120 + Math.random() * 240}px`);
      visitor.style.background = ["#5d8eb6", "#d78963", "#62a573", "#9a7ab1"][i % 4];
      mallMap.appendChild(visitor);
      setTimeout(() => visitor.remove(), 7200);
    }, i * 180);
  }
}

document.querySelector("#nextDay").addEventListener("click", nextDay);
document.querySelector("#runButton").addEventListener("click", (event) => {
  state.running = !state.running;
  event.currentTarget.classList.toggle("paused", !state.running);
  event.currentTarget.textContent = state.running ? "■ Running" : "▶ Paused";
  event.currentTarget.setAttribute("aria-label", state.running ? "Pause mall" : "Run mall");
  showToast(state.running ? "Mall running" : "Mall paused");
});

document.querySelectorAll(".category-tab").forEach((button) => {
  button.addEventListener("click", () => {
    state.category = button.dataset.category;
    document.querySelectorAll(".category-tab").forEach((tab) => tab.classList.remove("active"));
    button.classList.add("active");
    renderCatalog();
  });
});

document.querySelector("#collectIncome").addEventListener("click", () => {
  if (!state.pendingIncome) {
    showToast("Open a store to earn income");
    return;
  }
  const amount = state.pendingIncome;
  state.cash += amount;
  state.pendingIncome = 0;
  updateStats();
  showToast(`Collected ${formatCash(amount)}!`);
});
document.querySelector("#soundButton").addEventListener("click", (event) => {
  state.sound = !state.sound;
  event.currentTarget.textContent = state.sound ? "♪" : "×";
  event.currentTarget.setAttribute("aria-label", state.sound ? "Mute sound" : "Enable sound");
  showToast(state.sound ? "Sound enabled" : "Sound muted");
});

setInterval(() => {
  if (!state.running) return;
  const openShops = state.lots.filter(Boolean);
  if (!openShops.length) return;

  const liveIncome = openShops.reduce((total, shopId) => {
    const shop = shops.find((item) => item.id === shopId);
    return total + Math.max(5, Math.round(shop.income * 0.08));
  }, 0);

  state.pendingIncome += liveIncome;
  state.visitors += openShops.length;
  updateStats();
}, 12000);

renderCatalog();
renderLots();
updateStats();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

let deferredInstallPrompt = null;
const installButton = document.querySelector("#installButton");

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installButton.hidden = false;
});

installButton.addEventListener("click", async () => {
  if (!deferredInstallPrompt) {
    showToast("Use browser menu → Install app");
    return;
  }
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installButton.hidden = true;
});
