require('dotenv').config();

const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'project_extensions_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

let pool;

// Initialize database connection
async function initializeDatabase() {
  try {
    // Create connection pool
    pool = mysql.createPool(dbConfig);

    // Test connection
    const connection = await pool.getConnection();
    console.log('✅ Connected to MySQL database');
    connection.release();

    // Check if migrations table exists (indicates migrations have been run)
    const [tables] = await pool.execute(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'project_extensions'
    `, [dbConfig.database]);

    if (tables.length === 0) {
      console.log('\n⚠️  WARNING: Database tables not found!');
      console.log('👉 Please run migrations first:');
      console.log('   npm run migrate\n');
      console.log('   Or: node scripts/migrate.js migrate\n');
    } else {
      console.log('✅ Database tables verified');
    }
  } catch (error) {
    console.error('❌ Database initialization error:', error);
    process.exit(1);
  }
}

// Create or Update project extension
app.post('/api/project-extensions', async (req, res) => {
  const { shoppingListId, projectType, zone, designationSchedule, deliveryDate } = req.body;

  if (!shoppingListId) {
    return res.status(400).json({ error: 'shoppingListId is required' });
  }

  try {
    const [result] = await pool.execute(
      `INSERT INTO project_extensions (shopping_list_id, project_type, zone, designation_schedule, delivery_date)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       project_type = VALUES(project_type),
       zone = VALUES(zone),
       designation_schedule = VALUES(designation_schedule),
       delivery_date = VALUES(delivery_date)`,
      [shoppingListId, projectType || null, zone || null, designationSchedule || null, deliveryDate || null]
    );

    res.json({
      shoppingListId,
      projectType,
      zone,
      designationSchedule,
      deliveryDate,
      message: 'Project extension saved successfully'
    });
  } catch (error) {
    console.error('Error saving project extension:', error);
    res.status(500).json({ error: 'Failed to save project extension' });
  }
});

// Get project extension by shopping list ID
app.get('/api/project-extensions/:shoppingListId', async (req, res) => {
  const { shoppingListId } = req.params;

  try {
    const [rows] = await pool.execute(
      'SELECT * FROM project_extensions WHERE shopping_list_id = ?',
      [shoppingListId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Project extension not found' });
    }

    const row = rows[0];
    res.json({
      id: row.id,
      shoppingListId: row.shopping_list_id,
      projectType: row.project_type,
      zone: row.zone,
      designationSchedule: row.designation_schedule,
      deliveryDate: row.delivery_date,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    });
  } catch (error) {
    console.error('Error fetching project extension:', error);
    res.status(500).json({ error: 'Failed to fetch project extension' });
  }
});

// Get all project extensions
app.get('/api/project-extensions', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM project_extensions ORDER BY updated_at DESC'
    );

    res.json(rows.map(row => ({
      id: row.id,
      shoppingListId: row.shopping_list_id,
      projectType: row.project_type,
      zone: row.zone,
      designationSchedule: row.designation_schedule,
      deliveryDate: row.delivery_date,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    })));
  } catch (error) {
    console.error('Error fetching project extensions:', error);
    res.status(500).json({ error: 'Failed to fetch project extensions' });
  }
});

// Update project extension
app.put('/api/project-extensions/:shoppingListId', async (req, res) => {
  const { shoppingListId } = req.params;
  const { projectType, zone, designationSchedule, deliveryDate } = req.body;

  try {
    const [result] = await pool.execute(
      `UPDATE project_extensions 
       SET project_type = ?, zone = ?, designation_schedule = ?, delivery_date = ?
       WHERE shopping_list_id = ?`,
      [projectType || null, zone || null, designationSchedule || null, deliveryDate || null, shoppingListId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Project extension not found' });
    }

    res.json({
      shoppingListId,
      projectType,
      zone,
      designationSchedule,
      deliveryDate,
      message: 'Project extension updated successfully'
    });
  } catch (error) {
    console.error('Error updating project extension:', error);
    res.status(500).json({ error: 'Failed to update project extension' });
  }
});

// Delete project extension
app.delete('/api/project-extensions/:shoppingListId', async (req, res) => {
  const { shoppingListId } = req.params;

  try {
    const [result] = await pool.execute(
      'DELETE FROM project_extensions WHERE shopping_list_id = ?',
      [shoppingListId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Project extension not found' });
    }

    res.json({ message: 'Project extension deleted successfully' });
  } catch (error) {
    console.error('Error deleting project extension:', error);
    res.status(500).json({ error: 'Failed to delete project extension' });
  }
});

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    const connection = await pool.getConnection();
    connection.release();
    res.json({ 
      status: 'OK', 
      database: 'connected',
      timestamp: new Date().toISOString() 
    });
  } catch (error) {
    res.status(500).json({ 
      status: 'ERROR', 
      database: 'disconnected',
      error: error.message 
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Project Extensions API running on port ${PORT}`);
  console.log(`Database: MySQL (${dbConfig.host}:${dbConfig.port}/${dbConfig.database})`);
  initializeDatabase();
});

// Graceful shutdown
process.on('SIGINT', async () => {
  if (pool) {
    await pool.end();
    console.log('Database pool closed');
  }
  process.exit(0);
});
