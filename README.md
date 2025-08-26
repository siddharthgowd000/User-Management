# User Management System

A comprehensive Node.js and Express.js application that provides RESTful API endpoints for user management operations. The system includes robust validation, error handling, logging, and SQLite database integration.

## Features

- **Four Core API Endpoints**: Create, Read, Update, and Delete user operations
- **Comprehensive Validation**: Mobile number, PAN number, UUID, and required field validation
- **Robust Error Handling**: Meaningful error messages and appropriate HTTP status codes
- **Logging System**: Winston-based logging with file and console output
- **Database Integration**: SQLite with proper schema design and relationships
- **Security Features**: Helmet, CORS, and rate limiting
- **Code Reusability**: Modular architecture with separate service and validation layers

## Project Structure

```
user-management-system/
├── server.js                 # Main server file
├── package.json             # Dependencies and scripts
├── README.md               # Project documentation
├── utils/
│   ├── logger.js           # Winston logger configuration
│   └── validation.js       # Validation utilities
├── database/
│   └── database.js         # Database configuration and operations
├── services/
│   └── userService.js      # Business logic layer
├── routes/
│   └── userRoutes.js       # API route handlers
├── data/                   # SQLite database files
└── logs/                   # Application logs
```

## Database Schema

### Managers Table
```sql
CREATE TABLE managers (
  manager_id TEXT PRIMARY KEY,
  is_active BOOLEAN DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Users Table
```sql
CREATE TABLE users (
  user_id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  mob_num TEXT NOT NULL UNIQUE,
  pan_num TEXT NOT NULL UNIQUE,
  manager_id TEXT NOT NULL,
  is_active BOOLEAN DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (manager_id) REFERENCES managers (manager_id)
);
```

## Installation and Setup

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation Steps

1. **Clone or download the project**
   ```bash
   # If using git
   git clone <repository-url>
   cd user-management-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the server**
   ```bash
   # Development mode with auto-restart
   npm run dev
   
   # Production mode
   npm start
   ```

4. **Verify the server is running**
   - Server will start on port 3000 (or PORT environment variable)
   - Health check: `http://localhost:3000/health`
   - API Base URL: `http://localhost:3000/api`

## API Endpoints

### 1. Create User
**Endpoint:** `POST /api/create_user`

**Payload:**
```json
{
  "full_name": "John Doe",
  "mob_num": "+911234567890",
  "pan_num": "ABCDE1234F",
  "manager_id": "uuid-v4"
}
```

**Validations:**
- `full_name`: Required, non-empty string
- `mob_num`: Valid 10-digit mobile number (handles +91, 0 prefixes)
- `pan_num`: Valid PAN format (ABCDE1234F)
- `manager_id`: Valid UUID v4, must exist in managers table and be active

**Response:**
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "user_id": "generated-uuid",
    "full_name": "John Doe",
    "mob_num": "1234567890",
    "pan_num": "ABCDE1234F",
    "manager_id": "uuid-v4",
    "created_at": "2024-01-01T00:00:00.000Z"
  }
}
```

### 2. Get Users
**Endpoint:** `POST /api/get_users`

**Payload (Optional):**
```json
{
  "user_id": "uuid-v4",
  "mob_num": "1234567890",
  "manager_id": "uuid-v4"
}
```

**Functionality:**
- Returns all users if no filters provided
- Returns specific user when `user_id` or `mob_num` provided
- Returns all users managed by specific manager when `manager_id` provided

**Response:**
```json
{
  "success": true,
  "message": "Users retrieved successfully",
  "data": {
    "users": [
      {
        "user_id": "uuid-v4",
        "full_name": "John Doe",
        "mob_num": "1234567890",
        "pan_num": "ABCDE1234F",
        "manager_id": "uuid-v4",
        "is_active": 1,
        "created_at": "2024-01-01T00:00:00.000Z",
        "updated_at": "2024-01-01T00:00:00.000Z",
        "manager_active": 1
      }
    ],
    "count": 1
  }
}
```

### 3. Delete User
**Endpoint:** `POST /api/delete_user`

**Payload:**
```json
{
  "user_id": "uuid-v4",
  "mob_num": "1234567890"
}
```

**Functionality:**
- Soft delete (sets `is_active = false`)
- Requires either `user_id` or `mob_num`

**Response:**
```json
{
  "success": true,
  "message": "User deleted successfully",
  "data": {
    "user_id": "uuid-v4"
  }
}
```

### 4. Update User
**Endpoint:** `POST /api/update_user`

**Payload:**
```json
{
  "user_ids": ["uuid-v4", "uuid-v4"],
  "update_data": {
    "full_name": "Jane Doe",
    "mob_num": "0987654321",
    "pan_num": "FGHIJ6789K",
    "manager_id": "uuid-v4"
  }
}
```

**Functionality:**
- Bulk update multiple users
- Validates all fields before updating
- Handles manager changes with validation
- Returns detailed results for each user

**Response:**
```json
{
  "success": true,
  "message": "Users updated successfully",
  "data": {
    "updated": [
      {
        "user_id": "uuid-v4",
        "message": "User updated successfully"
      }
    ],
    "total_requested": 2,
    "successfully_updated": 1,
    "failed_updates": 1,
    "errors": [
      "User not found: invalid-uuid"
    ]
  }
}
```

### 5. Get Managers (Utility Endpoint)
**Endpoint:** `GET /api/managers`

**Response:**
```json
{
  "success": true,
  "message": "Managers retrieved successfully",
  "data": {
    "managers": [
      {
        "manager_id": "uuid-v4",
        "is_active": 1,
        "created_at": "2024-01-01T00:00:00.000Z",
        "updated_at": "2024-01-01T00:00:00.000Z"
      }
    ],
    "count": 1
  }
}
```

## Validation Rules

### Mobile Number Validation
- Accepts formats: `1234567890`, `+911234567890`, `091234567890`
- Normalizes to 10-digit format
- Validates digits only
- Ensures uniqueness across users

### PAN Number Validation
- Format: `ABCDE1234F` (5 letters + 4 digits + 1 letter)
- Converts to uppercase
- Removes spaces
- Ensures uniqueness across users

### UUID Validation
- Validates UUID v4 format
- Used for `user_id` and `manager_id` fields

## Error Handling

The application provides comprehensive error handling with appropriate HTTP status codes:

- **400 Bad Request**: Validation errors, duplicate data, invalid manager
- **404 Not Found**: User not found for delete/update operations
- **500 Internal Server Error**: Database errors, unexpected issues

All errors include meaningful messages and are logged for debugging.

## Logging

The application uses Winston for logging with the following features:

- **File Logging**: Separate files for errors and combined logs
- **Console Logging**: Development mode only
- **Structured Logging**: JSON format with timestamps
- **Log Rotation**: 5MB file size limit with 5 files max

Log files are stored in the `logs/` directory:
- `error.log`: Error-level logs only
- `combined.log`: All log levels

## Security Features

- **Helmet**: Security headers
- **CORS**: Cross-origin resource sharing
- **Rate Limiting**: 100 requests per 15 minutes per IP
- **Input Validation**: Comprehensive validation for all inputs
- **SQL Injection Protection**: Parameterized queries

## Testing the API

### Using curl

1. **Get available managers:**
   ```bash
   curl -X GET http://localhost:3000/api/managers
   ```

2. **Create a user:**
   ```bash
   curl -X POST http://localhost:3000/api/create_user \
     -H "Content-Type: application/json" \
     -d '{
       "full_name": "John Doe",
       "mob_num": "+911234567890",
       "pan_num": "ABCDE1234F",
       "manager_id": "MANAGER-UUID-HERE"
     }'
   ```

3. **Get all users:**
   ```bash
   curl -X POST http://localhost:3000/api/get_users \
     -H "Content-Type: application/json" \
     -d '{}'
   ```

4. **Get specific user:**
   ```bash
   curl -X POST http://localhost:3000/api/get_users \
     -H "Content-Type: application/json" \
     -d '{"user_id": "USER-UUID-HERE"}'
   ```

5. **Update user:**
   ```bash
   curl -X POST http://localhost:3000/api/update_user \
     -H "Content-Type: application/json" \
     -d '{
       "user_ids": ["USER-UUID-HERE"],
       "update_data": {
         "full_name": "Jane Doe"
       }
     }'
   ```

6. **Delete user:**
   ```bash
   curl -X POST http://localhost:3000/api/delete_user \
     -H "Content-Type: application/json" \
     -d '{"user_id": "USER-UUID-HERE"}'
   ```

### Using Postman or similar tools

Import the following collection or create requests manually using the endpoint details above.

## Environment Variables

- `PORT`: Server port (default: 3000)
- `NODE_ENV`: Environment mode (development/production)
- `LOG_LEVEL`: Logging level (default: info)

## Dependencies

### Production Dependencies
- `express`: Web framework
- `sqlite3`: SQLite database driver
- `uuid`: UUID generation
- `winston`: Logging library
- `cors`: Cross-origin resource sharing
- `helmet`: Security headers
- `express-rate-limit`: Rate limiting

### Development Dependencies
- `nodemon`: Auto-restart for development

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

For issues and questions, please create an issue in the repository or contact the development team.
