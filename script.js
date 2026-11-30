const PRODUCT_STORAGE_KEY = "senegal-importados-products";
const WHATSAPP_STORAGE_KEY = "senegal-importados-whatsapp";
const defaultProducts = [
  { id: 1, name: "iPhone 17 Pro", category: "tecnologia", price: 8999, badge: "Importado", description: "Tecnologia premium importada, com design sofisticado e desempenho de última geração.", image: "assets/iphone.png", featured: true },
  { id: 2, name: "Perfume Firás 100 ml", category: "beleza", price: 289, badge: "Mais vendido", description: "Eau de parfum com fragrância marcante e elegante para acompanhar você em qualquer ocasião.", image: "assets/firnas.png", featured: false },
  { id: 3, name: "Máscara Capilar Fino", category: "beleza", price: 149, badge: "Novo", description: "Máscara capilar premium para uma rotina de cuidado e tratamento dos fios.", image: "assets/fino.png", featured: false },
  { id: 4, name: "Coleção Firás + Fino", category: "combos", price: 399, badge: "Combo exclusivo", description: "Uma seleção especial com perfume Firás e máscara capilar Fino.", image: "assets/fino.png", featured: false }
];

function loadProducts() {
  const storedProducts = localStorage.getItem(PRODUCT_STORAGE_KEY);
  if (!storedProducts) return defaultProducts.map(product => ({ ...product }));
  const parsed = JSON.parse(storedProducts);
  if (!Array.isArray(parsed) || parsed.some(product =>
    !product || !Number.isInteger(product.id) || typeof product.name !== "string" ||
    typeof product.description !== "string" || typeof product.image !== "string" ||
    !Number.isFinite(product.price) || !["beleza", "tecnologia", "combos"].includes(product.category)
  )) {
    throw new Error("Os dados salvos dos produtos estão inválidos.");
  }
  return parsed;
}

let products;

let cart = [];

const productGrid = document.getElementById("productGrid");
const cartCount = document.getElementById("cartCount");
const toast = document.getElementById("toast");
let currentFilter = "todos";
let whatsappNumber = "";
const whatsappButton = document.getElementById("whatsappButton");

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function formatPrice(value) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function renderProducts(filter = "todos") {
  currentFilter = filter;
  const filtered = (filter === "todos" ? [...products] : products.filter(product => product.category === filter))
    .sort((left, right) => Number(Boolean(right.featured)) - Number(Boolean(left.featured)));
  productGrid.innerHTML = filtered.map(product => `
    <article class="product-card${product.featured ? " is-featured" : ""}">
      <div class="product-image">
        ${product.featured ? '<span class="featured-ribbon">★ Destaque</span>' : ""}
        <span class="product-badge">${escapeHtml(product.badge || "Importado")}</span>
        <button class="heart-button" aria-label="Favoritar ${escapeHtml(product.name)}">♡</button>
        <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}">
      </div>
      <div class="product-info">
        <span class="product-category">${escapeHtml(product.category)}</span>
        <h3>${escapeHtml(product.name)}</h3>
        <p class="product-description">${escapeHtml(product.description)}</p>
        <span class="product-price">${formatPrice(product.price)}</span>
        <button class="add-button" data-id="${product.id}">Adicionar ao carrinho</button>
      </div>
    </article>
  `).join("");
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function updateWhatsAppButton() {
  const configured = Boolean(whatsappNumber);
  const message = encodeURIComponent("Olá! Tenho interesse nos produtos da Senegal Importados.");
  whatsappButton.href = configured ? `https://wa.me/${whatsappNumber}?text=${message}` : "#";
  whatsappButton.title = configured ? "Fale conosco pelo WhatsApp" : "Configure o WhatsApp pelo painel administrativo";
  whatsappButton.setAttribute("aria-label", whatsappButton.title);
  whatsappButton.dataset.configured = String(configured);
}

try {
  const savedNumber = localStorage.getItem(WHATSAPP_STORAGE_KEY);
  if (savedNumber) {
    if (!/^55\d{10,11}$/.test(savedNumber)) throw new Error("O número de WhatsApp salvo é inválido.");
    whatsappNumber = savedNumber;
    document.getElementById("whatsappNumber").value = savedNumber;
  }
} catch (error) {
  showToast(`Não foi possível carregar o WhatsApp: ${error.message}`);
}
updateWhatsAppButton();

whatsappButton.addEventListener("click", event => {
  if (!whatsappNumber) {
    event.preventDefault();
    showToast("Configure o número do WhatsApp no painel admin");
  }
});

function updateCart() {
  cartCount.textContent = cart.length;
  const cartItems = document.getElementById("cartItems");
  if (!cart.length) {
    cartItems.innerHTML = '<p class="empty-cart">Seu carrinho está vazio.</p>';
    return;
  }
  const total = cart.reduce((sum, item) => sum + item.price, 0);
  cartItems.innerHTML = cart.map((item, index) => `
    <div class="cart-item">
      <div><strong>${item.name}</strong><small>${formatPrice(item.price)}</small></div>
      <button data-remove="${index}" aria-label="Remover ${item.name}">×</button>
    </div>
  `).join("") + `<div class="cart-total"><strong>Total</strong><strong>${formatPrice(total)}</strong></div>`;
}

try {
  products = loadProducts();
} catch (error) {
  products = defaultProducts.map(product => ({ ...product }));
  showToast(`Não foi possível carregar os produtos: ${error.message}`);
}

renderProducts();

document.getElementById("filters").addEventListener("click", event => {
  if (!event.target.matches("button")) return;
  document.querySelectorAll("#filters button").forEach(button => button.classList.remove("active"));
  event.target.classList.add("active");
  renderProducts(event.target.dataset.filter);
});

productGrid.addEventListener("click", event => {
  const addButton = event.target.closest(".add-button");
  const heartButton = event.target.closest(".heart-button");
  if (addButton) {
    const product = products.find(item => item.id === Number(addButton.dataset.id));
    cart.push(product);
    updateCart();
    showToast(`${product.name} foi adicionado`);
  }
  if (heartButton) {
    heartButton.classList.toggle("active");
    heartButton.textContent = heartButton.classList.contains("active") ? "♥" : "♡";
  }
});

const adminModal = document.getElementById("adminModal");
const adminCard = document.getElementById("adminCard");
const loginSection = document.getElementById("loginSection");
const adminWorkspace = document.getElementById("adminWorkspace");
const adminProductList = document.getElementById("adminProductList");
const productForm = document.getElementById("productForm");
let adminAuthenticated = false;
let editingProductId = null;
let editorImage = "";

function openAdmin() {
  adminModal.classList.add("open");
  adminModal.setAttribute("aria-hidden", "false");
  if (adminAuthenticated) showAdminWorkspace();
  else showLogin();
}

function showLogin() {
  adminCard.classList.remove("admin-mode");
  loginSection.hidden = false;
  adminWorkspace.hidden = true;
  document.getElementById("loginMessage").textContent = "";
}

function showAdminWorkspace() {
  adminCard.classList.add("admin-mode");
  loginSection.hidden = true;
  adminWorkspace.hidden = false;
  renderAdminProducts();
  resetProductEditor();
}

function closeAdmin() {
  adminModal.classList.remove("open");
  adminModal.setAttribute("aria-hidden", "true");
}

function persistProducts(nextProducts) {
  try {
    localStorage.setItem(PRODUCT_STORAGE_KEY, JSON.stringify(nextProducts));
    products = nextProducts;
    return true;
  } catch (error) {
    const message = error && error.name === "QuotaExceededError"
      ? "O armazenamento do navegador está cheio. Use uma foto menor."
      : `Não foi possível salvar os produtos: ${error.message}`;
    showToast(message);
    return false;
  }
}

function renderAdminProducts() {
  document.getElementById("adminProductCount").textContent = `(${products.length})`;
  if (!products.length) {
    adminProductList.innerHTML = '<p class="admin-empty">Ainda não há produtos. Cadastre o primeiro ao lado.</p>';
    return;
  }
  adminProductList.innerHTML = products.map(product => `
    <article class="admin-product-row">
      <img src="${escapeHtml(product.image)}" alt="">
      <div class="admin-product-details">
        <strong>${escapeHtml(product.name)}</strong>
        <small>${escapeHtml(product.category)} · ${formatPrice(product.price)}</small>
        ${product.featured ? '<span class="admin-featured-label">★ Em destaque</span>' : ""}
      </div>
      <div class="admin-product-actions">
        <button type="button" class="feature-toggle${product.featured ? " selected" : ""}" data-feature="${product.id}" aria-label="${product.featured ? "Remover destaque" : "Destacar produto"}">${product.featured ? "★" : "☆"}</button>
        <button type="button" data-edit="${product.id}" aria-label="Editar ${escapeHtml(product.name)}">Editar</button>
        <button type="button" data-delete="${product.id}" aria-label="Excluir ${escapeHtml(product.name)}">Excluir</button>
      </div>
    </article>
  `).join("");
}

function setEditorMessage(message, isError = true) {
  const element = document.getElementById("productFormMessage");
  element.textContent = message;
  element.classList.toggle("error", Boolean(message) && isError);
  element.classList.toggle("success", Boolean(message) && !isError);
}

function resetProductEditor() {
  editingProductId = null;
  editorImage = "";
  productForm.reset();
  document.getElementById("productFormTitle").textContent = "Novo produto";
  document.getElementById("imagePreview").innerHTML = "<span>Prévia da foto</span>";
  setEditorMessage("");
}

function editProduct(product) {
  editingProductId = product.id;
  editorImage = product.image;
  document.getElementById("productFormTitle").textContent = "Editar produto";
  document.getElementById("productName").value = product.name;
  document.getElementById("productCategory").value = product.category;
  document.getElementById("productPrice").value = product.price;
  document.getElementById("productBadge").value = product.badge || "";
  document.getElementById("productDescription").value = product.description;
  document.getElementById("productFeatured").checked = Boolean(product.featured);
  document.getElementById("productImage").value = "";
  document.getElementById("imagePreview").innerHTML = `<img src="${escapeHtml(product.image)}" alt="Prévia do produto">`;
  setEditorMessage("");
}

document.getElementById("adminButton").addEventListener("click", openAdmin);
document.getElementById("mobileAdminButton").addEventListener("click", () => {
  document.getElementById("nav").classList.remove("open");
  openAdmin();
});
document.querySelectorAll("[data-close-modal]").forEach(button => button.addEventListener("click", closeAdmin));

document.getElementById("togglePassword").addEventListener("click", () => {
  const password = document.getElementById("password");
  password.type = password.type === "password" ? "text" : "password";
});

document.getElementById("adminForm").addEventListener("submit", event => {
  event.preventDefault();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;
  const message = document.getElementById("loginMessage");
  if (username === "SenegalJF" && password === "1993JF") {
    message.style.color = "#25825b";
    message.textContent = "Acesso confirmado.";
    event.currentTarget.reset();
    setTimeout(() => {
      adminAuthenticated = true;
      showAdminWorkspace();
    }, 700);
  } else {
    message.style.color = "#d43b50";
    message.textContent = "Usuário ou senha incorretos.";
  }
});

document.getElementById("newProductButton").addEventListener("click", () => {
  resetProductEditor();
  document.getElementById("productName").focus();
});
document.getElementById("cancelProductButton").addEventListener("click", resetProductEditor);
document.getElementById("logoutButton").addEventListener("click", () => {
  adminAuthenticated = false;
  showLogin();
  closeAdmin();
});

document.getElementById("whatsappSettingsForm").addEventListener("submit", event => {
  event.preventDefault();
  const input = document.getElementById("whatsappNumber");
  let digits = input.value.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length === 10 || digits.length === 11) digits = `55${digits}`;
  if (!/^55\d{10,11}$/.test(digits)) {
    const message = document.getElementById("whatsappSettingsMessage");
    message.textContent = "Informe um número brasileiro válido com DDD e telefone.";
    message.classList.add("error");
    return;
  }
  try {
    localStorage.setItem(WHATSAPP_STORAGE_KEY, digits);
    whatsappNumber = digits;
    input.value = digits;
    updateWhatsAppButton();
    const message = document.getElementById("whatsappSettingsMessage");
    message.textContent = "Número salvo. O botão do WhatsApp já está ativo na loja.";
    message.classList.remove("error");
    showToast("WhatsApp da loja atualizado");
  } catch (error) {
    const message = document.getElementById("whatsappSettingsMessage");
    message.textContent = `Não foi possível salvar o número: ${error.message}`;
    message.classList.add("error");
  }
});

document.getElementById("clearWhatsAppNumber").addEventListener("click", () => {
  try {
    localStorage.removeItem(WHATSAPP_STORAGE_KEY);
    whatsappNumber = "";
    document.getElementById("whatsappNumber").value = "";
    updateWhatsAppButton();
    const message = document.getElementById("whatsappSettingsMessage");
    message.textContent = "Número removido. O botão ficará aguardando uma configuração.";
    message.classList.remove("error");
  } catch (error) {
    const message = document.getElementById("whatsappSettingsMessage");
    message.textContent = `Não foi possível remover o número: ${error.message}`;
    message.classList.add("error");
  }
});

adminProductList.addEventListener("click", event => {
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");
  const featureButton = event.target.closest("[data-feature]");
  if (editButton) {
    const product = products.find(item => item.id === Number(editButton.dataset.edit));
    if (product) editProduct(product);
  }
  if (deleteButton) {
    const product = products.find(item => item.id === Number(deleteButton.dataset.delete));
    if (!product || !window.confirm(`Remover "${product.name}" da loja?`)) return;
    const nextProducts = products.filter(item => item.id !== product.id);
    if (persistProducts(nextProducts)) {
      renderAdminProducts();
      renderProducts(currentFilter);
      resetProductEditor();
      showToast("Produto removido da loja");
    }
  }
  if (featureButton) {
    const productId = Number(featureButton.dataset.feature);
    const nextProducts = products.map(item => item.id === productId ? { ...item, featured: !item.featured } : item);
    if (persistProducts(nextProducts)) {
      renderAdminProducts();
      renderProducts(currentFilter);
      showToast("Destaque do produto atualizado");
    }
  }
});

document.getElementById("productImage").addEventListener("change", event => {
  const file = event.target.files[0];
  if (!file) return;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    event.target.value = "";
    setEditorMessage("Escolha uma imagem JPG, PNG ou WEBP.");
    return;
  }
  if (file.size > 1000000) {
    event.target.value = "";
    setEditorMessage("A foto precisa ter até 1 MB para caber no armazenamento do navegador.");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result !== "string") {
      setEditorMessage("Não foi possível ler esta foto.");
      return;
    }
    editorImage = reader.result;
    document.getElementById("imagePreview").innerHTML = `<img src="${escapeHtml(editorImage)}" alt="Prévia do produto">`;
    setEditorMessage("");
  };
  reader.onerror = () => setEditorMessage("Falha ao carregar a imagem. Tente outro arquivo.");
  reader.readAsDataURL(file);
});

productForm.addEventListener("submit", event => {
  event.preventDefault();
  const name = document.getElementById("productName").value.trim();
  const description = document.getElementById("productDescription").value.trim();
  const price = Number(document.getElementById("productPrice").value);
  const category = document.getElementById("productCategory").value;
  const image = editorImage || (editingProductId ? products.find(item => item.id === editingProductId)?.image : "");
  if (!name || !description || !Number.isFinite(price) || price <= 0 || !image) {
    setEditorMessage("Preencha nome, descrição e preço válido e selecione uma foto.");
    return;
  }
  const product = {
    id: editingProductId || Math.max(0, ...products.map(item => item.id)) + 1,
    name,
    category,
    price,
    badge: document.getElementById("productBadge").value.trim(),
    description,
    image,
    featured: document.getElementById("productFeatured").checked
  };
  const nextProducts = editingProductId
    ? products.map(item => item.id === editingProductId ? product : item)
    : [...products, product];
  if (persistProducts(nextProducts)) {
    const successMessage = editingProductId ? "Produto atualizado" : "Produto adicionado à loja";
    renderAdminProducts();
    renderProducts(currentFilter);
    resetProductEditor();
    showToast(successMessage);
  }
});

const cartModal = document.getElementById("cartModal");
document.getElementById("cartButton").addEventListener("click", () => {
  cartModal.classList.add("open");
  cartModal.setAttribute("aria-hidden", "false");
});
document.querySelectorAll("[data-close-cart]").forEach(button => button.addEventListener("click", () => {
  cartModal.classList.remove("open");
  cartModal.setAttribute("aria-hidden", "true");
}));
document.getElementById("cartItems").addEventListener("click", event => {
  const removeButton = event.target.closest("[data-remove]");
  if (!removeButton) return;
  cart.splice(Number(removeButton.dataset.remove), 1);
  updateCart();
});
document.getElementById("checkoutButton").addEventListener("click", () => {
  if (!cart.length) {
    showToast("Adicione um produto ao carrinho");
    return;
  }
  showToast("Pedido preparado para checkout");
});

document.getElementById("menuButton").addEventListener("click", () => {
  document.getElementById("nav").classList.toggle("open");
});
document.querySelectorAll("#nav a").forEach(link => link.addEventListener("click", () => {
  document.getElementById("nav").classList.remove("open");
}));

document.getElementById("searchButton").addEventListener("click", () => {
  document.getElementById("produtos").scrollIntoView({ behavior: "smooth" });
  showToast("Explore nossa curadoria");
});
document.getElementById("showcaseButton").addEventListener("click", () => {
  document.getElementById("produtos").scrollIntoView({ behavior: "smooth" });
});

const heroVisual = document.getElementById("heroVisual");
const imageShell = heroVisual.querySelector(".image-shell");
if (matchMedia("(pointer: fine)").matches) {
  heroVisual.addEventListener("mousemove", event => {
    const rect = heroVisual.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    imageShell.style.transform = `rotateY(${x * 8}deg) rotateX(${y * -8}deg) translateY(-4px)`;
  });
  heroVisual.addEventListener("mouseleave", () => {
    imageShell.style.transform = "";
  });
}
