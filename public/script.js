// API Base URL
const API_BASE = "/api";

// DOM Elements
const configBtn = document.getElementById("configBtn");
const configInfo = document.getElementById("configInfo");
const productForm = document.getElementById("productForm");
const editForm = document.getElementById("editForm");
const editModal = document.getElementById("editModal");
const closeModalBtn = document.querySelector(".close");
const closeBtn = document.querySelector(".close-btn");
const productsGrid = document.getElementById("productsGrid");
const loadingSpinner = document.getElementById("loadingSpinner");
const emptyMessage = document.getElementById("emptyMessage");
const searchInput = document.getElementById("searchInput");
const totalProductsSpan = document.getElementById("totalProducts");
const lastUpdatedSpan = document.getElementById("lastUpdated");

let allProducts = [];

// Event Listeners
productForm.addEventListener("submit", handleAddProduct);
editForm.addEventListener("submit", handleEditProduct);
closeModalBtn.addEventListener("click", closeModal);
closeBtn.addEventListener("click", closeModal);
searchInput.addEventListener("input", filterProducts);
configBtn.addEventListener("click", toggleConfigInfo);

// Initialize
document.addEventListener("DOMContentLoaded", () => {
	loadProducts();
	setInterval(updateLastUpdated, 60000);
});

/**
 * Load products from API
 */
async function loadProducts() {
	try {
		showSpinner(true);
		const response = await fetch(`${API_BASE}/products`);
		const result = await response.json();

		if (result.success) {
			allProducts = result.data;
			displayProducts(allProducts);
			updateStats();
		} else {
			showError("Failed to load products");
		}
	} catch (error) {
		console.error("Error loading products:", error);
		showError("Error loading products: " + error.message);
	} finally {
		showSpinner(false);
	}
}

/**
 * Display products in grid
 */
function displayProducts(products) {
	productsGrid.innerHTML = "";

	if (products.length === 0) {
		emptyMessage.style.display = "block";
		totalProductsSpan.textContent = "0";
		return;
	}

	emptyMessage.style.display = "none";

	products.forEach((product) => {
		const card = createProductCard(product);
		productsGrid.appendChild(card);
	});
}

/**
 * Create product card element
 */
function createProductCard(product) {
	const card = document.createElement("div");
	card.className = "product-card";
	card.innerHTML = `
        <div class="product-header">
            <h3>${escapeHtml(product.name)}</h3>
            <span class="product-category">${escapeHtml(
							product.category
						)}</span>
        </div>
        <p class="product-description">${escapeHtml(product.description)}</p>
        <div class="product-price">$${parseFloat(product.price).toFixed(
					2
				)}</div>
        <div class="product-actions">
            <button class="btn btn-success" onclick="openEditModal(${
							product.id
						})">✏️ Edit</button>
            <button class="btn btn-danger" onclick="deleteProduct(${
							product.id
						})">🗑️ Delete</button>
        </div>
    `;
	return card;
}

/**
 * Handle adding new product
 */
async function handleAddProduct(e) {
	e.preventDefault();

	const name = document.getElementById("productName").value;
	const description = document.getElementById("productDesc").value;
	const price = parseFloat(document.getElementById("productPrice").value);
	const category = document.getElementById("productCategory").value;

	try {
		const response = await fetch(`${API_BASE}/products`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json"
			},
			body: JSON.stringify({ name, description, price, category })
		});

		const result = await response.json();

		if (result.success) {
			showSuccess("Product added successfully!");
			productForm.reset();
			loadProducts();
		} else {
			showError(result.message || "Failed to add product");
		}
	} catch (error) {
		console.error("Error:", error);
		showError("Error adding product: " + error.message);
	}
}

/**
 * Open edit modal
 */
async function openEditModal(id) {
	try {
		const response = await fetch(`${API_BASE}/products/${id}`);
		const result = await response.json();

		if (result.success) {
			const product = result.data;
			document.getElementById("editProductId").value = product.id;
			document.getElementById("editProductName").value = product.name;
			document.getElementById("editProductDesc").value = product.description;
			document.getElementById("editProductPrice").value = product.price;
			document.getElementById("editProductCategory").value = product.category;
			editModal.style.display = "block";
		}
	} catch (error) {
		console.error("Error:", error);
		showError("Error loading product");
	}
}

/**
 * Close edit modal
 */
function closeModal() {
	editModal.style.display = "none";
	editForm.reset();
}

/**
 * Handle editing product
 */
async function handleEditProduct(e) {
	e.preventDefault();

	const id = document.getElementById("editProductId").value;
	const name = document.getElementById("editProductName").value;
	const description = document.getElementById("editProductDesc").value;
	const price = parseFloat(document.getElementById("editProductPrice").value);
	const category = document.getElementById("editProductCategory").value;

	try {
		const response = await fetch(`${API_BASE}/products/${id}`, {
			method: "PUT",
			headers: {
				"Content-Type": "application/json"
			},
			body: JSON.stringify({ name, description, price, category })
		});

		const result = await response.json();

		if (result.success) {
			showSuccess("Product updated successfully!");
			closeModal();
			loadProducts();
		} else {
			showError(result.message || "Failed to update product");
		}
	} catch (error) {
		console.error("Error:", error);
		showError("Error updating product: " + error.message);
	}
}

/**
 * Delete product
 */
async function deleteProduct(id) {
	if (!confirm("Are you sure you want to delete this product?")) {
		return;
	}

	try {
		const response = await fetch(`${API_BASE}/products/${id}`, {
			method: "DELETE"
		});

		const result = await response.json();

		if (result.success) {
			showSuccess("Product deleted successfully!");
			loadProducts();
		} else {
			showError(result.message || "Failed to delete product");
		}
	} catch (error) {
		console.error("Error:", error);
		showError("Error deleting product: " + error.message);
	}
}

/**
 * Filter products by search query
 */
function filterProducts() {
	const query = searchInput.value.toLowerCase();
	const filtered = allProducts.filter(
		(product) =>
			product.name.toLowerCase().includes(query) ||
			product.description.toLowerCase().includes(query) ||
			product.category.toLowerCase().includes(query)
	);
	displayProducts(filtered);
}

/**
 * Update statistics
 */
function updateStats() {
	totalProductsSpan.textContent = allProducts.length;
	updateLastUpdated();
}

/**
 * Update last updated time
 */
function updateLastUpdated() {
	const now = new Date();
	lastUpdatedSpan.textContent = now.toLocaleTimeString();
}

/**
 * Toggle configuration info display
 */
async function toggleConfigInfo() {
	if (configInfo.style.display === "none") {
		try {
			const response = await fetch(`${API_BASE}/config`);
			const result = await response.json();

			if (result.success) {
				const config = result.data;
				configInfo.innerHTML = `
<strong>Environment:</strong> ${config.environment}<br>
<strong>Region:</strong> ${config.region}<br>
<strong>Parameter Store:</strong> ${
					config.parameterStoreEnabled ? "✓ Enabled" : "✗ Disabled"
				}<br>
<strong>Database Host:</strong> ${config.database.host}<br>
<strong>Database Port:</strong> ${config.database.port}<br>
<strong>Database Name:</strong> ${config.database.name}<br>
<strong>Timestamp:</strong> ${new Date().toISOString()}
                `;
			}
		} catch (error) {
			configInfo.innerHTML = `<span style="color: red;">Error loading configuration: ${error.message}</span>`;
		}
		configInfo.style.display = "block";
	} else {
		configInfo.style.display = "none";
	}
}

/**
 * Show/hide spinner
 */
function showSpinner(show) {
	loadingSpinner.style.display = show ? "block" : "none";
}

/**
 * Show success message
 */
function showSuccess(message) {
	const alert = createAlert("alert-success", message);
	insertAlert(alert);
}

/**
 * Show error message
 */
function showError(message) {
	const alert = createAlert("alert-error", message);
	insertAlert(alert);
}

/**
 * Create alert element
 */
function createAlert(type, message) {
	const alert = document.createElement("div");
	alert.className = `alert ${type}`;
	alert.textContent = message;
	alert.style.marginBottom = "15px";
	return alert;
}

/**
 * Insert alert into page
 */
function insertAlert(alert) {
	const container = document.querySelector(".products-section");
	container.insertBefore(alert, container.firstChild);
	setTimeout(() => alert.remove(), 4000);
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
	const div = document.createElement("div");
	div.textContent = text;
	return div.innerHTML;
}

// Close modal when clicking outside of it
window.addEventListener("click", (e) => {
	if (e.target === editModal) {
		closeModal();
	}
});
