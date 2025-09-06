let currentUser = null;
let authToken = null;
let currentStore = null;
let editingProduct = null;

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

const storeStatusText = document.getElementById('store-status-text');
const toggleStoreStatusBtn = document.getElementById('toggle-store-status');
const storeName = document.getElementById('store-name');
const storeDescription = document.getElementById('store-description');
const storeAddress = document.getElementById('store-address');
const storePhone = document.getElementById('store-phone');
const storeRating = document.getElementById('store-rating');
const storeDeliveryTime = document.getElementById('store-delivery-time');
const storeDeliveryFee = document.getElementById('store-delivery-fee');

const addProductBtn = document.getElementById('add-product-btn');
const productsList = document.getElementById('products-list');

const ordersList = document.getElementById('orders-list');

const productModal = document.getElementById('product-modal');
const productModalTitle = document.getElementById('product-modal-title');
const productForm = document.getElementById('product-form');
const closeProductModal = document.getElementById('close-product-modal');
const cancelProductBtn = document.getElementById('cancel-product-btn');

const storeModal = document.getElementById('store-modal');
const storeForm = document.getElementById('store-form');
const closeStoreModal = document.getElementById('close-store-modal');
const cancelStoreBtn = document.getElementById('cancel-store-btn');
const editStoreBtn = document.getElementById('edit-store-btn');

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
    loginError.textContent = message;
    loginError.style.display = 'block';
    setTimeout(() => {
        loginError.style.display = 'none';
    }, 5000);
}

function showRegisterError(message) {
    registerError.textContent = message;
    registerError.style.display = 'block';
    setTimeout(() => {
        registerError.style.display = 'none';
    }, 5000);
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

function switchTab(tabName) {
    tabBtns.forEach(btn => btn.classList.remove('active'));
    tabContents.forEach(content => content.classList.remove('active'));
    
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(`${tabName}-tab`).classList.add('active');
    
    if (tabName === 'store') {
        if (!currentStore) {
            displayNoStoreMessage();
        } else {
            displayStoreInfo();
        }
    } else if (tabName === 'products') {
        if (currentStore) {
            loadProducts();
        } else {
            document.getElementById('products-tab').innerHTML = `
                <div class="no-store-message">
                    <h2>Primero crea tu tienda</h2>
                    <p>Necesitas crear una tienda antes de poder agregar productos.</p>
                    <button onclick="switchTab('store')" class="create-store-btn">Ir a Mi Tienda</button>
                </div>
            `;
        }
    } else if (tabName === 'orders') {
        if (currentStore) {
            loadOrders();
        } else {
            document.getElementById('orders-tab').innerHTML = `
                <div class="no-store-message">
                    <h2>Primero crea tu tienda</h2>
                    <p>Necesitas crear una tienda antes de poder ver las órdenes.</p>
                    <button onclick="switchTab('store')" class="create-store-btn">Ir a Mi Tienda</button>
                </div>
            `;
        }
    }
}

async function loadStoreInfo() {
    try {
        console.log('Cargando información de la tienda para usuario:', currentUser);
        
        const stores = await apiRequest('/stores');
        console.log('Tiendas disponibles:', stores);
        
        const userStores = stores.filter(store => store.adminId === currentUser.id);
        console.log('Tiendas del usuario:', userStores);
        
        currentStore = userStores.length > 0 ? userStores[0] : null;
        console.log('Tienda seleccionada:', currentStore);
        
        if (!currentStore) {
            displayNoStoreMessage();
        } else {
            displayStoreInfo();
        }
        
        const activeTab = document.querySelector('.tab-btn.active');
        if (activeTab && activeTab.getAttribute('data-tab') === 'products') {
            loadProducts();
        } else if (activeTab && activeTab.getAttribute('data-tab') === 'orders') {
            loadOrders();
        }
    } catch (error) {
        console.error('Error cargando información de la tienda:', error);
        showError('Error cargando información de la tienda: ' + error.message);
    }
}

function displayNoStoreMessage() {
    const storeInfo = document.getElementById('store-info');
    storeInfo.innerHTML = `
        <div class="no-store-message">
            <h2>No tienes una tienda registrada</h2>
            <p>Como administrador, necesitas crear una tienda para comenzar a gestionar productos y órdenes.</p>
            <button id="show-create-form-btn" class="create-store-btn">Crear Mi Tienda</button>
        </div>
    `;
    
    document.getElementById('show-create-form-btn').addEventListener('click', showCreateStoreForm);
}

function showCreateStoreForm() {
    const storeInfo = document.getElementById('store-info');
    storeInfo.innerHTML = `
        <div class="create-store-form">
            <h2>Crear tu Tienda</h2>
            <p>Completa la información de tu tienda para comenzar a gestionar productos y órdenes.</p>
            
            <form id="create-store-form" class="store-form">
                <div class="form-group">
                    <label for="store-name">Nombre de la Tienda *</label>
                    <input type="text" id="store-name" name="name" required>
                </div>
                
                <div class="form-group">
                    <label for="store-description">Descripción *</label>
                    <textarea id="store-description" name="description" required></textarea>
                </div>
                
                <div class="form-group">
                    <label for="store-address">Dirección *</label>
                    <input type="text" id="store-address" name="address" required>
                </div>
                
                <div class="form-group">
                    <label for="store-phone">Teléfono *</label>
                    <input type="tel" id="store-phone" name="phone" required>
                </div>
                
                <div class="form-group">
                    <label for="store-delivery-time">Tiempo de Entrega</label>
                    <input type="text" id="store-delivery-time" name="deliveryTime" placeholder="30-45 min">
                </div>
                
                <div class="form-group">
                    <label for="store-delivery-fee">Costo de Envío</label>
                    <input type="number" id="store-delivery-fee" name="deliveryFee" placeholder="3000">
                </div>
                
                <div class="form-actions">
                    <button type="submit" class="create-btn">Crear Tienda</button>
                    <button type="button" id="cancel-create-btn" class="cancel-btn">Cancelar</button>
                </div>
            </form>
        </div>
    `;
    
    document.getElementById('create-store-form').addEventListener('submit', handleCreateStore);
    document.getElementById('cancel-create-btn').addEventListener('click', displayNoStoreMessage);
}

async function handleCreateStore(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const storeData = {
        name: formData.get('name'),
        description: formData.get('description'),
        address: formData.get('address'),
        phone: formData.get('phone'),
        deliveryTime: formData.get('deliveryTime') || '30-45 min',
        deliveryFee: parseInt(formData.get('deliveryFee')) || 3000
    };
    
    try {
        console.log('Creando tienda:', storeData);
        const newStore = await apiRequest('/stores', {
            method: 'POST',
            body: JSON.stringify(storeData)
        });
        
        console.log('Tienda creada:', newStore);
        currentStore = newStore;
        displayStoreInfo();
        showSuccessMessage('¡Tienda creada exitosamente!');
        
    } catch (error) {
        console.error('Error creando tienda:', error);
        showError('Error creando la tienda: ' + error.message);
    }
}

function displayStoreInfo() {
    if (!currentStore) return;
    
    storeStatusText.textContent = currentStore.isOpen ? 'Abierta' : 'Cerrada';
    storeStatusText.className = `status-indicator ${currentStore.isOpen ? 'status-open' : 'status-closed'}`;
    toggleStoreStatusBtn.textContent = currentStore.isOpen ? 'Cerrar Tienda' : 'Abrir Tienda';
    
    storeName.textContent = currentStore.name;
    storeDescription.textContent = currentStore.description;
    storeAddress.textContent = currentStore.address;
    storePhone.textContent = currentStore.phone;
    storeRating.textContent = currentStore.rating;
    storeDeliveryTime.textContent = currentStore.deliveryTime;
    storeDeliveryFee.textContent = formatPrice(currentStore.deliveryFee);
}

async function loadProducts() {
    try {
        if (!currentStore) {
            showError('No se encontró información de la tienda');
            return;
        }
        
        const products = await apiRequest(`/stores/${currentStore.id}/products`);
        displayProducts(products);
    } catch (error) {
        console.error('Error cargando productos:', error);
        showError('Error cargando productos');
    }
}

function displayProducts(products) {
    productsList.innerHTML = '';
    
    if (products.length === 0) {
        productsList.innerHTML = '<p>No hay productos registrados</p>';
        return;
    }
    
    products.forEach(product => {
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
        productCard.innerHTML = `
            <h4>${product.name}</h4>
            <p>${product.description}</p>
            <p><strong>Categoría:</strong> ${product.category}</p>
            <div class="product-price">${formatPrice(product.price)}</div>
            <p><strong>Estado:</strong> ${product.isAvailable ? 'Disponible' : 'No disponible'}</p>
            <div class="product-actions">
                <button class="edit-btn" onclick="editProduct(${JSON.stringify(product).replace(/"/g, '&quot;')})">
                    Editar
                </button>
                <button class="delete-btn" onclick="deleteProduct(${product.id})">
                    Eliminar
                </button>
            </div>
        `;
        productsList.appendChild(productCard);
    });
}

async function loadOrders() {
    if (!currentStore) return;
    
    try {
        const allOrders = await apiRequest('/orders/all');
        
        const storeOrders = allOrders.filter(order => order.storeId === currentStore.id);
        displayOrders(storeOrders);
    } catch (error) {
        console.error('Error cargando órdenes:', error);
        displayOrders([]);
    }
}

function displayOrders(orders) {
    ordersList.innerHTML = '';
    
    if (orders.length === 0) {
        ordersList.innerHTML = '<p>No hay órdenes</p>';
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

function openProductModal(product = null) {
    editingProduct = product;
    
    if (product) {
        productModalTitle.textContent = 'Editar Producto';
        document.getElementById('product-name').value = product.name;
        document.getElementById('product-description').value = product.description;
        document.getElementById('product-price').value = product.price;
        document.getElementById('product-category').value = product.category;
        document.getElementById('product-image').value = product.image || '';
    } else {
        productModalTitle.textContent = 'Agregar Producto';
        productForm.reset();
    }
    
    productModal.classList.remove('hidden');
}

function editProduct(product) {
    openProductModal(product);
}

async function deleteProduct(productId) {
    if (!confirm('¿Estás seguro de que quieres eliminar este producto?')) {
        return;
    }
    
    try {
        await apiRequest(`/products/${productId}`, {
            method: 'PUT',
            body: JSON.stringify({ isAvailable: false })
        });
        
        showSuccessMessage('Producto eliminado exitosamente');
        loadProducts();
    } catch (error) {
        showError(error.message);
    }
}

function openStoreModal() {
    if (!currentStore) return;
    
    document.getElementById('store-name-input').value = currentStore.name;
    document.getElementById('store-description-input').value = currentStore.description;
    document.getElementById('store-address-input').value = currentStore.address;
    document.getElementById('store-phone-input').value = currentStore.phone;
    document.getElementById('store-delivery-time-input').value = currentStore.deliveryTime;
    document.getElementById('store-delivery-fee-input').value = currentStore.deliveryFee;
    
    storeModal.classList.remove('hidden');
}

async function updateStoreInfo(storeData) {
    try {
        const updatedStore = await apiRequest(`/stores/${currentStore.id}`, {
            method: 'PUT',
            body: JSON.stringify(storeData)
        });
        
        currentStore = updatedStore;
        displayStoreInfo();
        showSuccessMessage('Información de la tienda actualizada exitosamente');
        
    } catch (error) {
        console.error('Error actualizando tienda:', error);
        showError('Error actualizando información de la tienda');
    }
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

    try {
        const response = await apiRequest('/register', {
            method: 'POST',
            body: JSON.stringify({ name, email, password, role: 'administrador' })
        });

        authToken = response.token;
        currentUser = response.user;

        if (currentUser.role !== 'administrador') {
            showRegisterError('Esta aplicación es solo para administradores');
            return;
        }

        localStorage.setItem('authToken', authToken);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));

        loginScreen.classList.add('hidden');
        mainScreen.classList.remove('hidden');
        userName.textContent = currentUser.name;
        loadStoreInfo();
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
        
        if (currentUser.role !== 'administrador') {
            showError('Esta aplicación es solo para administradores');
            return;
        }
        
        localStorage.setItem('authToken', authToken);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        
        loginScreen.classList.add('hidden');
        mainScreen.classList.remove('hidden');
        userName.textContent = currentUser.name;
        
        loadStoreInfo();
        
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
    currentStore = null;
    editingProduct = null;
    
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

toggleStoreStatusBtn.addEventListener('click', async () => {
    console.log('Botón de toggle clickeado, currentStore:', currentStore);
    
    if (!currentStore) {
        showError('No se encontró información de la tienda');
        return;
    }
    
    try {
        console.log('Enviando petición para cambiar estado de tienda:', currentStore.id);
        const updatedStore = await apiRequest(`/stores/${currentStore.id}/status`, {
            method: 'PUT',
            body: JSON.stringify({ isOpen: !currentStore.isOpen })
        });
        
        console.log('Tienda actualizada:', updatedStore);
        currentStore = updatedStore;
        displayStoreInfo();
        showSuccessMessage(`Tienda ${currentStore.isOpen ? 'abierta' : 'cerrada'} exitosamente`);
    } catch (error) {
        console.error('Error al cambiar estado de tienda:', error);
        showError(error.message);
    }
});

addProductBtn.addEventListener('click', () => {
    console.log('Botón de agregar producto clickeado, currentStore:', currentStore);
    
    if (!currentStore) {
        showError('No se encontró información de la tienda');
        return;
    }
    openProductModal();
});

closeProductModal.addEventListener('click', () => {
    productModal.classList.add('hidden');
});

cancelProductBtn.addEventListener('click', () => {
    productModal.classList.add('hidden');
});

productModal.addEventListener('click', (e) => {
    if (e.target === productModal) {
        productModal.classList.add('hidden');
    }
});

editStoreBtn.addEventListener('click', () => {
    console.log('Botón de editar tienda clickeado, currentStore:', currentStore);
    
    if (!currentStore) {
        showError('No se encontró información de la tienda');
        return;
    }
    openStoreModal();
});

closeStoreModal.addEventListener('click', () => {
    storeModal.classList.add('hidden');
});

cancelStoreBtn.addEventListener('click', () => {
    storeModal.classList.add('hidden');
});

storeModal.addEventListener('click', (e) => {
    if (e.target === storeModal) {
        storeModal.classList.add('hidden');
    }
});

productForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (!currentStore) {
        showError('No se encontró información de la tienda');
        return;
    }
    
    const productData = {
        name: document.getElementById('product-name').value,
        description: document.getElementById('product-description').value,
        price: parseInt(document.getElementById('product-price').value),
        category: document.getElementById('product-category').value,
        image: document.getElementById('product-image').value || 'https://via.placeholder.com/300x200',
        storeId: currentStore.id
    };
    
    try {
        if (editingProduct) {
            await apiRequest(`/products/${editingProduct.id}`, {
                method: 'PUT',
                body: JSON.stringify(productData)
            });
            showSuccessMessage('Producto actualizado exitosamente');
        } else {
            await apiRequest('/products', {
                method: 'POST',
                body: JSON.stringify(productData)
            });
            showSuccessMessage('Producto creado exitosamente');
        }
        
        productModal.classList.add('hidden');
        
        loadProducts();
        
    } catch (error) {
        showError(error.message);
    }
});

storeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (!currentStore) {
        showError('No se encontró información de la tienda');
        return;
    }
    
    const storeData = {
        name: document.getElementById('store-name-input').value,
        description: document.getElementById('store-description-input').value,
        address: document.getElementById('store-address-input').value,
        phone: document.getElementById('store-phone-input').value,
        deliveryTime: document.getElementById('store-delivery-time-input').value,
        deliveryFee: parseInt(document.getElementById('store-delivery-fee-input').value)
    };
    
    try {
        await updateStoreInfo(storeData);
        storeModal.classList.add('hidden');
    } catch (error) {
        showError(error.message);
    }
});

function checkAuth() {
    const savedToken = localStorage.getItem('authToken');
    const savedUser = localStorage.getItem('currentUser');
    
    if (savedToken && savedUser) {
        const user = JSON.parse(savedUser);
        if (user.role === 'administrador') {
            authToken = savedToken;
            currentUser = user;
            
            console.log('Usuario autenticado:', currentUser);
            
            loginScreen.classList.add('hidden');
            mainScreen.classList.remove('hidden');
            userName.textContent = currentUser.name;
            
            loadStoreInfo();
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM cargado, verificando elementos...');
    console.log('toggleStoreStatusBtn:', toggleStoreStatusBtn);
    console.log('addProductBtn:', addProductBtn);
    console.log('editStoreBtn:', editStoreBtn);
    
    checkAuth();
});