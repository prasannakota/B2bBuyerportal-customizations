# Project Extensions API

This API provides custom field storage for BigCommerce B2B Shopping Lists (Projects).

## Overview

Since BigCommerce B2B Shopping Lists don't support custom fields/metafields, this API stores the additional project data:
- Project Type (Residential, Commercial, Industrial, Retail)
- Zone (North, South, East, West, Central)
- Designation Schedule
- Delivery Date

## Architecture

```
┌─────────────────┐     ┌─────────────────────┐     ┌──────────────────┐
│  BigCommerce    │     │  Project Extensions │     │  Buyer Portal    │
│  Shopping List  │◄────┤       API           │◄────┤  (Frontend)      │
│  (id, name,     │     │  - MySQL Database   │     │                  │
│   description)  │     │  - Express Server   │     │                  │
└─────────────────┘     └─────────────────────┘     └──────────────────┘
```

## Prerequisites

- Node.js 16+
- MySQL 5.7+ or MariaDB 10.3+

## Setup

### 1. Create MySQL Database

Just create the empty database - the table will be auto-created by the API:

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS project_extensions_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

Or manually in MySQL:
```sql
CREATE DATABASE project_extensions_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

**Note:** The `project_extensions` table is automatically created by the Node.js API on first startup. No manual table creation needed!

### 2. Configure Environment Variables

Copy the example file and update with your credentials:
```bash
cp .env.example .env
```

Edit `.env`:
```env
# MySQL Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_NAME=project_extensions_db
DB_USER=root
DB_PASSWORD=your_mysql_password

# Server Configuration
PORT=3001
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Server

Development mode (with auto-reload):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

The server will start on port 3001 by default.

## Database Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_HOST` | MySQL server hostname | localhost |
| `DB_PORT` | MySQL server port | 3306 |
| `DB_NAME` | Database name | project_extensions_db |
| `DB_USER` | MySQL username | root |
| `DB_PASSWORD` | MySQL password | (empty) |
| `PORT` | API server port | 3001 |

### Table Schema

```sql
CREATE TABLE project_extensions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  shopping_list_id INT NOT NULL UNIQUE,  -- Links to BigCommerce Shopping List ID
  project_type VARCHAR(50),               -- Residential, Commercial, Industrial, Retail
  zone VARCHAR(50),                       -- North, South, East, West, Central
  designation_schedule VARCHAR(255),      -- Custom text field
  delivery_date DATE,                     -- Project delivery date
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_shopping_list_id (shopping_list_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

### Auto-Table Creation

The API automatically creates the table on startup if it doesn't exist. No manual table creation required!

## API Endpoints

### Create/Update Project Extension
**POST** `/api/project-extensions`

Request body:
```json
{
  "shoppingListId": 123,
  "projectType": "commercial",
  "zone": "east",
  "designationSchedule": "Q1 2024",
  "deliveryDate": "2024-03-15"
}
```

Response:
```json
{
  "shoppingListId": 123,
  "projectType": "commercial",
  "zone": "east",
  "designationSchedule": "Q1 2024",
  "deliveryDate": "2024-03-15",
  "message": "Project extension saved successfully"
}
```

### Get Project Extension
**GET** `/api/project-extensions/:shoppingListId`

Response:
```json
{
  "id": 1,
  "shoppingListId": 123,
  "projectType": "commercial",
  "zone": "east",
  "designationSchedule": "Q1 2024",
  "deliveryDate": "2024-03-15",
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-01-15T10:30:00Z"
}
```

### Get All Project Extensions
**GET** `/api/project-extensions`

Returns array of all project extensions.

### Update Project Extension
**PUT** `/api/project-extensions/:shoppingListId`

Request body: Same as POST

### Delete Project Extension
**DELETE** `/api/project-extensions/:shoppingListId`

### Health Check
**GET** `/api/health`

Response:
```json
{
  "status": "OK",
  "database": "connected",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## Integration with Buyer Portal

The frontend service is located at:
`apps/storefront/src/shared/service/projectExtensions.ts`

Configure the API URL in the buyer portal `.env` file:
```
VITE_PROJECT_API_URL=http://localhost:3001/api
```

## Troubleshooting

### Database Connection Issues

1. **Check MySQL is running**:
   ```bash
   sudo systemctl status mysql
   ```

2. **Verify credentials**:
   ```bash
   mysql -u root -p -e "SHOW DATABASES;"
   ```

3. **Check database exists**:
   ```bash
   mysql -u root -p -e "USE project_extensions_db; SHOW TABLES;"
   ```

### Common Errors

| Error | Solution |
|-------|----------|
| `Access denied for user` | Check DB_USER and DB_PASSWORD in .env |
| `Unknown database` | Create the database: `mysql -u root -p -e "CREATE DATABASE project_extensions_db"` |
| `ECONNREFUSED` | MySQL server not running |
| `Table doesn't exist` | API will auto-create on first start |

## Notes

- All custom fields are optional
- The API uses `INSERT ... ON DUPLICATE KEY UPDATE` for create/update operations
- Connection pooling is enabled (10 connections max)
- All dates should be in `YYYY-MM-DD` format
- When a shopping list is deleted in BigCommerce, call the DELETE endpoint to clean up

## Production Deployment

For production, consider:

1. **Use a strong MySQL password**
2. **Enable SSL/TLS** for database connections
3. **Use environment-specific .env files**
4. **Set up a reverse proxy** (Nginx) with SSL
5. **Enable MySQL SSL** for secure connections
6. **Add rate limiting** (express-rate-limit)
7. **Add authentication** (JWT or API keys)
