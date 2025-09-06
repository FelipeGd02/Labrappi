let currentUser = null;
let authToken = null;
let cart = [];
let currentStore = null;

const loginScreen = document.getElementById('login-screen');
const mainScreen = document.getElementById('main-screen');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const registerSection = document.getElementById('register-section');
const registerForm = document.getElementById('register-form');
const registerError = document.getElementById('register-error');
const goRegister = document.getElementById('go-register');
const goLogin = document.getElementById('go-login');
const userName = document.getElementById('user-name');
const logoutBtn = document.getElementById('logout-btn');

const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

const storesList = document.getElementById('stores-list');

const cartItems = document.getElementById('cart-items');
const cartSummary = document.getElementById('cart-summary');
const cartSubtotal = document.getElementById('cart-subtotal');
const cartDelivery = document.getElementById('cart-delivery');
const cartTotal = document.getElementById('cart-total');
const checkoutBtn = document.getElementById('checkout-btn');

const ordersList = document.getElementById('orders-list');

const storeModal = document.getElementById('store-modal');
const storeModalTitle = document.getElementById('store-modal-title');
const storeProducts = document.getElementById('store-products');
const closeStoreModal = document.getElementById('close-store-modal');

const checkoutModal = document.getElementById('checkout-modal');
const checkoutForm = document.getElementById('checkout-form');
const checkoutItems = document.getElementById('checkout-items');
const checkoutSubtotal = document.getElementById('checkout-subtotal');
const checkoutDelivery = document.getElementById('checkout-delivery');
const checkoutTotal = document.getElementById('checkout-total');
const closeCheckoutModal = document.getElementById('close-checkout-modal');

const API_BASE = 'http://localhost:5050/api';

async function apiRequest(url, options = {}) {
    const config = {
        headers: {
            'Content-Type': 'application/json',
            ...(authToken && { 'Authorization': `Bearer ${authToken}` })
        },
        ...options
    };

    const response = await fetch(`${API_BASE}${url}`, config);
    
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Error en la petición');
    }
    
    return response.json();
}

function formatPrice(price) {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0
    }).format(price);
}

function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #dc3545;
        color: white;
        padding: 15px 20px;
        border-radius: 10px;
        z-index: 1001;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        max-width: 300px;
    `;
    errorDiv.textContent = message;
    document.body.appendChild(errorDiv);

    setTimeout(() => {
        if (document.body.contains(errorDiv)) {
            document.body.removeChild(errorDiv);
        }
    }, 5000);
}

function showRegisterError(message) {
    registerError.textContent = message;
    registerError.style.display = 'block';
    setTimeout(() => {
        registerError.style.display = 'none';
    }, 5000);
}

function switchTab(tabName) {
    tabBtns.forEach(btn => btn.classList.remove('active'));
    tabContents.forEach(content => content.classList.remove('active'));
    
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(`${tabName}-tab`).classList.add('active');
    
    if (tabName === 'stores') {
        loadStores();
    } else if (tabName === 'cart') {
        loadCart();
    } else if (tabName === 'orders') {
        loadOrders();
    }
}

async function loadStores() {
    try {
        const stores = await apiRequest('/stores');
        displayStores(stores);
    } catch (error) {
        console.error('Error cargando tiendas:', error);
        showError('Error cargando tiendas');
    }
}

function displayStores(stores) {
    storesList.innerHTML = '';
    
    if (stores.length === 0) {
        storesList.innerHTML = '<p>No hay tiendas disponibles</p>';
        return;
    }
    
    stores.forEach(store => {
        const storeCard = document.createElement('div');
        storeCard.className = 'store-card';
        storeCard.innerHTML = `
            <h3>${store.name}</h3>
            <p>${store.description}</p>
            <p><strong>Dirección:</strong> ${store.address}</p>
            <p><strong>Tiempo de entrega:</strong> ${store.deliveryTime}</p>
            <p><strong>Costo de domicilio:</strong> ${formatPrice(store.deliveryFee)}</p>
            <div class="store-rating">
                <span class="rating-stars">★</span>
                <span>${store.rating}</span>
            </div>
        `;
        
        storeCard.addEventListener('click', () => openStoreModal(store));
        storesList.appendChild(storeCard);
    });
}

async function openStoreModal(store) {
    currentStore = store;
    storeModalTitle.textContent = store.name;
    storeModal.classList.remove('hidden');
    
    try {
        const products = await apiRequest(`/stores/${store.id}/products`);
        displayProducts(products);
    } catch (error) {
        console.error('Error cargando productos:', error);
        showError('Error cargando productos');
    }
}

function displayProducts(products) {
    storeProducts.innerHTML = '';
    
    if (products.length === 0) {
        storeProducts.innerHTML = '<p>No hay productos disponibles</p>';
        return;
    }
    
    const productsGrid = document.createElement('div');
    productsGrid.className = 'products-grid';
    
    products.forEach(product => {
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
        productCard.innerHTML = `
            <h4>${product.name}</h4>
            <p>${product.description}</p>
            <div class="product-price">${formatPrice(product.price)}</div>
            <button class="add-to-cart-btn" onclick="addToCart(${JSON.stringify(product).replace(/"/g, '&quot;')})">
                Agregar al Carrito
            </button>
        `;
        productsGrid.appendChild(productCard);
    });
    
    storeProducts.appendChild(productsGrid);
}

function addToCart(product) {
    const existingItem = cart.find(item => item.id === product.id);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }
    
    updateCartDisplay();
    showSuccessMessage(`${product.name} agregado al carrito`);
}

function showSuccessMessage(message) {
    const successDiv = document.createElement('div');
    successDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #28a745;
        color: white;
        padding: 15px 20px;
        border-radius: 10px;
        z-index: 1001;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
    `;
    successDiv.textContent = message;
    document.body.appendChild(successDiv);
    
    setTimeout(() => {
        document.body.removeChild(successDiv);
    }, 3000);
}

function loadCart() {
    updateCartDisplay();
}

function updateCartDisplay() {
    cartItems.innerHTML = '';
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<p>Tu carrito está vacío</p>';
        cartSummary.classList.add('hidden');
        return;
    }
    
    cartSummary.classList.remove('hidden');
    
    cart.forEach(item => {
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        cartItem.innerHTML = `
            <div class="cart-item-info">
                <h4>${item.name}</h4>
                <p>${formatPrice(item.price)}</p>
            </div>
            <div class="cart-item-controls">
                <button class="quantity-btn" onclick="updateQuantity(${item.id}, -1)">-</button>
                <span class="quantity">${item.quantity}</span>
                <button class="quantity-btn" onclick="updateQuantity(${item.id}, 1)">+</button>
                <button class="remove-btn" onclick="removeFromCart(${item.id})">Eliminar</button>
            </div>
        `;
        cartItems.appendChild(cartItem);
    });
    
    updateCartSummary();
}

function updateQuantity(productId, change) {
    const item = cart.find(item => item.id === productId);
    if (item) {
        item.quantity += change;
        if (item.quantity <= 0) {
            removeFromCart(productId);
        } else {
            updateCartDisplay();
        }
    }
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    updateCartDisplay();
}

function updateCartSummary() {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const deliveryFee = currentStore ? currentStore.deliveryFee : 0;
    const total = subtotal + deliveryFee;
    
    cartSubtotal.textContent = formatPrice(subtotal);
    cartDelivery.textContent = formatPrice(deliveryFee);
    cartTotal.textContent = formatPrice(total);
}

async function loadOrders() {
    try {
        console.log('Cargando órdenes para usuario:', currentUser);
        const orders = await apiRequest('/orders/user');
        console.log('Órdenes obtenidas:', orders);
        displayOrders(orders);
    } catch (error) {
        console.error('Error cargando órdenes:', error);
        showError('Error cargando órdenes: ' + error.message);
    }
}

function displayOrders(orders) {
    ordersList.innerHTML = '';
    
    if (orders.length === 0) {
        ordersList.innerHTML = '<p>No tienes órdenes</p>';
        return;
    }
    
    orders.forEach(order => {
        const orderCard = document.createElement('div');
        orderCard.className = 'order-card';
        orderCard.innerHTML = `
            <div class="order-header">
                <span class="order-id">Orden #${order.id}</span>
                <span class="order-status status-${order.status}">${getStatusText(order.status)}</span>
            </div>
            <div class="order-items">
                ${order.items.map(item => `
                    <div class="order-item">
                        <span>${item.name} x${item.quantity}</span>
                        <span>${formatPrice(item.price * item.quantity)}</span>
                    </div>
                `).join('')}
            </div>
            <div class="order-total">
                Total: ${formatPrice(order.total)}
            </div>
            <p><strong>Dirección:</strong> ${order.deliveryAddress}</p>
            <p><strong>Método de pago:</strong> ${order.paymentMethod}</p>
            <p><strong>Fecha:</strong> ${new Date(order.createdAt).toLocaleString()}</p>
        `;
        ordersList.appendChild(orderCard);
    });
}

function getStatusText(status) {
    const statusMap = {
        'pendiente': 'Pendiente',
        'en_camino': 'En Camino',
        'entregado': 'Entregado'
    };
    return statusMap[status] || status;
}

goRegister.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('login-form').parentElement.querySelector('.demo-credentials').style.display = 'none';
    registerSection.classList.remove('hidden');
});

goLogin.addEventListener('click', (e) => {
    e.preventDefault();
    registerSection.classList.add('hidden');
    document.getElementById('login-form').parentElement.querySelector('.demo-credentials').style.display = '';
});

registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const address = document.getElementById('reg-address').value;
    const phone = document.getElementById('reg-phone').value;

    try {
        const response = await apiRequest('/register', {
            method: 'POST',
            body: JSON.stringify({ name, email, password, address, phone, role: 'consumidor' })
        });

        authToken = response.token;
        currentUser = response.user;

        localStorage.setItem('authToken', authToken);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));

        loginScreen.classList.add('hidden');
        mainScreen.classList.remove('hidden');
        userName.textContent = currentUser.name;
        loadStores();
    } catch (error) {
        showRegisterError(error.message);
    }
});
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    try {
        const response = await apiRequest('/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        
        authToken = response.token;
        currentUser = response.user;
        
        localStorage.setItem('authToken', authToken);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        
        loginScreen.classList.add('hidden');
        mainScreen.classList.remove('hidden');
        userName.textContent = currentUser.name;
        
        loadStores();
        
    } catch (error) {
        showError(error.message);
    }
});

logoutBtn.addEventListener('click', async () => {
    try {
        await apiRequest('/logout', { method: 'POST' });
    } catch (error) {
        console.error('Error al cerrar sesión:', error);
    }
    
    authToken = null;
    currentUser = null;
    cart = [];
    
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    
    mainScreen.classList.add('hidden');
    loginScreen.classList.remove('hidden');
    
    loginForm.reset();
});

tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const tabName = btn.getAttribute('data-tab');
        switchTab(tabName);
    });
});

closeStoreModal.addEventListener('click', () => {
    storeModal.classList.add('hidden');
});

closeCheckoutModal.addEventListener('click', () => {
    checkoutModal.classList.add('hidden');
});

storeModal.addEventListener('click', (e) => {
    if (e.target === storeModal) {
        storeModal.classList.add('hidden');
    }
});

checkoutModal.addEventListener('click', (e) => {
    if (e.target === checkoutModal) {
        checkoutModal.classList.add('hidden');
    }
});

checkoutBtn.addEventListener('click', () => {
    if (cart.length === 0) {
        showError('Tu carrito está vacío');
        return;
    }
    
    if (!currentStore) {
        showError('Selecciona una tienda primero');
        return;
    }
    
    openCheckoutModal();
});

function openCheckoutModal() {
    if (!checkoutModal) {
        console.error('checkoutModal no encontrado');
        return;
    }
    
    checkoutModal.classList.remove('hidden');
    
    if (checkoutItems) {
        checkoutItems.innerHTML = '';
        cart.forEach(item => {
            const checkoutItem = document.createElement('div');
            checkoutItem.className = 'checkout-item';
            checkoutItem.innerHTML = `
                <span>${item.name} x${item.quantity}</span>
                <span>${formatPrice(item.price * item.quantity)}</span>
            `;
            checkoutItems.appendChild(checkoutItem);
        });
    }
    
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const deliveryFee = currentStore.deliveryFee;
    const total = subtotal + deliveryFee;
    
    if (checkoutSubtotal) checkoutSubtotal.textContent = formatPrice(subtotal);
    if (checkoutDelivery) checkoutDelivery.textContent = formatPrice(deliveryFee);
    if (checkoutTotal) checkoutTotal.textContent = formatPrice(total);
    
    const deliveryAddressInput = document.getElementById('delivery-address');
    if (deliveryAddressInput && currentUser) {
        deliveryAddressInput.value = currentUser.address || '';
    }
}

checkoutForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (!currentStore) {
        showError('No se encontró información de la tienda');
        return;
    }
    
    if (cart.length === 0) {
        showError('El carrito está vacío');
        return;
    }
    
    const deliveryAddress = document.getElementById('delivery-address').value;
    const paymentMethod = document.getElementById('payment-method').value;
    
    if (!deliveryAddress || !paymentMethod) {
        showError('Por favor completa todos los campos');
        return;
    }
    
    const orderData = {
        storeId: currentStore.id,
        items: cart.map(item => ({
            productId: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity
        })),
        total: cart.reduce((sum, item) => sum + (item.price * item.quantity), 0) + currentStore.deliveryFee,
        deliveryAddress,
        paymentMethod,
        deliveryFee: currentStore.deliveryFee
    };
    
    try {
        const order = await apiRequest('/orders', {
            method: 'POST',
            body: JSON.stringify(orderData)
        });
        
        cart = [];
        updateCartDisplay();
        
        checkoutModal.classList.add('hidden');
        
        showSuccessMessage('¡Pedido realizado exitosamente!');
        
        switchTab('orders');
        
    } catch (error) {
        console.error('Error al crear pedido:', error);
        showError('Error al confirmar el pedido: ' + error.message);
    }
});

function checkAuth() {
    const savedToken = localStorage.getItem('authToken');
    const savedUser = localStorage.getItem('currentUser');
    
    if (savedToken && savedUser) {
        authToken = savedToken;
        currentUser = JSON.parse(savedUser);
        
        loginScreen.classList.add('hidden');
        mainScreen.classList.remove('hidden');
        userName.textContent = currentUser.name;
        
        loadStores();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
});