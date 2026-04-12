// ============================================
// SHOP.JS - Complete E-Commerce Functionality
// Cleckhudderfax Local Traders Portal
// ============================================

// ============================================
// GLOBAL VARIABLES & STATE
// ============================================

let currentUser = null;
let currentCart = [];
let currentBrowseType = 'shop'; // 'shop' or 'category'
let currentShopId = null;
let currentCategory = null;
let selectedSlot = null;
let productsCache = {};

// API Endpoints
const API = {
    // Products
    getProducts: '../api/get_products.php',
    getProductsByShop: '../api/get_products_by_shop.php',
    getProductsByCategory: '../api/get_products_by_category.php',
    getProductDetail: '../api/get_product_detail.php',
    getTraders: '../api/get_traders.php',
    getCategories: '../api/get_categories.php',
    
    // Cart & Orders
    addToCart: '../api/add_to_cart.php',
    updateCart: '../api/update_cart.php',
    removeFromCart: '../api/remove_from_cart.php',
    getCart: '../api/get_cart.php',
    createOrder: '../api/create_order.php',
    
    // Checkout
    getCollectionSlots: '../api/get_collection_slots.php',
    checkSlotAvailability: '../api/check_slot_availability.php',
    
    // Authentication
    checkSession: '../api/auth/check_session.php',
    customerLogout: '../api/auth/customer_logout.php',
    traderLogout: '../api/auth/trader_logout.php',
    
    // Reports & Management
    getDailyOrders: '../api/get_daily_orders.php',
    getWeeklyFinance: '../api/get_weekly_finance.php',
    getMonthlySales: '../api/get_monthly_sales.php',
    manageProducts: '../api/manage_products.php'
};

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    initializeShop();
});

async function initializeShop() {
    await loadUserSession();
    await loadCartFromServer();
    updateCartCount();
    
    // Initialize page-specific functionality
    const pageType = detectPageType();
    
    switch(pageType) {
        case 'shop':
            await loadTraders();
            await loadProducts();
            break;
        case 'product-detail':
            await loadProductDetail();
            break;
        case 'cart':
            displayCart();
            break;
        case 'checkout':
            await loadCheckoutData();
            break;
        case 'trader-dashboard':
            // Trader dashboard - use dashboard.html instead
            // await loadTraderDashboard();
            break;
        case 'trader-products':
            // Trader products management - use dashboard.html
            // await loadTraderProducts();
            break;
        case 'trader-reports':
            // Trader reports - use dashboard.html
            // await loadTraderReports();
            break;
    }
}

// ============================================
// USER SESSION MANAGEMENT
// ============================================

async function loadUserSession() {
    try {
        const response = await fetch(API.checkSession);
        const session = await response.json();
        
        if (session.logged_in) {
            currentUser = session.user;
            currentUser.type = session.user_type;
            
            // Update UI for logged-in user
            updateUserInterface();
        }
        
        return currentUser;
    } catch (error) {
        console.error('Failed to load session:', error);
        return null;
    }
}

function updateUserInterface() {
    // Update login/register links to show user name
    const authLinks = document.querySelector('.auth-links');
    if (authLinks && currentUser) {
        authLinks.innerHTML = `
            <div class="user-menu">
                <span class="user-name">Welcome, ${currentUser.name || currentUser.first_name || 'User'}</span>
                <div class="user-dropdown">
                    <!-- My Account page not yet implemented -->
                    <!-- My Orders page not yet implemented -->
                    <a href="#" onclick="logout()">Logout</a>
                </div>
            </div>
        `;
    }
}

async function logout() {
    const endpoint = currentUser?.type === 'trader' ? API.traderLogout : API.customerLogout;
    
    try {
        const response = await fetch(endpoint, { method: 'POST' });
        const result = await response.json();
        
        if (result.success) {
            currentUser = null;
            localStorage.removeItem('cart');
            window.location.href = '../index.html';
        }
    } catch (error) {
        console.error('Logout failed:', error);
    }
}

// ============================================
// CART MANAGEMENT
// ============================================

async function loadCartFromServer() {
    if (currentUser) {
        try {
            const response = await fetch(API.getCart);
            const cart = await response.json();
            if (cart.success) {
                currentCart = cart.items;
                localStorage.setItem('cart', JSON.stringify(currentCart));
            }
        } catch (error) {
            console.error('Failed to load cart from server:', error);
            loadCartFromLocal();
        }
    } else {
        loadCartFromLocal();
    }
}

function loadCartFromLocal() {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
        currentCart = JSON.parse(savedCart);
    } else {
        currentCart = [];
    }
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(currentCart));
    
    // Sync with server if logged in
    if (currentUser) {
        syncCartWithServer();
    }
    
    updateCartCount();
}

async function syncCartWithServer() {
    try {
        await fetch(API.updateCart, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cart: currentCart })
        });
    } catch (error) {
        console.error('Failed to sync cart:', error);
    }
}

function addToCart(productId, productName, price, traderId, traderName, quantity = 1, minOrder = 1, maxOrder = 99) {
    // Validate quantity
    if (quantity < minOrder) {
        showNotification(`Minimum order is ${minOrder}`, 'warning');
        return false;
    }
    
    if (quantity > maxOrder) {
        showNotification(`Maximum order is ${maxOrder}`, 'warning');
        return false;
    }
    
    // Check if product already in cart
    const existingItem = currentCart.find(item => item.product_id === productId);
    
    if (existingItem) {
        const newQuantity = existingItem.quantity + quantity;
        if (newQuantity > maxOrder) {
            showNotification(`Cannot exceed maximum order of ${maxOrder}`, 'warning');
            return false;
        }
        existingItem.quantity = newQuantity;
    } else {
        currentCart.push({
            product_id: productId,
            product_name: productName,
            price: parseFloat(price),
            trader_id: traderId,
            trader_name: traderName,
            quantity: quantity,
            min_order: minOrder,
            max_order: maxOrder
        });
    }
    
    saveCart();
    showNotification(`${productName} added to cart!`, 'success');
    updateCartCount();
    
    // Animate add to cart button
    animateAddToCart();
    
    return true;
}

function updateCartQuantity(productId, newQuantity) {
    const item = currentCart.find(item => item.product_id === productId);
    
    if (item) {
        if (newQuantity <= 0) {
            removeFromCart(productId);
        } else if (newQuantity >= item.min_order && newQuantity <= item.max_order) {
            item.quantity = newQuantity;
            saveCart();
            displayCart();
        } else {
            showNotification(`Quantity must be between ${item.min_order} and ${item.max_order}`, 'warning');
        }
    }
}

function removeFromCart(productId) {
    currentCart = currentCart.filter(item => item.product_id !== productId);
    saveCart();
    
    if (document.getElementById('cartItems')) {
        displayCart();
    }
    
    updateCartCount();
    showNotification('Item removed from cart', 'info');
}

function clearCart() {
    if (confirm('Are you sure you want to clear your cart?')) {
        currentCart = [];
        saveCart();
        displayCart();
        updateCartCount();
        showNotification('Cart cleared', 'info');
    }
}

function updateCartCount() {
    const cartCountElements = document.querySelectorAll('#cartCount, .cart-count');
    const totalItems = currentCart.reduce((sum, item) => sum + item.quantity, 0);
    
    cartCountElements.forEach(el => {
        el.textContent = totalItems;
    });
}

function getCartTotal() {
    return currentCart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
}

function getCartByTrader() {
    const grouped = {};
    
    currentCart.forEach(item => {
        if (!grouped[item.trader_id]) {
            grouped[item.trader_id] = {
                trader_id: item.trader_id,
                trader_name: item.trader_name,
                items: [],
                subtotal: 0
            };
        }
        grouped[item.trader_id].items.push(item);
        grouped[item.trader_id].subtotal += item.price * item.quantity;
    });
    
    return Object.values(grouped);
}

function displayCart() {
    const cartContainer = document.getElementById('cartItems');
    const cartSummary = document.getElementById('cartSummary');
    
    if (!cartContainer) return;
    
    if (currentCart.length === 0) {
        cartContainer.innerHTML = `
            <div class="empty-cart">
                <i class="empty-cart-icon">🛒</i>
                <h3>Your cart is empty</h3>
                <p>Looks like you haven't added any items yet</p>
                <a href="shop.html" class="btn-continue-shopping">Continue Shopping</a>
            </div>
        `;
        if (cartSummary) cartSummary.style.display = 'none';
        return;
    }
    
    if (cartSummary) cartSummary.style.display = 'block';
    
    const groupedCart = getCartByTrader();
    
    cartContainer.innerHTML = `
        <div class="cart-header">
            <div class="cart-header-item">Product</div>
            <div class="cart-header-price">Price</div>
            <div class="cart-header-quantity">Quantity</div>
            <div class="cart-header-subtotal">Subtotal</div>
            <div class="cart-header-action"></div>
        </div>
        ${groupedCart.map(trader => `
            <div class="cart-trader-section">
                <div class="cart-trader-header">
                    <h3>${escapeHtml(trader.trader_name)}</h3>
                </div>
                ${trader.items.map(item => `
                    <div class="cart-item" data-product-id="${item.product_id}">
                        <div class="cart-item-info">
                            <div class="cart-item-name">${escapeHtml(item.product_name)}</div>
                        </div>
                        <div class="cart-item-price">£${item.price.toFixed(2)}</div>
                        <div class="cart-item-quantity">
                            <button onclick="updateCartQuantity(${item.product_id}, ${item.quantity - 1})" 
                                    class="qty-btn" ${item.quantity <= item.min_order ? 'disabled' : ''}>-</button>
                            <span class="quantity-display">${item.quantity}</span>
                            <button onclick="updateCartQuantity(${item.product_id}, ${item.quantity + 1})" 
                                    class="qty-btn" ${item.quantity >= item.max_order ? 'disabled' : ''}>+</button>
                        </div>
                        <div class="cart-item-subtotal">£${(item.price * item.quantity).toFixed(2)}</div>
                        <div class="cart-item-action">
                            <button onclick="removeFromCart(${item.product_id})" class="remove-btn" title="Remove">
                                🗑️
                            </button>
                        </div>
                    </div>
                `).join('')}
                <div class="trader-total">
                    Trader Total: <strong>£${trader.subtotal.toFixed(2)}</strong>
                </div>
            </div>
        `).join('')}
        <div class="cart-footer">
            <div class="cart-grand-total">
                <span>Grand Total:</span>
                <strong>£${getCartTotal().toFixed(2)}</strong>
            </div>
            <div class="cart-actions">
                <button onclick="clearCart()" class="btn-clear-cart">Clear Cart</button>
                <button onclick="proceedToCheckout()" class="btn-checkout">Proceed to Checkout</button>
            </div>
        </div>
    `;
}

function proceedToCheckout() {
    if (currentCart.length === 0) {
        showNotification('Your cart is empty!', 'warning');
        return;
    }
    
    if (!currentUser) {
        showNotification('Please login to checkout', 'warning');
        setTimeout(() => {
            window.location.href = '../pages/customer/login.html';
        }, 1500);
        return;
    }
    
    // Checkout page not yet implemented, go to cart instead
    window.location.href = '../pages/cart.html';
}

function animateAddToCart() {
    const button = event?.target;
    if (button) {
        button.classList.add('added');
        setTimeout(() => {
            button.classList.remove('added');
        }, 500);
    }
}

// ============================================
// PRODUCT BROWSING
// ============================================

async function loadTraders() {
    try {
        const response = await fetch(API.getTraders);
        const traders = await response.json();
        
        const shopsNav = document.getElementById('shopsNav');
        if (!shopsNav) return;
        
        shopsNav.innerHTML = `
            <button class="shop-btn active" data-shop-id="all">All Shops</button>
            ${traders.map(trader => `
                <button class="shop-btn" data-shop-id="${trader.TRADER_ID}">
                    ${escapeHtml(trader.TRADER_NAME)}
                </button>
            `).join('')}
        `;
        
        // Add click handlers
        document.querySelectorAll('.shop-btn').forEach(btn => {
            btn.addEventListener('click', async function() {
                document.querySelectorAll('.shop-btn').forEach(b => b.classList.remove('active'));
                this.classList.add('active');
                
                currentShopId = this.dataset.shopId === 'all' ? null : this.dataset.shopId;
                currentBrowseType = 'shop';
                await loadProducts();
            });
        });
        
    } catch (error) {
        console.error('Failed to load traders:', error);
        showNotification('Failed to load shops', 'error');
    }
}

async function loadCategories() {
    try {
        const response = await fetch(API.getCategories);
        const categories = await response.json();
        
        const categoriesNav = document.getElementById('categoriesNav');
        if (!categoriesNav) return;
        
        categoriesNav.innerHTML = `
            <button class="category-btn active" data-category="all">All Categories</button>
            ${categories.map(cat => `
                <button class="category-btn" data-category="${escapeHtml(cat.CATEGORY)}">
                    ${escapeHtml(cat.CATEGORY)}
                </button>
            `).join('')}
        `;
        
        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.addEventListener('click', async function() {
                document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
                this.classList.add('active');
                
                currentCategory = this.dataset.category === 'all' ? null : this.dataset.category;
                currentBrowseType = 'category';
                await loadProductsByCategory();
            });
        });
        
    } catch (error) {
        console.error('Failed to load categories:', error);
    }
}

async function loadProducts() {
    const productsGrid = document.getElementById('productsGrid');
    if (!productsGrid) return;
    
    productsGrid.innerHTML = '<div class="loader">Loading products...</div>';
    
    try {
        let url = API.getProducts;
        if (currentShopId) {
            url = `${API.getProductsByShop}?trader_id=${currentShopId}`;
        }
        
        const response = await fetch(url);
        const products = await response.json();
        
        displayProducts(products);
        
    } catch (error) {
        console.error('Failed to load products:', error);
        productsGrid.innerHTML = '<div class="error-message">Failed to load products. Please try again.</div>';
    }
}

async function loadProductsByCategory() {
    const productsGrid = document.getElementById('productsGrid');
    if (!productsGrid) return;
    
    productsGrid.innerHTML = '<div class="loader">Loading products...</div>';
    
    try {
        let url = API.getProducts;
        if (currentCategory) {
            url = `${API.getProductsByCategory}?category=${encodeURIComponent(currentCategory)}`;
        }
        
        const response = await fetch(url);
        const products = await response.json();
        
        displayProducts(products);
        
    } catch (error) {
        console.error('Failed to load products:', error);
        productsGrid.innerHTML = '<div class="error-message">Failed to load products. Please try again.</div>';
    }
}

function displayProducts(products) {
    const productsGrid = document.getElementById('productsGrid');
    
    if (!products || products.length === 0) {
        productsGrid.innerHTML = `
            <div class="no-products">
                <p>No products found in this category.</p>
            </div>
        `;
        return;
    }
    
    productsGrid.innerHTML = products.map(product => `
        <div class="product-card" data-product-id="${product.PRODUCT_ID}">
            <div class="product-image">
                <img src="${product.IMAGE_URL || '../assets/images/placeholder.jpg'}" 
                     alt="${escapeHtml(product.PRODUCT_NAME)}"
                     onerror="this.src='../assets/images/placeholder.jpg'">
                ${product.STOCK_AVAILABLE <= 0 ? '<div class="out-of-stock">Out of Stock</div>' : ''}
            </div>
            <div class="product-info">
                <h3 class="product-name">
                    <!-- Product detail page not yet implemented -->
                    <span>
                        ${escapeHtml(product.PRODUCT_NAME)}
                    </span>
                </h3>
                <div class="trader-name">
                    <i class="store-icon">🏪</i> ${escapeHtml(product.TRADER_NAME)}
                </div>
                <p class="product-description">${escapeHtml(product.DESCRIPTION || '').substring(0, 100)}${product.DESCRIPTION?.length > 100 ? '...' : ''}</p>
                <div class="product-price-section">
                    <div class="price">£${parseFloat(product.PRICE).toFixed(2)}</div>
                    ${product.QUANTITY_PER_ITEM ? `<div class="unit">${escapeHtml(product.QUANTITY_PER_ITEM)}</div>` : ''}
                </div>
                ${product.ALLERGY_INFO ? `<div class="allergy-info">⚠️ ${escapeHtml(product.ALLERGY_INFO)}</div>` : ''}
                <div class="product-actions">
                    <input type="number" 
                           id="qty-${product.PRODUCT_ID}" 
                           class="qty-input" 
                           min="${product.MIN_ORDER || 1}" 
                           max="${product.MAX_ORDER || 99}" 
                           value="${product.MIN_ORDER || 1}"
                           ${product.STOCK_AVAILABLE <= 0 ? 'disabled' : ''}>
                    <button onclick="addToCart(
                        ${product.PRODUCT_ID}, 
                        '${escapeHtml(product.PRODUCT_NAME).replace(/'/g, "\\'")}', 
                        ${product.PRICE}, 
                        ${product.TRADER_ID}, 
                        '${escapeHtml(product.TRADER_NAME).replace(/'/g, "\\'")}',
                        parseInt(document.getElementById('qty-${product.PRODUCT_ID}').value),
                        ${product.MIN_ORDER || 1},
                        ${product.MAX_ORDER || 99}
                    )" 
                    class="btn-add-to-cart"
                    ${product.STOCK_AVAILABLE <= 0 ? 'disabled' : ''}>
                        ${product.STOCK_AVAILABLE <= 0 ? 'Out of Stock' : 'Add to Cart'}
                    </button>
                </div>
                ${product.STOCK_AVAILABLE > 0 && product.STOCK_AVAILABLE < 10 ? 
                    `<div class="low-stock">Only ${product.STOCK_AVAILABLE} left!</div>` : ''}
            </div>
        </div>
    `).join('');
}

async function loadProductDetail() {
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');
    
    if (!productId) {
        window.location.href = '../pages/shop.html';
        return;
    }
    
    try {
        const response = await fetch(`${API.getProductDetail}?id=${productId}`);
        const product = await response.json();
        
        if (product.error) {
            showNotification('Product not found', 'error');
            setTimeout(() => window.location.href = '../pages/shop.html', 2000);
            return;
        }
        
        displayProductDetail(product);
        
    } catch (error) {
        console.error('Failed to load product:', error);
        showNotification('Failed to load product details', 'error');
    }
}

function displayProductDetail(product) {
    const container = document.getElementById('productDetail');
    if (!container) return;
    
    document.title = `${product.PRODUCT_NAME} - Cleckhudderfax Traders`;
    
    container.innerHTML = `
        <div class="product-detail-container">
            <div class="product-detail-image">
                <img src="${product.IMAGE_URL || '../assets/images/placeholder.jpg'}" 
                     alt="${escapeHtml(product.PRODUCT_NAME)}">
            </div>
            <div class="product-detail-info">
                <div class="trader-badge">
                    <!-- By-shop page not yet implemented -->
                    <span>${escapeHtml(product.TRADER_NAME)}</span>
                </div>
                <h1>${escapeHtml(product.PRODUCT_NAME)}</h1>
                <div class="product-detail-price">
                    £${parseFloat(product.PRICE).toFixed(2)}
                    ${product.QUANTITY_PER_ITEM ? `<span class="unit">per ${escapeHtml(product.QUANTITY_PER_ITEM)}</span>` : ''}
                </div>
                <div class="product-detail-description">
                    <h3>Description</h3>
                    <p>${escapeHtml(product.DESCRIPTION || 'No description available.')}</p>
                </div>
                ${product.ALLERGY_INFO ? `
                    <div class="product-allergy">
                        <h3>Allergy Information</h3>
                        <p>⚠️ ${escapeHtml(product.ALLERGY_INFO)}</p>
                    </div>
                ` : ''}
                <div class="product-order-info">
                    <div class="info-row">
                        <span>Minimum Order:</span>
                        <strong>${product.MIN_ORDER || 1}</strong>
                    </div>
                    <div class="info-row">
                        <span>Maximum Order:</span>
                        <strong>${product.MAX_ORDER || 99}</strong>
                    </div>
                    <div class="info-row">
                        <span>Stock Available:</span>
                        <strong class="${product.STOCK_AVAILABLE <= 0 ? 'out-of-stock-text' : ''}">
                            ${product.STOCK_AVAILABLE <= 0 ? 'Out of Stock' : `${product.STOCK_AVAILABLE} units`}
                        </strong>
                    </div>
                </div>
                <div class="product-detail-actions">
                    <input type="number" 
                           id="detail-qty" 
                           class="qty-input-large" 
                           min="${product.MIN_ORDER || 1}" 
                           max="${Math.min(product.MAX_ORDER || 99, product.STOCK_AVAILABLE)}" 
                           value="${product.MIN_ORDER || 1}"
                           ${product.STOCK_AVAILABLE <= 0 ? 'disabled' : ''}>
                    <button onclick="addToCart(
                        ${product.PRODUCT_ID}, 
                        '${escapeHtml(product.PRODUCT_NAME).replace(/'/g, "\\'")}', 
                        ${product.PRICE}, 
                        ${product.TRADER_ID}, 
                        '${escapeHtml(product.TRADER_NAME).replace(/'/g, "\\'")}',
                        parseInt(document.getElementById('detail-qty').value),
                        ${product.MIN_ORDER || 1},
                        ${product.MAX_ORDER || 99}
                    )" 
                    class="btn-add-to-cart-large"
                    ${product.STOCK_AVAILABLE <= 0 ? 'disabled' : ''}>
                        ${product.STOCK_AVAILABLE <= 0 ? 'Out of Stock' : 'Add to Cart'}
                    </button>
                </div>
            </div>
        </div>
    `;
}

// ============================================
// CHECKOUT FUNCTIONALITY
// ============================================

async function loadCheckoutData() {
    await loadCollectionSlots();
    displayCheckoutSummary();
}

async function loadCollectionSlots() {
    const slotsContainer = document.getElementById('slotsContainer');
    if (!slotsContainer) return;
    
    slotsContainer.innerHTML = '<div class="loader">Loading available slots...</div>';
    
    try {
        const response = await fetch(API.getCollectionSlots);
        const slots = await response.json();
        
        if (slots.error) {
            slotsContainer.innerHTML = `<div class="error">${slots.error}</div>`;
            return;
        }
        
        if (slots.length === 0) {
            slotsContainer.innerHTML = '<div class="no-slots">No collection slots available. Please check back later.</div>';
            return;
        }
        
        // Group slots by day
        const grouped = {};
        slots.forEach(slot => {
            if (!grouped[slot.SLOT_DAY]) grouped[slot.SLOT_DAY] = [];
            grouped[slot.SLOT_DAY].push(slot);
        });
        
        let html = '';
        for (const [day, daySlots] of Object.entries(grouped)) {
            html += `
                <div class="slot-group">
                    <h4>${day}</h4>
                    <div class="slot-buttons">
                        ${daySlots.map(slot => `
                            <button class="slot-btn ${slot.IS_AVAILABLE === 'N' ? 'disabled' : ''}"
                                    data-slot-id="${slot.SLOT_ID}"
                                    data-slot-date="${slot.COLLECTION_DATE}"
                                    data-slot-time="${slot.SLOT_TIME}"
                                    ${slot.IS_AVAILABLE === 'N' ? 'disabled' : ''}
                                    onclick="selectSlot(this)">
                                ${slot.SLOT_TIME}
                                ${slot.IS_AVAILABLE === 'N' ? '(Full)' : `(${slot.CURRENT_ORDERS || 0}/20)`}
                            </button>
                        `).join('')}
                    </div>
                </div>
            `;
        }
        
        slotsContainer.innerHTML = html;
        
    } catch (error) {
        console.error('Failed to load slots:', error);
        slotsContainer.innerHTML = '<div class="error">Failed to load collection slots</div>';
    }
}

function selectSlot(button) {
    if (button.classList.contains('disabled')) return;
    
    document.querySelectorAll('.slot-btn').forEach(btn => btn.classList.remove('selected'));
    button.classList.add('selected');
    
    selectedSlot = {
        id: button.dataset.slotId,
        date: button.dataset.slotDate,
        time: button.dataset.slotTime
    };
    
    document.getElementById('placeOrderBtn').disabled = false;
}

function displayCheckoutSummary() {
    const summaryContainer = document.getElementById('orderSummary');
    if (!summaryContainer) return;
    
    if (currentCart.length === 0) {
        summaryContainer.innerHTML = `
            <div class="empty-cart-summary">
                <p>Your cart is empty.</p>
                <a href="../pages/shop.html">Continue Shopping</a>
            </div>
        `;
        return;
    }
    
    const groupedCart = getCartByTrader();
    
    let html = `
        <div class="checkout-summary">
            <h3>Order Summary</h3>
            ${groupedCart.map(trader => `
                <div class="summary-trader">
                    <h4>${escapeHtml(trader.trader_name)}</h4>
                    ${trader.items.map(item => `
                        <div class="summary-item">
                            <span class="item-name">${escapeHtml(item.product_name)} x ${item.quantity}</span>
                            <span class="item-price">£${(item.price * item.quantity).toFixed(2)}</span>
                        </div>
                    `).join('')}
                    <div class="summary-trader-total">
                        Subtotal: £${trader.subtotal.toFixed(2)}
                    </div>
                </div>
            `).join('')}
            <div class="summary-total">
                <span>Total:</span>
                <strong>£${getCartTotal().toFixed(2)}</strong>
            </div>
        </div>
    `;
    
    summaryContainer.innerHTML = html;
}

async function placeOrder() {
    if (!selectedSlot) {
        showNotification('Please select a collection slot', 'warning');
        return;
    }
    
    const paymentMethod = document.querySelector('input[name="payment"]:checked')?.value;
    if (!paymentMethod) {
        showNotification('Please select a payment method', 'warning');
        return;
    }
    
    if (!currentUser) {
        showNotification('Please login to place order', 'warning');
        setTimeout(() => window.location.href = '../pages/customer/login.html', 1500);
        return;
    }
    
    const orderData = {
        customer_id: currentUser.id,
        slot_id: selectedSlot.id,
        collection_date: selectedSlot.date,
        payment_method: paymentMethod,
        total_amount: getCartTotal(),
        items: currentCart
    };
    
    const placeBtn = document.getElementById('placeOrderBtn');
    placeBtn.disabled = true;
    placeBtn.textContent = 'Processing...';
    
    try {
        const response = await fetch(API.createOrder, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Order placed successfully!', 'success');
            currentCart = [];
            saveCart();
            updateCartCount();
            
            setTimeout(() => {
                // Order confirmation page not yet implemented, redirect to cart
                window.location.href = '../pages/cart.html';
            }, 2000);
        } else {
            showNotification(result.message, 'error');
            placeBtn.disabled = false;
            placeBtn.textContent = 'Place Order';
        }
        
    } catch (error) {
        console.error('Order failed:', error);
        showNotification('Failed to place order. Please try again.', 'error');
        placeBtn.disabled = false;
        placeBtn.textContent = 'Place Order';
    }
}

// ============================================
// TRADER DASHBOARD FUNCTIONS
// ============================================

async function loadTraderDashboard() {
    if (!currentUser || currentUser.type !== 'trader') {
        window.location.href = '../pages/customer/login.html';
        return;
    }
    
    // Display trader info
    const traderInfo = document.getElementById('traderInfo');
    if (traderInfo) {
        traderInfo.innerHTML = `
            <h2>Welcome, ${escapeHtml(currentUser.name)}</h2>
            <p>Email: ${escapeHtml(currentUser.email)}</p>
            <p>Phone: ${escapeHtml(currentUser.phone || 'Not provided')}</p>
        `;
    }
    
    // Load today's orders
    await loadDailyOrders();
    
    // Load low stock alerts
    await loadLowStockAlerts();
}

async function loadDailyOrders() {
    const container = document.getElementById('dailyOrders');
    if (!container) return;
    
    container.innerHTML = '<div class="loader">Loading orders...</div>';
    
    try {
        const response = await fetch(API.getDailyOrders);
        const orders = await response.json();
        
        if (orders.length === 0) {
            container.innerHTML = '<div class="no-data">No orders for today</div>';
            return;
        }
        
        // Group by collection slot
        const grouped = {};
        orders.forEach(order => {
            const key = `${order.COLLECTION_DATE} - ${order.SLOT_TIME}`;
            if (!grouped[key]) grouped[key] = [];
            grouped[key].push(order);
        });
        
        let html = '';
        for (const [slot, slotOrders] of Object.entries(grouped)) {
            html += `
                <div class="order-slot-group">
                    <h3>${slot}</h3>
                    ${slotOrders.map(order => `
                        <div class="order-card">
                            <div class="order-header">
                                <span class="order-id">Order #${order.ORDER_ID}</span>
                                <span class="customer-name">Customer: ${escapeHtml(order.CUSTOMER_NAME)}</span>
                            </div>
                            <div class="order-items">
                                ${order.ITEMS.map(item => `
                                    <div class="order-item">
                                        <span>${escapeHtml(item.PRODUCT_NAME)}</span>
                                        <span>x ${item.QUANTITY}</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        }
        
        container.innerHTML = html;
        
    } catch (error) {
        console.error('Failed to load orders:', error);
        container.innerHTML = '<div class="error">Failed to load orders</div>';
    }
}

async function loadLowStockAlerts() {
    const container = document.getElementById('lowStockAlerts');
    if (!container) return;
    
    try {
        const response = await fetch('../api/get_low_stock.php');
        const products = await response.json();
        
        if (products.length === 0) {
            container.innerHTML = '<div class="no-alerts">All products have sufficient stock</div>';
            return;
        }
        
        container.innerHTML = `
            <div class="alert-list">
                ${products.map(product => `
                    <div class="alert-item ${product.STOCK_AVAILABLE <= 0 ? 'critical' : 'warning'}">
                        <span class="product-name">${escapeHtml(product.PRODUCT_NAME)}</span>
                        <span class="stock-level">Stock: ${product.STOCK_AVAILABLE}</span>
                        <button onclick="location.href='products.html?edit=${product.PRODUCT_ID}'" class="btn-small">
                            Update Stock
                        </button>
                    </div>
                `).join('')}
            </div>
        `;
        
    } catch (error) {
        console.error('Failed to load stock alerts:', error);
    }
}

async function loadTraderProducts() {
    if (!currentUser || currentUser.type !== 'trader') {
        window.location.href = '../pages/customer/login.html';
        return;
    }
    
    const container = document.getElementById('productsTable');
    if (!container) return;
    
    container.innerHTML = '<div class="loader">Loading products...</div>';
    
    try {
        const response = await fetch(API.manageProducts);
        const products = await response.json();
        
        if (products.length === 0) {
            container.innerHTML = `
                <div class="no-products">
                    <p>No products yet. Add your first product!</p>
                    <button onclick="showAddProductForm()" class="btn-primary">Add Product</button>
                </div>
            `;
            return;
        }
        
        container.innerHTML = `
            <div class="products-toolbar">
                <button onclick="showAddProductForm()" class="btn-primary">+ Add New Product</button>
            </div>
            <table class="products-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Product Name</th>
                        <th>Price</th>
                        <th>Stock</th>
                        <th>Min/Max</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${products.map(product => `
                        <tr>
                            <td>${product.PRODUCT_ID}</td>
                            <td>${escapeHtml(product.PRODUCT_NAME)}</td>
                            <td>£${parseFloat(product.PRICE).toFixed(2)}</td>
                            <td class="${product.STOCK_AVAILABLE <= 0 ? 'stock-critical' : product.STOCK_AVAILABLE < 10 ? 'stock-low' : ''}">
                                ${product.STOCK_AVAILABLE}
                            </td>
                            <td>${product.MIN_ORDER || 1} / ${product.MAX_ORDER || 99}</td>
                            <td class="actions">
                                <button onclick="editProduct(${product.PRODUCT_ID})" class="btn-edit">Edit</button>
                                <button onclick="deleteProduct(${product.PRODUCT_ID})" class="btn-delete">Delete</button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        
    } catch (error) {
        console.error('Failed to load products:', error);
        container.innerHTML = '<div class="error">Failed to load products</div>';
    }
}

async function loadTraderReports() {
    if (!currentUser || currentUser.type !== 'trader') {
        window.location.href = '../pages/customer/login.html';
        return;
    }
    
    // Load weekly finance report
    await loadWeeklyFinance();
    
    // Setup monthly report filters
    setupMonthlyReportFilters();
}

async function loadWeeklyFinance() {
    const container = document.getElementById('weeklyFinance');
    if (!container) return;
    
    container.innerHTML = '<div class="loader">Loading report...</div>';
    
    try {
        const response = await fetch(API.getWeeklyFinance);
        const report = await response.json();
        
        if (report.error) {
            container.innerHTML = `<div class="error">${report.error}</div>`;
            return;
        }
        
        container.innerHTML = `
            <div class="finance-summary">
                <div class="finance-card">
                    <h4>Total Revenue</h4>
                    <div class="amount">£${report.total_revenue.toFixed(2)}</div>
                </div>
                <div class="finance-card">
                    <h4>Total Orders</h4>
                    <div class="amount">${report.total_orders}</div>
                </div>
                <div class="finance-card">
                    <h4>Average Order Value</h4>
                    <div class="amount">£${report.avg_order_value.toFixed(2)}</div>
                </div>
            </div>
            <div class="orders-list">
                <h4>Recent Orders</h4>
                ${report.orders.map(order => `
                    <div class="order-item">
                        <span class="order-date">${order.ORDER_DATE}</span>
                        <span class="order-id">#${order.ORDER_ID}</span>
                        <span class="order-amount">£${order.TOTAL_AMOUNT}</span>
                    </div>
                `).join('')}
            </div>
        `;
        
    } catch (error) {
        console.error('Failed to load finance report:', error);
        container.innerHTML = '<div class="error">Failed to load report</div>';
    }
}

function setupMonthlyReportFilters() {
    const sortSelect = document.getElementById('sortReport');
    if (!sortSelect) return;
    
    sortSelect.addEventListener('change', function() {
        loadMonthlySales(this.value);
    });
    
    loadMonthlySales('ALPHA');
}

async function loadMonthlySales(sortBy = 'ALPHA') {
    const container = document.getElementById('monthlySales');
    if (!container) return;
    
    container.innerHTML = '<div class="loader">Loading report...</div>';
    
    try {
        const response = await fetch(`${API.getMonthlySales}?sort=${sortBy}`);
        const products = await response.json();
        
        if (products.length === 0) {
            container.innerHTML = '<div class="no-data">No sales data available</div>';
            return;
        }
        
        container.innerHTML = `
            <table class="sales-table">
                <thead>
                    <tr>
                        <th>Product</th>
                        <th>Units Sold</th>
                        <th>Total Revenue</th>
                        <th>Avg Price</th>
                    </tr>
                </thead>
                <tbody>
                    ${products.map(product => `
                        <tr>
                            <td>${escapeHtml(product.PRODUCT_NAME)}</td>
                            <td>${product.TOTAL_QUANTITY}</td>
                            <td>£${parseFloat(product.TOTAL_REVENUE).toFixed(2)}</td>
                            <td>£${parseFloat(product.AVG_PRICE).toFixed(2)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        
    } catch (error) {
        console.error('Failed to load sales report:', error);
        container.innerHTML = '<div class="error">Failed to load report</div>';
    }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showNotification(message, type = 'info') {
    // Remove existing notification
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <span class="notification-icon">
            ${type === 'success' ? '✓' : type === 'error' ? '✗' : type === 'warning' ? '⚠' : 'ℹ'}
        </span>
        <span class="notification-message">${escapeHtml(message)}</span>
        <button class="notification-close" onclick="this.parentElement.remove()">×</button>
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remove after 3 seconds
    setTimeout(() => {
        if (notification.parentElement) notification.remove();
    }, 3000);
}

function detectPageType() {
    const path = window.location.pathname;
    
    if (path.includes('shop.html') || path.includes('index.html')) return 'shop';
    // Product detail page not yet implemented
    // if (path.includes('product-detail.html')) return 'product-detail';
    if (path.includes('cart.html')) return 'cart';
    if (path.includes('checkout.html') || path.includes('collection.html')) return 'checkout';
    // Trader pages not yet implemented
    // if (path.includes('trader-dashboard.html')) return 'trader-dashboard';
    // if (path.includes('trader-products.html')) return 'trader-products';
    // if (path.includes('trader-reports.html')) return 'trader-reports';
    
    return 'shop';
}

function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

function formatCurrency(amount) {
    return `£${parseFloat(amount).toFixed(2)}`;
}

// Export functions for global access
window.shop = {
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    placeOrder,
    selectSlot,
    loadProducts,
    loadTraders,
    loadCategories,
    showNotification,
    logout
};