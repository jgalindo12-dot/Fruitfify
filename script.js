/* Enhanced Fruit Scanner app script
   - uses MobileNet (tensorflow model) for simple classification
   - glass UI, thumbnail capture, localStorage "My List"
*/

/* -------------------------
   Fruit data (names => descriptions)
   tweak or extend as needed
   ------------------------- */
const fruitInfo = {
  apple: "Apples are nutritious fruits rich in fiber and vitamin C.",
  banana: "Bananas provide quick energy and are high in potassium.",
  orange: "Oranges are an excellent source of vitamin C and antioxidants.",
  mango: "Mangoes are sweet tropical fruits rich in vitamins A and C.",
  pear: "Pears are juicy, sweet, and high in dietary fiber.",
  lemon: "Lemons are tangy citrus fruits high in vitamin C.",
  lime: "Limes are small tart citrus fruits used in cooking, drinks, and marinades.",
  grape: "Grapes are small, sweet fruits eaten fresh, dried (raisins), or fermented into wine.",
  strawberry: "Strawberries are sweet red berries high in vitamin C and antioxidants.",
  blueberry: "Blueberries are rich in antioxidants and often used in baking and smoothies.",
  raspberry: "Raspberries are flavorful berries high in fiber and vitamin C.",
  blackberry: "Blackberries are dark berries with a sweet-tart taste, high in vitamins.",
  pineapple: "Pineapples are tropical, tangy-sweet fruits containing digestive enzymes.",
  papaya: "Papayas are soft tropical fruits with sweet flesh and digestive enzymes.",
  guava: "Guavas are fragrant, sweet-tart fruits rich in vitamin C and fiber.",
  jackfruit: "Jackfruit is a large tropical fruit; ripe is sweet, unripe used as a savory meat substitute.",
  durian: "Durian is a pungent tropical fruit with rich, custardy flesh prized in SE Asia.",
  lychee: "Lychees are small, aromatic fruits with sweet translucent flesh.",
  longan: "Longan (dragon eye) has translucent juicy flesh with a sweet flavor.",
  rambutan: "Rambutan is a hairy tropical fruit with sweet-sour, translucent flesh.",
  mangosteen: "Mangosteen has fragrant, sweet-tart white segments and a delicate flavor.",
  starfruit: "Starfruit (carambola) slices into star shapes with a sweet-tart taste.",
  dragonfruit: "Dragonfruit (pitaya) has mildly sweet flesh speckled with tiny seeds.",
  soursop: "Soursop (guyabano) has soft, tangy-sweet flesh used in drinks and desserts.",
  chico: "Chico (sapodilla) is a brown fruit with sweet, grainy, caramel-like flesh.",
  santol: "Santol has sweet and slightly tart flesh, often eaten fresh or made into preserves.",
  lanzones: "Lanzones are small sweet tropical fruits with translucent segments and a tangy finish.",
  pomelo: "Pomelo is the largest citrus with sweet, mild, and slightly tangy segments.",
  kumquat: "Kumquats are tiny citrus fruits eaten whole — peel is sweet, flesh is tart.",
  passionfruit: "Passionfruit has aromatic, seedy pulp with an intensely tangy flavor.",
  kiwi: "Kiwis are small fruits with bright green flesh, tiny seeds, and a sweet-tart flavor.",
  persimmon: "Persimmons are sweet, honey-flavored fruits that become soft when ripe.",
  fig: "Figs are soft fruits with sweet, jammy flesh and tiny edible seeds.",
  pomegranate: "Pomegranates contain jewel-like seeds full of sweet-tart juice and antioxidants.",
  coconut: "Coconuts provide hydrating water and rich white flesh used in many cuisines.",
  avocado: "Avocados are creamy fruits high in healthy fats, used in savory dishes.",
  tomato: "Tomatoes are technically fruits; juicy and versatile in salads, sauces, and cooking.",
  grapefruit: "Grapefruits are tart-sweet citrus fruits often eaten at breakfast.",
  cantaloupe: "Cantaloupes are sweet melons with orange flesh and a fragrant aroma.",
  honeydew: "Honeydews are sweet green-fleshed melons with a smooth texture.",
  watermelon: "Watermelons are large, refreshing fruits with juicy red or yellow flesh.",
  quince: "Quinces are aromatic, tart fruits usually cooked into jams and jellies.",
  date: "Dates are sweet dried fruits from the date palm, high in natural sugars and fiber.",
  elderberry: "Elderberries are small dark berries used in syrups and immune-support remedies.",
  gooseberry: "Gooseberries are tart, versatile berries used in jams, desserts, and sauces.",
  boysenberry: "Boysenberries are large, juicy berries with a sweet-tart flavor, related to raspberries.",
  currant: "Currants are small tart berries (red/black) used in baking and preserves.",
  acerola: "Acerola is a cherry-like fruit extremely high in vitamin C and tart-sweet flavor.",
  loquat: "Loquats are sweet-tart fruits with soft flesh, often eaten fresh or made into jam.",
  jujube: "Jujubes (red dates) are crisp then chewy fruits, eaten fresh or dried.",
  breadfruit: "Breadfruit is starchy and potato-like when cooked, a tropical staple.",
  pawpaw: "Pawpaw (papaw) has custardy texture and tropical banana-mango flavor.",
  olive: "Olives are oily fruits used for oil and as savory table snacks (usually cured).",
  cherimoya: "Cherimoya has custard-like flesh with a sweet, tropical flavor (often called custard apple).",
  sapote: "Sapote (various) are soft tropical fruits with creamy, sweet flesh.",
  pricklypear: "Prickly pear (cactus fruit) has mildly sweet, seedy pulp and vibrant color.",
  mulberry: "Mulberries are sweet, blackberry-like fruits often eaten fresh or in desserts.",
  cloudberry: "Cloudberries are rare amber berries with a sweet-tart flavor used in jams and sauces.",
  medlar: "Medlar is an unusual fruit traditionally eaten when bletted (softened), with apple-like flavor."
};

// --- DOM references
const screens = {
  welcome: document.getElementById("welcome"),
  scanner: document.getElementById("scanner"),
  result: document.getElementById("result"),
  mylist: document.getElementById("mylist")
};
const startBtn = document.getElementById("start-btn");
const mylistBtn = document.getElementById("mylist-btn");
const mylistCount = document.getElementById("mylist-count");

const videoEl = document.getElementById("camera");
const backWelcome = document.getElementById("back-welcome");

const resultName = document.getElementById("fruit-name");
const resultDesc = document.getElementById("fruit-desc");
const resultThumb = document.getElementById("result-thumb");
const addListBtn = document.getElementById("add-list");
const okBtn = document.getElementById("ok-btn");

const itemsContainer = document.getElementById("items");
const emptyNote = document.getElementById("empty-note");
const closeList = document.getElementById("close-list");
const clearListBtn = document.getElementById("clear-list");

const thumbCanvas = document.getElementById("thumbCanvas");

/* -------------------------
   App state
   ------------------------- */
let model = null;
let scanInterval = null;
let stream = null;
let lastDetected = null; // avoid rapid duplicates

/* -------------------------
   Utilities
   ------------------------- */
function showScreen(key) {
  Object.values(screens).forEach(s => s.classList.remove("active"));
  screens[key].classList.add("active");
}

function sleep(ms){ return new Promise(res=>setTimeout(res,ms)); }

/* -------------------------
   LocalStorage: My List
   ------------------------- */
const STORAGE_KEY = "fruit_lens_list_v1";

function loadList() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } 
  catch { return []; }
}

function saveList(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  updateListCount();
}

function updateListCount() {
  const n = loadList().length;
  mylistCount.innerText = n;
}

/* Render My List items */
function renderList() {
  const list = loadList();
  itemsContainer.innerHTML = "";
  if (!list.length) {
    emptyNote.style.display = "block";
    return;
  }
  emptyNote.style.display = "none";

  list.slice().reverse().forEach(it => {
    const wrapper = document.createElement("div");
    wrapper.className = "item";

    const img = document.createElement("img");
    img.src = it.thumb || "";
    img.alt = it.name;

    const meta = document.createElement("div");
    meta.className = "meta";
    const h4 = document.createElement("h4");
    h4.innerText = it.name;
    const p = document.createElement("p");
    p.innerText = it.desc;
    const ts = document.createElement("small");
    ts.style.color = "#7b8a80";
    ts.innerText = new Date(it.time).toLocaleString();

    meta.appendChild(h4);
    meta.appendChild(p);
    meta.appendChild(ts);

    const removeBtn = document.createElement("button");
    removeBtn.className = "btn ghost small";
    removeBtn.innerText = "Remove";
    removeBtn.onclick = () => {
      const original = loadList();
      const filtered = original.filter(x => x.time !== it.time);
      saveList(filtered);
      renderList();
    };

    wrapper.appendChild(img);
    wrapper.appendChild(meta);
    wrapper.appendChild(removeBtn);

    itemsContainer.appendChild(wrapper);
  });
}

/* -------------------------
   Camera + Model
   ------------------------- */
async function startCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    videoEl.srcObject = stream;
    await videoEl.play();
    return true;
  } catch (err) {
    console.error("camera error", err);
    alert("Camera access was blocked or not available.");
    return false;
  }
}

function stopCamera() {
  if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
  videoEl.pause();
  videoEl.srcObject = null;
}

/* Load mobilenet */
async function loadModel() {
  if (model) return model;
  try { model = await mobilenet.load(); return model; } 
  catch (err) { console.error("model load failed", err); alert("Failed to load ML model."); }
}

function captureThumb() {
  const w = 300, h = 300;
  thumbCanvas.width = w; thumbCanvas.height = h;
  const ctx = thumbCanvas.getContext("2d");
  const vw = videoEl.videoWidth, vh = videoEl.videoHeight;
  if (!vw || !vh) return "";
  const size = Math.min(vw, vh);
  const sx = (vw - size) / 2;
  const sy = (vh - size) / 2;
  ctx.drawImage(videoEl, sx, sy, size, size, 0, 0, w, h);
  return thumbCanvas.toDataURL("image/jpeg", 0.8);
}

function mapPredictionToFruit(predClass) {
  const name = predClass.toLowerCase();
  if (name.includes("banana")) return "Banana";
  if (name.includes("apple")) return "Apple";
  if (name.includes("orange")) return "Orange";
  if (name.includes("mango")) return "Mango";
  if (name.includes("pear")) return "Pear";
  if (name.includes("lemon")) return "Lemon";
  const tokens = name.split(",")[0].split(" ");
  for (let t of tokens) { if (fruitInfo[t]) return t.charAt(0).toUpperCase()+t.slice(1); }
  return null;
}

function beginScanning() {
  scanInterval = setInterval(async () => {
    if (!model || videoEl.readyState < 2) return;
    try {
      const preds = await model.classify(videoEl);
      if (!preds || preds.length === 0) return;
      const top = preds[0].className || "";
      const fruit = mapPredictionToFruit(top);
      if (fruit && fruit !== lastDetected) {
        lastDetected = fruit;
        showResult(fruit);
        clearInterval(scanInterval);
        scanInterval = null;
      }
    } catch (err) { console.warn("classification error", err); }
  }, 1500);
}

function showResult(fruit) {
  resultName.innerText = fruit;
  const key = fruit.toLowerCase();
  resultDesc.innerText = fruitInfo[key] || "A delicious fruit.";
  const thumb = captureThumb();
  resultThumb.src = thumb || `https://via.placeholder.com/300?text=${encodeURIComponent(fruit)}`;
  resultThumb.dataset.currentThumb = thumb || "";
  showScreen("result");
}

function addCurrentToList() {
  const name = resultName.innerText;
  const desc = resultDesc.innerText;
  const thumb = resultThumb.dataset.currentThumb || resultThumb.src;
  const list = loadList();
  const item = { name, desc, thumb, time: Date.now() };
  list.push(item);
  saveList(list);
  renderList();
  alert(`${name} added to My List`);
}

/* -------------------------
   Event wiring
   ------------------------- */
startBtn.addEventListener("click", async () => {
  showScreen("scanner");
  const ok = await startCamera();
  if (!ok) { showScreen("welcome"); return; }
  await loadModel();
  await sleep(600);
  beginScanning();
});

backWelcome.addEventListener("click", () => {
  if (scanInterval) { clearInterval(scanInterval); scanInterval = null; }
  lastDetected = null;
  stopCamera();
  showScreen("welcome");
});

okBtn.addEventListener("click", () => {
  if (scanInterval) { clearInterval(scanInterval); scanInterval = null; }
  lastDetected = null;
  stopCamera();
  showScreen("welcome");
});

addListBtn.addEventListener("click", addCurrentToList);

mylistBtn.addEventListener("click", () => {
  if (scanInterval) { clearInterval(scanInterval); scanInterval = null; }
  lastDetected = null;
  stopCamera();
  updateListCount();
  renderList();
  showScreen("mylist");
});

closeList.addEventListener("click", () => { showScreen("welcome"); });

clearListBtn.addEventListener("click", () => {
  if (!confirm("Clear all saved fruits?")) return;
  saveList([]);
  renderList();
});

updateListCount();

window.addEventListener("beforeunload", () => stopCamera());

(async function init(){
  // optional model prefetch; lazy-load on start now
})();
