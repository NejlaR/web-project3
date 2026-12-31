# Aurora Shoes

Aurora Shoes is a single-page web application for an online shoe shop.
It is designed for browsing shoes, categories and reviews,
placing orders and managing customer profiles.

## Milestone 5

**[Open Aurora Shoes](https://aurora-shoes-nejla.onrender.com/frontend/)** on Render. The first visit after inactivity may take 50 seconds or longer.

| Demo role | Email | Password |
| --- | --- | --- |
| Customer | customer@aurora.example | AuroraShop5! |
| Admin | admin@aurora.example | AuroraAdmin5! |

These credentials apply to a fresh import of database/aurora_shoes.sql. Existing databases are unchanged.
Use only disposable course data. Anyone with the demo admin credentials can change or delete records.

### How the code works

- Views contain markup. Controllers in app.js and dashboard.js handle events and render results. Only frontend/assets/js/services/apiService.js sends AJAX requests to the backend and attaches the session token.
- HTML constraints and validation.js check required values, lengths, email format and numeric limits. PHP services validate input independently. Passwords have an 8–72 byte limit.
- To check validation, try a blank name, malformed email, short password, negative stock and a rating of 6. Repeat invalid requests directly against the API to verify server rejection.

### Docker deployment

1. Use the TiDB Cloud MySQL-compatible endpoint on port 4000 with MYSQLDATABASE=aurora_shoes. The container verifies the server certificate using the system CA bundle. Allow the web service outbound addresses in TiDB. Use a dedicated database user. Existing tables skip the initial import.
2. Build the root Dockerfile from the Milestone 5 branch. Set MYSQLHOST, MYSQLPORT, MYSQLDATABASE, MYSQLUSER and MYSQLPASSWORD from the database service. Set JWT_SECRET to a private 64-character hex value generated with openssl rand -hex 32.
3. Route HTTPS to container port 80. The startup script imports the schema and sample data only if the selected database has no tables. The root redirects to /frontend/.
4. Verify both logins, customer access restrictions, the product list and /backend/currency/convert?amount=10&from=EUR&to=USD on the public domain. Record the verified URL above.

## Milestone 1

- Static frontend pages.
- SPA navigation using jQuery SPApp.
- Responsive design using Bootstrap and custom CSS.
- Separate frontend and backend folders.
- ER diagram with six entities.
- Project and AI usage documentation.

Milestone 1 used sample data and static forms.

## Milestone 2

The local MySQL/MariaDB database contains six tables:
users, categories, products, orders, order_items and reviews.

The schema includes primary keys, foreign keys and constraints.
Sample data for all six tables is included in database/aurora_shoes.sql.
A database export is available in database/aurora_shoes_export.sql.

The PHP backend uses PDO prepared statements, a shared BaseDAO
and a DAO class for each table. 

Read checks passed using test_daos.php.
Create, read, update and delete checks passed for all six entities
using test_crud.php. The CRUD test rolls back its changes.

The SQL export was successfully imported into a separate test database.

## Relationships and roles

A user can have many orders and reviews.
A category contains products.
Orders contain order items, each linked to a product.
Each review belongs to a user and a product.

Application roles are customer and admin.
The seed database includes users for both roles. Use known local test credentials or create dedicated local test accounts.

## Local setup

1. Start MySQL in XAMPP.
2. Create an empty database named aurora_shoes, select it,
   and import database/aurora_shoes_export.sql.
3. Copy backend/config/config.example.php to backend/config/config.php.
4. Enter your local database credentials in config.php and set JWT_SECRET()
   to a random 64-character hexadecimal string. Generate it with
   C:/xampp/php/php.exe -r 'echo bin2hex(random_bytes(32)), PHP_EOL;'.
   This file is excluded from Git.
5. Open a terminal in backend and run composer install.
6. Start Apache in XAMPP.
7. Open http://localhost/web-project3/frontend/ for the application
   or the Swagger URL below to test the API.

The project is served from C:\xampp\htdocs\web-project3.

Import the export only into a fresh database.
Use an account with permission to create tables and import data.
The account used by PHP needs SELECT, INSERT, UPDATE and DELETE
permissions on aurora_shoes.

Run the checks from the project root:

```powershell
& "C:\xampp\php\php.exe" backend/test_connection.php
& "C:\xampp\php\php.exe" backend/test_daos.php
& "C:\xampp\php\php.exe" backend/test_crud.php
```

## Database diagram

![Database ER diagram](database/database.png)

## AI documentation

- AGENTS.md — project architecture and rules.
- docs/AI_LOG.md — AI assistance, prompts and corrections.

## Milestone 3

Added services with validation and FlightPHP CRUD routes
for all six entities.

Routes call services, services apply business rules,
and DAO classes access the database using PDO.

Implemented:
- Category name validation and duplicate-name checks.
- Product price, stock and category checks.
- User validation and password hashing.
- Order and order item validation.
- Automatic order total calculation in a transaction.
- Review ratings between 1 and 5.

User responses do not include password hashes.

### API documentation

OpenAPI documentation is generated from annotations in route files.
Swagger UI documents 32 operations, including the API status
and currency conversion endpoints.

With Apache and MySQL running, open:
http://localhost/web-project3/backend/public/v1/docs/index.html

### External API

CurrencyService calls the Frankfurter API to obtain exchange rates.
It supports EUR, USD and GBP and does not require an API key.

Example:
http://localhost/web-project3/backend/currency/convert?amount=99.90&from=EUR&to=USD

The service uses connection and request timeouts.
If the external API fails, the endpoint returns a JSON message
with status 503 and writes the failure to backend/logs/error.log.

### Verification

- CRUD requests were tested for all six entities.
- Order totals were checked after adding, updating and deleting items.
- Invalid input returned status 400 in the tested cases.
- Deleting a missing category returned status 404.
- Swagger successfully sent requests to the local API.
- Currency conversion worked with the external API.
- Disconnecting the internet produced an error response and log entry.
- Conversion worked again after restoring the connection.

## Milestone 4

- Registration and login use password hashes and a signed JWT that expires after one hour.
- Customers can view the catalogue, read reviews and look up their own orders and order items.
- Admins can manage users, categories, products, reviews, orders and order items in the browser.
- The navigation reflects the signed-in user's role. Logout removes the token from the browser session.
- Product prices can be displayed in EUR, USD or GBP using Frankfurter. If conversion fails, the catalogue keeps showing EUR prices.
- API requests and authentication and currency events are recorded in backend/logs/info.log. Rejected requests and application errors are recorded in backend/logs/error.log.

### Local verification

1. Register a customer from the browser and sign in.
2. Open Profile and Orders, then visit Dashboard directly. A customer should see Access denied.
3. Sign in with a local admin account. Open Dashboard to manage users, products, reviews, orders and order items. Manage categories on the Categories page.
4. Convert catalogue prices to USD or GBP.
5. Check backend/logs/info.log and backend/logs/error.log after the tests.

Local accounts used during development included milestone4-test@example.com as a customer and milestone4-admin@example.com as an admin. These accounts were created in the local development database.
