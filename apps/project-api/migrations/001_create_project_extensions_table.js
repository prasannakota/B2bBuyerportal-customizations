/**
 * Migration: Create project_extensions table
 * Created: 2024-01-15
 */

const migration = {
  up: `
    CREATE TABLE IF NOT EXISTS project_extensions (
      id INT PRIMARY KEY AUTO_INCREMENT,
      shopping_list_id INT NOT NULL UNIQUE,
      project_type VARCHAR(50),
      zone VARCHAR(50),
      designation_schedule VARCHAR(255),
      delivery_date DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_shopping_list_id (shopping_list_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `,
  
  down: `
    DROP TABLE IF EXISTS project_extensions;
  `,
  
  name: '001_create_project_extensions_table',
  description: 'Create project_extensions table with all custom fields'
};

module.exports = migration;
