# Shopora — Full-Stack E-Commerce Platform

A full-stack e-commerce application with a customer storefront and an admin dashboard. Haat lets customers browse products, manage a cart, place orders, and track their purchases. Administrators can manage products, categories, and order statuses.

## Features

### Customer
- Browse products and view product details and images.
- Search, filter, sort, and paginate the product listing.
- Register, log in, and manage an authenticated session.
- Add products to the cart, update quantities, and remove items.
- Checkout, view order history, and cancel eligible orders.

### Admin
- Admin dashboard for product, category, and order management.
- Create, update, and delete products.
- Upload product images through Cloudinary.
- Create, update, and delete categories.
- View orders and update their statuses.

### Application
- React-based responsive storefront and admin interface.
- REST API built with Node.js and Express.
- MongoDB data persistence with Mongoose.
- JWT-based authentication, refresh tokens, and password hashing.
- Protected customer and admin routes.

## Tech Stack

| Area | Technologies |
|---|---|
| Frontend | React 18, Vite, React Router, Tailwind CSS, Axios, Lucide React |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens, bcrypt, cookies |
| Image storage | Cloudinary, Multer |

## Project Structure

```text
Haat/
├── backend/
│   ├── public/
│   └── src/
│       ├── controllers/    # Request handlers
│       ├── db/             # Database connection
│       ├── middlewares/    # Authentication and file upload
│       ├── models/         # Mongoose models
│       ├── routes/         # REST API routes
│       ├── utils/          # API helpers and Cloudinary setup
│       ├── app.js
│       ├── constants.js
│       └── index.js
│
└── haat-frontend/
    ├── src/
    │   ├── api/            # Axios instance and API services
    │   ├── components/     # Reusable UI components
    │   ├── context/        # Auth, cart, category and toast state
    │   ├── hooks/
    │   ├── pages/          # Storefront, product, orders and admin pages
    │   └── utils/
    ├── index.html
    └── vite.config.js
```

## Getting Started

### Prerequisites

Make sure you have the following installed or available:
- [Node.js](https://nodejs.org/) (with npm)
- [MongoDB](https://www.mongodb.com/) local instance or MongoDB Atlas database
- [Cloudinary](https://cloudinary.com/) account for image uploads

### 1. Clone the repository

```bash
git clone https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
cd YOUR-REPOSITORY
```

Replace the repository URL with your GitHub repository URL.

### 2. Configure and run the backend

```bash
cd backend
npm install
```

Create a `.env` file in the `backend` directory. Use the following template and add your own credentials:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/ecommerce
CORS_ORIGIN=http://localhost:5173
NODE_ENV=development

ACCESS_TOKEN_SECRET=replace_with_a_strong_secret
ACCESS_TOKEN_EXPIRY=1d

REFRESH_TOKEN_SECRET=replace_with_another_strong_secret
REFRESH_TOKEN_EXPIRY=10d

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Start the backend development server:

```bash
npm run dev
```

The backend runs on `http://localhost:3000` by default.

### 3. Configure and run the frontend

Open a second terminal from the repository root:

```bash
cd haat-frontend
npm install
```

Create a `.env` file in `haat-frontend` with:

```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

Start the frontend development server:

```bash
npm run dev
```

Vite will show the local URL in the terminal (normally `http://localhost:5173`).

## API Overview

The backend API base URL is `http://localhost:3000/api/v1`.

| Resource | Endpoint | Purpose |
|---|---|---|
| Users | `/users/register` | Register a user |
| Users | `/users/login` | Log in |
| Users | `/users/logout` | Log out (authenticated) |
| Users | `/users/current-user` | Get the current user (authenticated) |
| Users | `/users/refresh-token` | Refresh the access token |
| Categories | `/categories` | List categories; admin can create |
| Categories | `/categories/:categoryId` | Admin update or delete |
| Products | `/products` | List products; admin can create |
| Products | `/products/:productId` | Get a product; admin can update or delete |
| Cart | `/cart` | Get the authenticated user's cart |
| Cart | `/cart/item/:productId` | Add/update or remove a cart item |
| Cart | `/cart/clear` | Clear the authenticated user's cart |
| Orders | `/orders/checkout` | Place an order |
| Orders | `/orders/my-orders` | Get the user's orders |
| Orders | `/orders/:orderId` | Get an order |
| Orders | `/orders/:orderId/cancel` | Cancel the user's order |
| Orders | `/orders/admin/all` | Admin: list all orders |
| Orders | `/orders/admin/:orderId/status` | Admin: update order status |

Admin endpoints require an authenticated account with the admin role. Cart and order endpoints also require authentication as indicated by the backend routes.

## Available Scripts

### Backend (`backend/`)

| Command | Description |
|---|---|
| `npm run dev` | Start the server with Nodemon |
| `npm start` | Start the server with Node.js |

### Frontend (`haat-frontend/`)

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build locally |

## Security Notes

- Do not commit `.env` files, database credentials, JWT secrets, or Cloudinary keys.
- Keep your real environment variables private and use strong, unique token secrets.
- Configure `CORS_ORIGIN` to match the frontend origin you use.
- The frontend environment variable must use the `VITE_` prefix to be exposed to Vite client code. Never put private secrets in frontend environment variables.

## Screenshots

_Add screenshots of the storefront, product details, cart, and admin dashboard here when available._

## Future Improvements

- Add automated tests for frontend and backend flows.
- Add payment gateway integration.
- Improve deployment and production monitoring documentation.

## Author

**Henil Kanthariya**

---

If you find this project useful, consider giving the repository a ⭐ on GitHub!
