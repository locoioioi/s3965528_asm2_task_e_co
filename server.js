const express = require("express");
const path = require("path");
require("dotenv").config();

const db = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

// Health check endpoint
app.get("/health", (req, res) => {
	res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

// API Routes

/**
 * GET /api/products - Get all products
 */
app.get("/api/products", async (req, res) => {
	try {
		const products = await db.getAllProducts();
		res.json({ success: true, data: products });
	} catch (error) {
		console.error("Error:", error);
		res
			.status(500)
			.json({ success: false, message: "Error fetching products" });
	}
});

/**
 * GET /api/products/:id - Get product by ID
 */
app.get("/api/products/:id", async (req, res) => {
	try {
		const product = await db.getProductById(req.params.id);
		if (!product) {
			return res
				.status(404)
				.json({ success: false, message: "Product not found" });
		}
		res.json({ success: true, data: product });
	} catch (error) {
		console.error("Error:", error);
		res.status(500).json({ success: false, message: "Error fetching product" });
	}
});

/**
 * POST /api/products - Create new product
 */
app.post("/api/products", async (req, res) => {
	try {
		const { name, description, price, category } = req.body;

		if (!name || !description || !price || !category) {
			return res
				.status(400)
				.json({ success: false, message: "Missing required fields" });
		}

		const result = await db.addProduct(name, description, price, category);
		res.status(result.success ? 201 : 400).json(result);
	} catch (error) {
		console.error("Error:", error);
		res.status(500).json({ success: false, message: "Error creating product" });
	}
});

/**
 * PUT /api/products/:id - Update product
 */
app.put("/api/products/:id", async (req, res) => {
	try {
		const { name, description, price, category } = req.body;

		if (!name || !description || !price || !category) {
			return res
				.status(400)
				.json({ success: false, message: "Missing required fields" });
		}

		const result = await db.updateProduct(
			req.params.id,
			name,
			description,
			price,
			category
		);
		res.json(result);
	} catch (error) {
		console.error("Error:", error);
		res.status(500).json({ success: false, message: "Error updating product" });
	}
});

/**
 * DELETE /api/products/:id - Delete product
 */
app.delete("/api/products/:id", async (req, res) => {
	try {
		const result = await db.deleteProduct(req.params.id);
		res.json(result);
	} catch (error) {
		console.error("Error:", error);
		res.status(500).json({ success: false, message: "Error deleting product" });
	}
});

/**
 * GET /api/config - Get configuration info (for debugging)
 */
app.get("/api/config", async (req, res) => {
	try {
		const config = await db.getDbConfig();
		res.json({
			success: true,
			environment: process.env.NODE_ENV,
			parameterStoreEnabled: process.env.AWS_PARAMETER_STORE_ENABLED === "true",
			region: process.env.AWS_REGION,
			database: {
				host: config.host,
				port: config.port,
				name: config.database
			}
		});
	} catch (error) {
		console.error("Error:", error);
		res
			.status(500)
			.json({ success: false, message: "Error fetching configuration" });
	}
});

// Serve static HTML
app.get("/", (req, res) => {
	res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Initialize database and start server
async function startServer() {
	try {
		console.log("🚀 Starting AWS Dynamic Website...");
		console.log(`📊 Environment: ${process.env.NODE_ENV}`);
		console.log(
			`🔑 Parameter Store Enabled: ${
				process.env.AWS_PARAMETER_STORE_ENABLED === "true"
			}`
		);

		// Initialize database connection
		await db.initializePool();

		// Start Express server
		app.listen(PORT, () => {
			console.log(`✓ Server running at http://localhost:${PORT}`);
			console.log(`🏥 Health check: http://localhost:${PORT}/health`);
			console.log(`📦 API: http://localhost:${PORT}/api/products`);
		});
	} catch (error) {
		console.error("Failed to start server:", error);
		process.exit(1);
	}
}

startServer();

module.exports = app;
