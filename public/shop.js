
/* ==========================================
   KHUMBULA SHOP PRODUCTS
========================================== */

const products = [
    {
        id: 1,
        name: "Khumbula Care Package",
        description: "A thoughtful collection of everyday essentials for memory care.",
        price: 299.99,
        image: "assets/packages.jpeg"
    },
    {
        id: 2,
        name: "Khumbula Journal",
        description: "A personal journal for recording memories, thoughts and moments.",
        price: 149.99,
        image: "assets/journal.jpeg"
    },
    {
        id: 3,
        name: "Adult Diapers",
        description: "Comfortable and reliable everyday protection.",
        price: 179.99,
        image: "assets/adult-diapers.jpeg"
    },
    {
        id: 4,
        name: "Bed Liners",
        description: "Extra protection to help keep bedding clean and dry.",
        price: 199.99,
        image: "assets/bed-liners.jpeg"
    },
    {
        id: 5,
        name: "Wet Wipes",
        description: "Gentle wipes for convenient everyday personal care.",
        price: 59.99,
        image: "assets/wet-wipes.jpeg"
    },
    {
        id: 6,
        name: "Baby Powder",
        description: "A gentle powder for everyday personal care.",
        price: 49.99,
        image: "assets/baby-powder.jpeg"
    }
];


/* ==========================================
   CARETAKER PROFILES
========================================== */

const caretakers = [
    {
        id: 1,
        name: "Caretaker Profile 01",
        role: "Personal Caretaker",
        description: "Support with everyday personal care, daily routines and companionship.",
        tag: "Personal Care",
        initials: "C1",
        phone: ""
    },
    {
        id: 2,
        name: "Caretaker Profile 02",
        role: "Memory Care Support",
        description: "Assistance with memory-related routines, reminders and daily activities.",
        tag: "Memory Care",
        initials: "C2",
        phone: ""
    },
    {
        id: 3,
        name: "Caretaker Profile 03",
        role: "Home Care Assistant",
        description: "Help with everyday activities and creating a comfortable home environment.",
        tag: "Home Assistance",
        initials: "C3",
        phone: ""
    }
];


/* ==========================================
   DRIVER PROFILES
========================================== */

const drivers = [
    {
        id: 1,
        name: "Driver Profile 01",
        role: "Appointment Transport",
        description: "Transport support for medical appointments and healthcare visits.",
        tag: "Healthcare Transport",
        initials: "D1",
        phone: ""
    },
    {
        id: 2,
        name: "Driver Profile 02",
        role: "Everyday Travel",
        description: "Transport assistance for shopping, errands and everyday journeys.",
        tag: "Everyday Transport",
        initials: "D2",
        phone: ""
    }
];


/* ==========================================
   CART STORAGE
========================================== */

let cart = [];

try {
    const savedCart = JSON.parse(
        localStorage.getItem("khumbula_shop_cart")
    );

    cart = Array.isArray(savedCart) ? savedCart : [];
} catch (error) {
    cart = [];
}

const productList = document.getElementById("product-list");
const searchInput = document.getElementById("product-search");


function formatPrice(price) {
    return `R${Number(price).toFixed(2)}`;
}


function saveCart() {
    localStorage.setItem(
        "khumbula_shop_cart",
        JSON.stringify(cart)
    );
}


/* ==========================================
   DISPLAY PRODUCTS
========================================== */

function displayProducts(items = products) {

    if (!productList) return;

    if (items.length === 0) {
        productList.innerHTML = `
            <p class="empty-state">
                No products found. Try another search.
            </p>
        `;
        return;
    }

    productList.innerHTML = items.map(product => `

        <article class="product-card">

            <div class="product-image">

                <img
                    src="${product.image}"
                    alt="${product.name}"
                    loading="lazy"
                    onerror="this.onerror=null; this.alt='Image unavailable'; this.style.opacity='0';"
                >

            </div>

            <div class="product-info">

                <h3>${product.name}</h3>

                <p class="product-description">
                    ${product.description}
                </p>

                <div class="product-bottom">

                    <span class="product-price">
                        ${formatPrice(product.price)}
                    </span>

                    <button
                        class="add-button"
                        type="button"
                        data-add-product="${product.id}">
                        Add to Cart
                    </button>

                </div>

            </div>

        </article>

    `).join("");
}


/* ==========================================
   ADD TO CART
========================================== */

function addToCart(productId) {

    const product = products.find(
        item => item.id === productId
    );

    if (!product) return;

    const existingItem = cart.find(
        item => item.id === productId
    );

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }

    saveCart();
    displayCart();

    const message = document.getElementById("cart-message");

    if (message) {
        message.textContent = `${product.name} added to your cart.`;
        message.className = "checkout-message";
    }
}


/* ==========================================
   REMOVE FROM CART
========================================== */

function removeFromCart(productId) {

    cart = cart.filter(
        item => item.id !== productId
    );

    saveCart();
    displayCart();
}


/* ==========================================
   UPDATE QUANTITY
========================================== */

function updateQuantity(productId, change) {

    const item = cart.find(
        product => product.id === productId
    );

    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {
        removeFromCart(productId);
        return;
    }

    saveCart();
    displayCart();
}


/* ==========================================
   DISPLAY CART
========================================== */

function displayCart() {

    const cartItems = document.getElementById("cart-items");
    const cartCount = document.getElementById("cart-count");

    const subtotalElement = document.getElementById("cart-subtotal");
    const deliveryElement = document.getElementById("delivery-cost");
    const totalElement = document.getElementById("cart-total");

    const checkoutButton = document.getElementById("open-checkout");

    const totalQuantity = cart.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    const subtotal = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    const delivery = cart.length > 0 ? 50 : 0;
    const total = subtotal + delivery;

    if (cartCount) {
        cartCount.textContent = totalQuantity;
    }

    if (cartItems) {

        if (cart.length === 0) {

            cartItems.innerHTML = `
                <p class="empty-state">
                    Your cart is currently empty.
                </p>
            `;

        } else {

            cartItems.innerHTML = cart.map(item => `

                <div class="cart-item">

                    <div class="cart-item-info">

                        <h3>${item.name}</h3>

                        <p>
                            ${formatPrice(item.price)} each
                        </p>

                    </div>

                    <div class="quantity-controls">

                        <button
                            type="button"
                            data-decrease="${item.id}"
                            aria-label="Decrease quantity">
                            −
                        </button>

                        <span class="quantity">
                            ${item.quantity}
                        </span>

                        <button
                            type="button"
                            data-increase="${item.id}"
                            aria-label="Increase quantity">
                            +
                        </button>

                    </div>

                    <strong>
                        ${formatPrice(item.price * item.quantity)}
                    </strong>

                    <button
                        type="button"
                        class="remove-button"
                        data-remove="${item.id}">
                        Remove
                    </button>

                </div>

            `).join("");

        }
    }

    if (subtotalElement) {
        subtotalElement.textContent = formatPrice(subtotal);
    }

    if (deliveryElement) {
        deliveryElement.textContent = formatPrice(delivery);
    }

    if (totalElement) {
        totalElement.textContent = formatPrice(total);
    }

    if (checkoutButton) {
        checkoutButton.disabled = cart.length === 0;
    }
}


/* ==========================================
   PRODUCT SEARCH
========================================== */

if (searchInput) {

    searchInput.addEventListener("input", event => {

        const searchTerm = event.target.value.toLowerCase().trim();

        const filteredProducts = products.filter(product =>

            product.name.toLowerCase().includes(searchTerm) ||
            product.description.toLowerCase().includes(searchTerm)

        );

        displayProducts(filteredProducts);

    });

}


/* ==========================================
   PRODUCT BUTTON EVENTS
========================================== */

if (productList) {

    productList.addEventListener("click", event => {

        const button = event.target.closest("[data-add-product]");

        if (!button) return;

        addToCart(Number(button.dataset.addProduct));

    });

}


/* ==========================================
   CART BUTTON EVENTS
========================================== */

const cartItemsContainer = document.getElementById("cart-items");

if (cartItemsContainer) {

    cartItemsContainer.addEventListener("click", event => {

        const increaseButton = event.target.closest("[data-increase]");
        const decreaseButton = event.target.closest("[data-decrease]");
        const removeButton = event.target.closest("[data-remove]");

        if (increaseButton) {
            updateQuantity(Number(increaseButton.dataset.increase), 1);
        }

        if (decreaseButton) {
            updateQuantity(Number(decreaseButton.dataset.decrease), -1);
        }

        if (removeButton) {
            removeFromCart(Number(removeButton.dataset.remove));
        }

    });

}


/* ==========================================
   TAB NAVIGATION
========================================== */

const tabButtons = document.querySelectorAll(".tab-button");
const tabPanels = document.querySelectorAll(".tab-panel");


function showTab(tabId) {

    tabButtons.forEach(button => {

        const isActive = button.dataset.tab === tabId;

        button.classList.toggle("active", isActive);
        button.setAttribute("aria-selected", isActive);

    });

    tabPanels.forEach(panel => {

        const isActive = panel.id === tabId;

        panel.classList.toggle("active", isActive);
        panel.hidden = !isActive;

    });

}


tabButtons.forEach(button => {

    button.addEventListener("click", () => {

        showTab(button.dataset.tab);

    });

});


/* ==========================================
   SERVICES - CARETAKERS AND DRIVERS
========================================== */

function createServiceCard(service, serviceType) {

    const phone = service.phone ? service.phone.trim() : "";

    const avatarClass = serviceType === "Driver"
        ? "service-avatar driver-avatar"
        : "service-avatar";

    const callButton = phone
        ? `
            <a
                href="tel:${phone}"
                class="call-button">
                <span aria-hidden="true">☎</span>
                Call ${serviceType}
            </a>
        `
        : `
            <button
                type="button"
                class="call-button"
                disabled>
                <span aria-hidden="true">☎</span>
                Contact details coming soon
            </button>
        `;

    return `

        <article class="service-card">

            <div class="service-profile-top">

                <div class="${avatarClass}">
                    ${service.initials}
                </div>

                <div class="service-profile-details">

                    <h4>${service.name}</h4>

                    <span class="service-role">
                        ${service.role}
                    </span>

                </div>

            </div>

            <p class="service-description">
                ${service.description}
            </p>

            <span class="service-tag">
                ${service.tag}
            </span>

            ${callButton}

        </article>

    `;
}


/* ==========================================
   DISPLAY CARETAKERS
========================================== */

function displayCaretakers() {

    const caretakerList = document.getElementById("caretaker-list");

    if (!caretakerList) return;

    caretakerList.innerHTML = caretakers.map(caretaker =>

        createServiceCard(caretaker, "Caretaker")

    ).join("");

}


/* ==========================================
   DISPLAY DRIVERS
========================================== */

function displayDrivers() {

    const driverList = document.getElementById("driver-list");

    if (!driverList) return;

    driverList.innerHTML = drivers.map(driver =>

        createServiceCard(driver, "Driver")

    ).join("");

}


/* ==========================================
   CLEAR CART
========================================== */

const clearCartButton = document.getElementById("clear-cart");

if (clearCartButton) {

    clearCartButton.addEventListener("click", () => {

        cart = [];

        saveCart();
        displayCart();

        const message = document.getElementById("cart-message");

        if (message) {
            message.textContent = "Your cart has been cleared.";
            message.className = "checkout-message";
        }

    });

}


/* ==========================================
   CHECKOUT
========================================== */

const checkoutButton = document.getElementById("open-checkout");

const checkoutSection = document.getElementById("checkout-section");

const checkoutResult = document.getElementById("checkout-result");

const cancelCheckout = document.getElementById("cancel-checkout");


if (checkoutButton) {

    checkoutButton.addEventListener("click", () => {

        if (cart.length === 0) return;

        if (checkoutSection) {

            checkoutSection.hidden = false;

            if (checkoutResult) {

                const orderTotal = cart.reduce(
                    (sum, item) => sum + item.price * item.quantity,
                    0
                ) + 50;

                checkoutResult.innerHTML = `
                    <div class="checkout-message">

                        <strong>Checkout preview</strong>

                        <p>
                            Your order total is ${formatPrice(orderTotal)}.
                        </p>

                        <p>
                            This is a demonstration checkout.
                            No payment has been processed.
                        </p>

                    </div>
                `;

            }

            checkoutSection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        }

    });

}


if (cancelCheckout) {

    cancelCheckout.addEventListener("click", () => {

        if (checkoutSection) {
            checkoutSection.hidden = true;
        }

    });

}


/* ==========================================
   INITIALISE SHOP
========================================== */

displayProducts();
displayCart();
displayCaretakers();
displayDrivers();
