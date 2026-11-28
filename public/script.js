/* =========================================
   KHUMBULA SHOP
========================================= */

const products = [
    {
        id: 1,
        name: "Khumbula Care Package",
        price: 299.99,
        image: "assets/packages.jpeg",
        category: "Care"
    },
    {
        id: 2,
        name: "Khumbula Journal",
        price: 149.99,
        image: "assets/journal.jpeg",
        category: "Memory"
    },
    {
        id: 3,
        name: "Adult Diapers",
        price: 179.99,
        image: "assets/adult-diapers.jpeg",
        category: "Essentials"
    },
    {
        id: 4,
        name: "Bed Liners",
        price: 199.99,
        image: "assets/bed-liners.jpeg",
        category: "Essentials"
    },
    {
        id: 5,
        name: "Wet Wipes",
        price: 59.99,
        image: "assets/wet-wipes.jpeg",
        category: "Essentials"
    },
    {
        id: 6,
        name: "Baby Powder",
        price: 49.99,
        image: "assets/baby-powder.jpeg",
        category: "Essentials"
    }
];

let cart = JSON.parse(localStorage.getItem("khumbula_shop_cart_v2")) || [];

const productList = document.getElementById("product-list");
const searchInput = document.getElementById("product-search");

function formatPrice(price) {
    return `R${Number(price).toFixed(2)}`;
}

function saveCart() {
    localStorage.setItem("khumbula_shop_cart_v2", JSON.stringify(cart));
    updateCart();
}

function displayProducts(items = products) {
    if (!productList) return;

    if (items.length === 0) {
        productList.innerHTML = `
            <div class="empty-state">
                <h3>No products found</h3>
                <p>Try searching for something else.</p>
            </div>
        `;
        return;
    }

    productList.innerHTML = items.map(product => `
        <div class="product-card">

            <div class="product-image">
                <img
                    src="${product.image}"
                    alt="${product.name}"
                    onerror="this.style.display='none'; this.parentElement.setAttribute('aria-label', 'Image unavailable for ${product.name}')"
                >
            </div>

            <div class="product-info">
                <span class="product-category">${product.category}</span>

                <h3>${product.name}</h3>

                <p class="product-price">
                    ${formatPrice(product.price)}
                </p>

                <button
                    class="add-to-cart-btn"
                    onclick="addToCart(${product.id})"
                >
                    Add to Cart
                </button>
            </div>

        </div>
    `).join("");
}

function addToCart(productId) {
    const product = products.find(item => item.id === productId);

    if (!product) return;

    const existingItem = cart.find(item => item.id === productId);

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }

    saveCart();
    showMessage(`${product.name} added to your cart.`);
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
}

function changeQuantity(productId, change) {
    const item = cart.find(product => product.id === productId);

    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {
        removeFromCart(productId);
    } else {
        saveCart();
    }
}

function clearCart() {
    cart = [];
    saveCart();
}

function updateCart() {
    const cartContainer = document.getElementById("cart-items");
    const cartCount = document.getElementById("cart-count");
    const subtotalElement = document.getElementById("cart-subtotal");
    const totalElement = document.getElementById("cart-total");

    const totalQuantity = cart.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    const subtotal = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    if (cartCount) {
        cartCount.textContent = totalQuantity;
    }

    if (subtotalElement) {
        subtotalElement.textContent = formatPrice(subtotal);
    }

    if (totalElement) {
        totalElement.textContent = formatPrice(subtotal);
    }

    if (!cartContainer) return;

    if (cart.length === 0) {
        cartContainer.innerHTML = `
            <div class="empty-state">
                <h3>Your cart is empty</h3>
                <p>Add products to get started.</p>
            </div>
        `;
        return;
    }

    cartContainer.innerHTML = cart.map(item => `
        <div class="cart-item">

            <div class="cart-item-details">
                <h4>${item.name}</h4>
                <p>${formatPrice(item.price)}</p>
            </div>

            <div class="cart-quantity">
                <button onclick="changeQuantity(${item.id}, -1)">−</button>

                <span>${item.quantity}</span>

                <button onclick="changeQuantity(${item.id}, 1)">+</button>
            </div>

            <button
                class="remove-cart-item"
                onclick="removeFromCart(${item.id})"
            >
                Remove
            </button>

        </div>
    `).join("");
}

function showMessage(message) {
    let notification = document.getElementById("shop-notification");

    if (!notification) {
        notification = document.createElement("div");
        notification.id = "shop-notification";
        notification.style.cssText = `
            position: fixed;
            bottom: 30px;
            left: 50%;
            transform: translateX(-50%);
            background: #354b38;
            color: white;
            padding: 14px 22px;
            border-radius: 12px;
            z-index: 9999;
            font-family: Poppins, sans-serif;
            font-size: 13px;
            box-shadow: 0 5px 20px rgba(0,0,0,0.15);
        `;

        document.body.appendChild(notification);
    }

    notification.textContent = message;
    notification.style.display = "block";

    clearTimeout(notification.timeout);

    notification.timeout = setTimeout(() => {
        notification.style.display = "none";
    }, 2500);
}

function searchProducts() {
    if (!searchInput) return;

    const searchTerm = searchInput.value.toLowerCase().trim();

    const filteredProducts = products.filter(product =>
        product.name.toLowerCase().includes(searchTerm) ||
        product.category.toLowerCase().includes(searchTerm)
    );

    displayProducts(filteredProducts);
}

function checkout() {
    if (cart.length === 0) {
        showMessage("Your cart is empty.");
        return;
    }

    alert(
        "Thank you for shopping with KHUMBULA!\n\n" +
        "Your cart is ready. Payment processing is not connected yet."
    );
}

/* =========================================
   INITIALISE SHOP
========================================= */

document.addEventListener("DOMContentLoaded", () => {
    displayProducts();
    updateCart();

    if (searchInput) {
        searchInput.addEventListener("input", searchProducts);
    }

    const clearCartButton = document.getElementById("clear-cart");

    if (clearCartButton) {
        clearCartButton.addEventListener("click", clearCart);
    }

    const checkoutButton = document.getElementById("checkout-btn");

    if (checkoutButton) {
        checkoutButton.addEventListener("click", checkout);
    }
});