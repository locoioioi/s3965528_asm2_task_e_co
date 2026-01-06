const AWS = require("aws-sdk");
const mysql = require("mysql2/promise");

// Initialize AWS SDK
const ssm = new AWS.SSM({
	region: process.env.AWS_REGION || "us-east-1"
});

// Database connection pool
let pool = null;

/**
 * Get database configuration from AWS Parameter Store or environment variables
 */
async function getDbConfig() {
	try {
		if (process.env.AWS_PARAMETER_STORE_ENABLED === "true") {
			console.log(
				"Fetching database configuration from AWS Parameter Store..."
			);

			const params = await ssm
				.getParameters({
					Names: [
						process.env.PARAM_DB_HOST,
						process.env.PARAM_DB_PORT,
						process.env.PARAM_DB_USER,
						process.env.PARAM_DB_PASSWORD,
						process.env.PARAM_DB_NAME
					],
					WithDecryption: true
				})
				.promise();

			const paramMap = {};
			params.Parameters.forEach((param) => {
				paramMap[param.Name] = param.Value;
			});

			return {
				host: paramMap[process.env.PARAM_DB_HOST],
				port: parseInt(paramMap[process.env.PARAM_DB_PORT]),
				user: paramMap[process.env.PARAM_DB_USER],
				password: paramMap[process.env.PARAM_DB_PASSWORD],
				database: paramMap[process.env.PARAM_DB_NAME]
			};
		} else {
			// Use environment variables as fallback
			console.log("Using environment variables for database configuration");
			return {
				host: process.env.DB_HOST,
				port: parseInt(process.env.DB_PORT || 3306),
				user: process.env.DB_USER,
				password: process.env.DB_PASSWORD,
				database: process.env.DB_NAME
			};
		}
	} catch (error) {
		console.error("Error fetching database config:", error);
		console.log("Using fallback environment variables...");
		return {
			host: process.env.DB_HOST,
			port: parseInt(process.env.DB_PORT || 3306),
			user: process.env.DB_USER,
			password: process.env.DB_PASSWORD,
			database: process.env.DB_NAME
		};
	}
}

/**
 * Initialize database connection pool
 */
async function initializePool() {
	if (pool) return pool;

	try {
		const config = await getDbConfig();

		pool = mysql.createPool({
			host: config.host,
			user: config.user,
			password: config.password,
			database: config.database,
			port: config.port,
			waitForConnections: true,
			connectionLimit: 10,
			queueLimit: 0,
			enableKeepAlive: true,
			keepAliveInitialDelayMs: 0
		});

		// Test connection
		const connection = await pool.getConnection();
		await connection.ping();
		connection.release();

		console.log("✓ Database connection established");
		return pool;
	} catch (error) {
		console.error("✗ Failed to connect to database:", error.message);
		return null;
	}
}

/**
 * Get all products from database or return sample data
 */
async function getAllProducts() {
	try {
		if (!pool) {
			console.warn("Database pool not initialized, returning sample data");
			return getSampleProducts();
		}

		const connection = await pool.getConnection();
		const [rows] = await connection.query(
			"SELECT * FROM products ORDER BY id DESC"
		);
		connection.release();

		return rows;
	} catch (error) {
		console.error("Error fetching products:", error.message);
		return getSampleProducts();
	}
}

/**
 * Get product by ID from database or sample data
 */
async function getProductById(id) {
	try {
		if (!pool) {
			return getSampleProducts().find((p) => p.id === parseInt(id));
		}

		const connection = await pool.getConnection();
		const [rows] = await connection.query(
			"SELECT * FROM products WHERE id = ?",
			[id]
		);
		connection.release();

		return rows[0] || null;
	} catch (error) {
		console.error("Error fetching product:", error.message);
		return getSampleProducts().find((p) => p.id === parseInt(id));
	}
}

/**
 * Add new product to database
 */
async function addProduct(name, description, price, category) {
	try {
		if (!pool) {
			console.warn("Database not available, cannot add product");
			return { success: false, message: "Database not available" };
		}

		const connection = await pool.getConnection();
		const [result] = await connection.query(
			"INSERT INTO products (name, description, price, category, created_at) VALUES (?, ?, ?, ?, NOW())",
			[name, description, price, category]
		);
		connection.release();

		return {
			success: true,
			id: result.insertId,
			message: "Product added successfully"
		};
	} catch (error) {
		console.error("Error adding product:", error.message);
		return { success: false, message: error.message };
	}
}

/**
 * Update product in database
 */
async function updateProduct(id, name, description, price, category) {
	try {
		if (!pool) {
			console.warn("Database not available, cannot update product");
			return { success: false, message: "Database not available" };
		}

		const connection = await pool.getConnection();
		await connection.query(
			"UPDATE products SET name = ?, description = ?, price = ?, category = ?, updated_at = NOW() WHERE id = ?",
			[name, description, price, category, id]
		);
		connection.release();

		return { success: true, message: "Product updated successfully" };
	} catch (error) {
		console.error("Error updating product:", error.message);
		return { success: false, message: error.message };
	}
}

/**
 * Delete product from database
 */
async function deleteProduct(id) {
	try {
		if (!pool) {
			console.warn("Database not available, cannot delete product");
			return { success: false, message: "Database not available" };
		}

		const connection = await pool.getConnection();
		await connection.query("DELETE FROM products WHERE id = ?", [id]);
		connection.release();

		return { success: true, message: "Product deleted successfully" };
	} catch (error) {
		console.error("Error deleting product:", error.message);
		return { success: false, message: error.message };
	}
}

/**
 * Sample/fallback products data
 */
function getSampleProducts() {
	return [
		{
			id: 1,
			name: "Cloud Server (t2.micro)",
			description:
				"AWS EC2 Free Tier eligible instance for hosting web applications",
			price: 0.0,
			category: "Compute",
			created_at: new Date().toISOString(),
			updated_at: new Date().toISOString()
		},
		{
			id: 2,
			name: "RDS MySQL Database",
			description: "Managed relational database service with automatic backups",
			price: 25.0,
			category: "Database",
			created_at: new Date().toISOString(),
			updated_at: new Date().toISOString()
		},
		{
			id: 3,
			name: "Application Load Balancer",
			description:
				"Distribute incoming traffic across multiple instances for high availability",
			price: 16.2,
			category: "Network",
			created_at: new Date().toISOString(),
			updated_at: new Date().toISOString()
		},
		{
			id: 4,
			name: "Auto Scaling Group",
			description:
				"Automatically scale your application up or down based on demand",
			price: 0.0,
			category: "Compute",
			created_at: new Date().toISOString(),
			updated_at: new Date().toISOString()
		},
		{
			id: 5,
			name: "Parameter Store (Systems Manager)",
			description:
				"Secure centralized storage for configuration data and secrets",
			price: 0.0,
			category: "Management",
			created_at: new Date().toISOString(),
			updated_at: new Date().toISOString()
		}
	];
}

module.exports = {
	initializePool,
	getAllProducts,
	getProductById,
	addProduct,
	updateProduct,
	deleteProduct,
	getDbConfig
};
