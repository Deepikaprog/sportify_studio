
# 🏆 Sportify Studio

### Custom Sports Jersey E-Commerce and Design Platform

Sportify Studio is a full-stack web application inspired by
Spized, designed to provide an interactive sports jersey
customisation and online shopping experience.

## Project Objective

To develop a user-friendly platform where customers can
design personalised sports jerseys, preview their designs,
place orders and track order status.

## Features

- Responsive homepage
- Sports category selection
- Product catalogue
- Product search, sorting and filtering
- User registration and login
- Jersey colour customisation
- Player name and number customisation
- Live 2D jersey preview
- Dynamic price calculation
- Shopping cart
- Demo checkout
- Order history and tracking
- Admin dashboard and order management

## Technologies Used

| Layer | Technology |
|---|---|
| Frontend | React.js, Vite |
| Styling | CSS |
| Backend | Node.js, Express.js |
| Database | MySQL |
| Authentication | JWT, bcrypt |
| Icons | Lucide React |
| Animation | Framer Motion |
| Version Control | Git and GitHub |

## System Architecture

Frontend (React)
        |
        v
REST API (Node.js + Express)
        |
        v
MySQL Database

## Prerequisites

- Node.js
- npm
- Git
- MySQL Server
- MySQL Workbench
- Visual Studio Code (recommended)

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Deepikaprog/sportify_studio.git
cd sportify_studio
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Set up the database

Open MySQL Workbench and execute:

backend/database/schema.sql

This creates the sportify_studio database and required tables.

### 4. Configure the backend

```bash
cd backend
npm install
```

Create a .env file using .env.example as a reference.

Configure your own MySQL credentials and JWT secret.

Generate a unique JWT secret using:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Never commit the actual .env file to GitHub.

### 5. Start the backend

From the backend directory:

```bash
node server.js
```

Backend URL: http://localhost:5000

### 6. Start the frontend

Open another terminal in the main project directory:

```bash
npm run dev
```

Frontend URL: http://localhost:5173

## Admin Access

Register an account through the application.

Using MySQL Workbench, assign the admin role to your
registered account:

```sql
USE sportify_studio;

UPDATE users
SET role = 'admin'
WHERE email = 'YOUR_REGISTERED_EMAIL';
```

Logout and login again to access the Admin Dashboard.

## Project Structure

```text
sportify-studio/
├── backend/
│   ├── database/
│   │   └── schema.sql
│   ├── .env.example
│   ├── products.js
│   ├── server.js
│   └── package.json
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   ├── context/
│   ├── data/
│   ├── pages/
│   ├── App.jsx
│   ├── App.css
│   └── main.jsx
├── .gitignore
├── package.json
└── README.md
```

## Team Members

| S.No | Name |
|---|---|
| 1 | Deepika |
| 2 | Dayabari |
| 3 | Sivaperumal |
| 4 | Elancheran |
| 5 | Kowshik |

## Institution

Knowledge Institute of Technology

Department of Computer Science and Engineering

## Future Enhancements

- Interactive 3D jersey configurator
- Real payment gateway integration
- AI-powered jersey design recommendations
- Email notifications
- Advanced inventory management
- Cloud deployment

## Reference Website

https://www.spized.com/en

## Project Status

Under Development

Developed for academic and educational purposes.

Online payments are simulated for demonstration purposes.
No real financial transactions are processed.
