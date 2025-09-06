let currentUser = null;
let authToken = null;
let currentOrder = null;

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

const availableOrders = document.getElementById('available-orders');
const acceptedOrders = document.getElementById('accepted-orders');

const orderModal = document.getElementById('order-modal');
const orderModalTitle = document.getElementById('order-modal-title');
const closeOrderModal = document.getElementById('close-order-modal');
const orderId = document.getElementById('order-id');
const orderStatus = document.getElementById('order-status');
const orderTotal = document.getElementById('order-total');
const orderAddress = document.getElementById('order-address');
const orderPayment = document.getElementById('order-payment');
const orderDate = document.getElementById('order-date');
const orderItemsList = document.getElementById('order-items-list');
const orderActions = document.getElementById('order-actions');
const acceptOrderBtn = document.getElementById('accept-order-btn');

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
    
    if (tabName === 'available') {
        loadAvailableOrders();
    } else if (tabName === 'accepted') {
        loadAcceptedOrders();
    }
}

async function loadAvailableOrders() {
    try {
        const orders = await apiRequest('/orders/available');
        displayAvailableOrders(orders);
    } catch (error) {
        console.error('Error cargando órdenes disponibles:', error);
        showError('Error cargando órdenes disponibles');
    }
}

function displayAvailableOrders(orders) {
    availableOrders.innerHTML = '';
    
    if (orders.length === 0) {
        availableOrders.innerHTML = `
            <div class="empty-state">
                <h3>No hay órdenes disponibles</h3>
                <p>No hay órdenes pendientes en este momento</p>
            </div>
        `;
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
            <div class="order-info">
                <p><strong>Total:</strong> ${formatPrice(order.total)}</p>
                <p><strong>Dirección:</strong> ${order.deliveryAddress}</p>
                <p><strong>Método de pago:</strong> ${order.paymentMethod}</p>
                <p><strong>Fecha:</strong> ${new Date(order.createdAt).toLocaleString()}</p>
            </div>
            <div class="order-items">
                ${order.items.slice(0, 2).map(item => `
                    <div class="order-item">
                        <span>${item.name} x${item.quantity}</span>
                        <span>${formatPrice(item.price * item.quantity)}</span>
                    </div>
                `).join('')}
                ${order.items.length > 2 ? `<div class="order-item"><span>... y ${order.items.length - 2} más</span></div>` : ''}
            </div>
            <div class="order-actions">
                <button class="accept-btn" onclick="viewOrderDetails(${JSON.stringify(order).replace(/"/g, '&quot;')})">
                    Ver Detalles
                </button>
            </div>
        `;
        availableOrders.appendChild(orderCard);
    });
}

async function loadAcceptedOrders() {
    try {
        const orders = await apiRequest('/orders/delivery');
        displayAcceptedOrders(orders);
    } catch (error) {
        console.error('Error cargando órdenes aceptadas:', error);
        showError('Error cargando órdenes aceptadas');
    }
}

function displayAcceptedOrders(orders) {
    acceptedOrders.innerHTML = '';
    
    if (orders.length === 0) {
        acceptedOrders.innerHTML = `
            <div class="empty-state">
                <h3>No tienes órdenes aceptadas</h3>
                <p>Acepta órdenes disponibles para verlas aquí</p>
            </div>
        `;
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
            <div class="order-info">
                <p><strong>Total:</strong> ${formatPrice(order.total)}</p>
                <p><strong>Dirección:</strong> ${order.deliveryAddress}</p>
                <p><strong>Método de pago:</strong> ${order.paymentMethod}</p>
                <p><strong>Fecha:</strong> ${new Date(order.createdAt).toLocaleString()}</p>
            </div>
            <div class="order-items">
                ${order.items.slice(0, 2).map(item => `
                    <div class="order-item">
                        <span>${item.name} x${item.quantity}</span>
                        <span>${formatPrice(item.price * item.quantity)}</span>
                    </div>
                `).join('')}
                ${order.items.length > 2 ? `<div class="order-item"><span>... y ${order.items.length - 2} más</span></div>` : ''}
            </div>
            <div class="order-actions">
                <button class="accept-btn" onclick="viewOrderDetails(${JSON.stringify(order).replace(/"/g, '&quot;')})">
                    Ver Detalles
                </button>
                ${order.status === 'en_camino' ? `
                    <button class="complete-btn" onclick="completeOrder(${order.id})">
                        Marcar como Entregado
                    </button>
                ` : ''}
            </div>
        `;
        acceptedOrders.appendChild(orderCard);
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

function viewOrderDetails(order) {
    currentOrder = order;
    orderModalTitle.textContent = `Orden #${order.id}`;
    
    orderId.textContent = order.id;
    orderStatus.innerHTML = `<span class="status-badge ${order.status}">${getStatusText(order.status)}</span>`;
    orderTotal.textContent = formatPrice(order.total);
    orderAddress.textContent = order.deliveryAddress;
    orderPayment.textContent = order.paymentMethod;
    orderDate.textContent = new Date(order.createdAt).toLocaleString();
    
    orderItemsList.innerHTML = '';
    order.items.forEach(item => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'order-item';
        itemDiv.innerHTML = `
            <span>${item.name} x${item.quantity}</span>
            <span>${formatPrice(item.price * item.quantity)}</span>
        `;
        orderItemsList.appendChild(itemDiv);
    });
    
    orderActions.innerHTML = '';
    if (order.status === 'pendiente' && !order.deliveryId) {
        const acceptBtn = document.createElement('button');
        acceptBtn.className = 'accept-btn';
        acceptBtn.textContent = 'Aceptar Orden';
        acceptBtn.onclick = () => acceptOrder(order.id);
        orderActions.appendChild(acceptBtn);
    } else if (order.status === 'en_camino' && order.deliveryId === currentUser.id) {
        const completeBtn = document.createElement('button');
        completeBtn.className = 'complete-btn';
        completeBtn.textContent = 'Marcar como Entregado';
        completeBtn.onclick = () => completeOrder(order.id);
        orderActions.appendChild(completeBtn);
    }
    
    orderModal.classList.remove('hidden');
}

async function acceptOrder(orderId) {
    try {
        await apiRequest(`/orders/${orderId}/accept`, {
            method: 'PUT'
        });
        
        showSuccessMessage('Orden aceptada exitosamente');
        orderModal.classList.add('hidden');
        
        loadAvailableOrders();
        loadAcceptedOrders();
        
    } catch (error) {
        showError(error.message);
    }
}

async function completeOrder(orderId) {
    if (!confirm('¿Confirmas que has entregado esta orden?')) {
        return;
    }
    
    try {
        await apiRequest(`/orders/${orderId}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status: 'entregado' })
        });
        
        showSuccessMessage('Orden marcada como entregada');
        orderModal.classList.add('hidden');
        
        loadAcceptedOrders();
        
    } catch (error) {
        showError(error.message);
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
    const vehicle = document.getElementById('reg-vehicle').value;
    const license = document.getElementById('reg-license').value;

    try {
        const response = await apiRequest('/register', {
            method: 'POST',
            body: JSON.stringify({ name, email, password, vehicle, license, role: 'repartidor' })
        });

        authToken = response.token;
        currentUser = response.user;

        if (currentUser.role !== 'repartidor') {
            showRegisterError('Esta aplicación es solo para repartidores');
            return;
        }

        localStorage.setItem('authToken', authToken);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));

        loginScreen.classList.add('hidden');
        mainScreen.classList.remove('hidden');
        userName.textContent = currentUser.name;
        loadAvailableOrders();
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
        
        if (currentUser.role !== 'repartidor') {
            showError('Esta aplicación es solo para repartidores');
            return;
        }
        
        localStorage.setItem('authToken', authToken);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        
        loginScreen.classList.add('hidden');
        mainScreen.classList.remove('hidden');
        userName.textContent = currentUser.name;
        
        loadAvailableOrders();
        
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
    currentOrder = null;
    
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

closeOrderModal.addEventListener('click', () => {
    orderModal.classList.add('hidden');
});

orderModal.addEventListener('click', (e) => {
    if (e.target === orderModal) {
        orderModal.classList.add('hidden');
    }
});

function checkAuth() {
    const savedToken = localStorage.getItem('authToken');
    const savedUser = localStorage.getItem('currentUser');
    
    if (savedToken && savedUser) {
        const user = JSON.parse(savedUser);
        if (user.role === 'repartidor') {
            authToken = savedToken;
            currentUser = user;
            
            loginScreen.classList.add('hidden');
            mainScreen.classList.remove('hidden');
            userName.textContent = currentUser.name;
            
            loadAvailableOrders();
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
});