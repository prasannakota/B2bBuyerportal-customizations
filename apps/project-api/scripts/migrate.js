#!/usr/bin/env node

/**
 * Database Migration Runner
 * Run migrations and seeders for project-extensions-api
 */

require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs').promises;
const path = require('path');

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'project_extensions_db',
  multipleStatements: true
};

// Create migrations tracking table
const createMigrationsTable = `
  CREATE TABLE IF NOT EXISTS migrations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const createSeedersTable = `
  CREATE TABLE IF NOT EXISTS seeders (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

async function getExecutedMigrations(pool) {
  try {
    const [rows] = await pool.execute('SELECT name FROM migrations ORDER BY id');
    return new Set(rows.map(row => row.name));
  } catch (error) {
    return new Set();
  }
}

async function getExecutedSeeders(pool) {
  try {
    const [rows] = await pool.execute('SELECT name FROM seeders ORDER BY id');
    return new Set(rows.map(row => row.name));
  } catch (error) {
    return new Set();
  }
}

async function recordMigration(pool, name, description) {
  await pool.execute(
    'INSERT INTO migrations (name, description) VALUES (?, ?)',
    [name, description]
  );
}

async function recordSeeder(pool, name, description) {
  await pool.execute(
    'INSERT INTO seeders (name, description) VALUES (?, ?)',
    [name, description]
  );
}

async function removeMigration(pool, name) {
  await pool.execute('DELETE FROM migrations WHERE name = ?', [name]);
}

async function removeSeeder(pool, name) {
  await pool.execute('DELETE FROM seeders WHERE name = ?', [name]);
}

async function runMigrations(direction = 'up') {
  const pool = mysql.createPool(dbConfig);
  
  try {
    console.log(`\n🔄 Running migrations (${direction})...\n`);
    
    // Create migrations table if not exists
    await pool.execute(createMigrationsTable);
    
    const executedMigrations = await getExecutedMigrations(pool);
    const migrationsDir = path.join(__dirname, '..', 'migrations');
    
    // Get all migration files
    const files = await fs.readdir(migrationsDir);
    const migrationFiles = files
      .filter(f => f.endsWith('.js'))
      .sort();
    
    if (direction === 'up') {
      for (const file of migrationFiles) {
        const migration = require(path.join(migrationsDir, file));
        
        if (executedMigrations.has(migration.name)) {
          console.log(`⏭️  Skipped: ${migration.name} (already executed)`);
          continue;
        }
        
        console.log(`⬆️  Migrating: ${migration.name} - ${migration.description}`);
        await pool.execute(migration.up);
        await recordMigration(pool, migration.name, migration.description);
        console.log(`✅ Migrated: ${migration.name}\n`);
      }
    } else if (direction === 'down') {
      // Run down migrations in reverse order
      for (const file of [...migrationFiles].reverse()) {
        const migration = require(path.join(migrationsDir, file));
        
        if (!executedMigrations.has(migration.name)) {
          console.log(`⏭️  Skipped: ${migration.name} (not executed)`);
          continue;
        }
        
        console.log(`⬇️  Rolling back: ${migration.name} - ${migration.description}`);
        await pool.execute(migration.down);
        await removeMigration(pool, migration.name);
        console.log(`✅ Rolled back: ${migration.name}\n`);
      }
    }
    
    console.log('🎉 Migrations completed!\n');
  } catch (error) {
    console.error('❌ Migration error:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

async function runSeeders(direction = 'up') {
  const pool = mysql.createPool(dbConfig);
  
  try {
    console.log(`\n🌱 Running seeders (${direction})...\n`);
    
    // Create seeders table if not exists
    await pool.execute(createSeedersTable);
    
    const executedSeeders = await getExecutedSeeders(pool);
    const seedersDir = path.join(__dirname, '..', 'seeders');
    
    // Get all seeder files
    const files = await fs.readdir(seedersDir);
    const seederFiles = files
      .filter(f => f.endsWith('.js'))
      .sort();
    
    if (direction === 'up') {
      for (const file of seederFiles) {
        const seeder = require(path.join(seedersDir, file));
        
        if (executedSeeders.has(seeder.name)) {
          console.log(`⏭️  Skipped: ${seeder.name} (already executed)`);
          continue;
        }
        
        console.log(`🌱 Seeding: ${seeder.name} - ${seeder.description}`);
        await seeder.up(pool);
        await recordSeeder(pool, seeder.name, seeder.description);
        console.log(`✅ Seeded: ${seeder.name}\n`);
      }
    } else if (direction === 'down') {
      // Run down seeders in reverse order
      for (const file of [...seederFiles].reverse()) {
        const seeder = require(path.join(seedersDir, file));
        
        if (!executedSeeders.has(seeder.name)) {
          console.log(`⏭️  Skipped: ${seeder.name} (not executed)`);
          continue;
        }
        
        console.log(`🗑️  Removing seeds: ${seeder.name}`);
        await seeder.down(pool);
        await removeSeeder(pool, seeder.name);
        console.log(`✅ Removed seeds: ${seeder.name}\n`);
      }
    }
    
    console.log('🎉 Seeders completed!\n');
  } catch (error) {
    console.error('❌ Seeder error:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

async function resetDatabase() {
  console.log('\n🗑️  Resetting database...\n');
  await runSeeders('down');
  await runMigrations('down');
  console.log('✅ Database reset completed!\n');
}

async function refreshDatabase() {
  console.log('\n🔄 Refreshing database...\n');
  await runSeeders('down');
  await runMigrations('down');
  await runMigrations('up');
  await runSeeders('up');
  console.log('✅ Database refresh completed!\n');
}

// CLI Commands
const command = process.argv[2];
const subCommand = process.argv[3];

(async () => {
  switch (command) {
    case 'migrate':
      await runMigrations(subCommand || 'up');
      break;
    case 'seed':
      await runSeeders(subCommand || 'up');
      break;
    case 'reset':
      await resetDatabase();
      break;
    case 'refresh':
      await refreshDatabase();
      break;
    case 'status':
      await showStatus();
      break;
    default:
      console.log(`
Usage: node scripts/migrate.js [command]

Commands:
  migrate [up|down]    Run migrations (default: up)
  seed [up|down]       Run seeders (default: up)
  reset                Rollback all migrations and seeders
  refresh              Reset and re-run all migrations and seeders
  status               Show migration and seeder status

Examples:
  node scripts/migrate.js migrate
  node scripts/migrate.js migrate down
  node scripts/migrate.js seed
  node scripts/migrate.js refresh
      `);
      process.exit(0);
  }
})();

async function showStatus() {
  const pool = mysql.createPool(dbConfig);
  
  try {
    console.log('\n📊 Database Status\n');
    
    // Check if tables exist
    const [tables] = await pool.execute(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = ?
    `, [dbConfig.database]);
    
    console.log('Tables:');
    tables.forEach(t => console.log(`  - ${t.TABLE_NAME}`));
    
    // Show executed migrations
    try {
      const [migrations] = await pool.execute('SELECT name, executed_at FROM migrations ORDER BY id');
      console.log(`\nExecuted Migrations (${migrations.length}):`);
      migrations.forEach(m => console.log(`  ✓ ${m.name} (${m.executed_at})`));
    } catch (e) {
      console.log('\nMigrations: None (migrations table not created yet)');
    }
    
    // Show executed seeders
    try {
      const [seeders] = await pool.execute('SELECT name, executed_at FROM seeders ORDER BY id');
      console.log(`\nExecuted Seeders (${seeders.length}):`);
      seeders.forEach(s => console.log(`  ✓ ${s.name} (${s.executed_at})`));
    } catch (e) {
      console.log('\nSeeders: None (seeders table not created yet)');
    }
    
    console.log('');
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}
