# CT Result Portal

A full-stack result management portal for college class tests. Students can search their CT result by roll number and exam name, while the admin can securely manage result records from a protected dashboard.

## Features

- Student result search by roll number and exam name
- Subject-wise marks with total score calculation
- Single-admin registration flow
- Admin login/logout using HTTP-only JWT cookies
- Protected admin dashboard
- Create, read, update, and delete student results
- Search/filter records in the dashboard
- Responsive React UI for desktop and mobile screens

## Tech Stack

### Frontend

- React
- Vite
- React Router
- Axios
- Tailwind CSS
- React Icons

### Backend

- Node.js
- Express
- MongoDB
- Mongoose
- JSON Web Token
- bcryptjs
- cookie-parser
- CORS

## Project Structure

```text
CT-Result-Portal/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── app.js
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB local server or MongoDB Atlas connection string

### 1. Clone the repository

```bash
git clone <repository-url>
cd CT-Result-Portal
```

### 2. Configure the backend

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` folder:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/ct-result-portal
JWT_SECRET=replace_this_with_a_strong_secret
NODE_ENV=development
```

Start the backend server:

```bash
npm run dev
```

The API will run at:

```text
http://localhost:5000
```

### 3. Configure the frontend

Open a new terminal:

```bash
cd frontend
npm install
```

Optional: create a `.env` file inside the `frontend` folder if your backend URL is different:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

The app will run at:

```text
http://localhost:5173
```

## Available Scripts

### Backend

```bash
npm run dev
```

Runs the backend with nodemon.

```bash
npm start
```

Runs the backend with Node.js.

### Frontend

```bash
npm run dev
```

Starts the Vite development server.

```bash
npm run build
```

Creates a production build.

```bash
npm run preview
```

Previews the production build locally.

```bash
npm run lint
```

Runs Oxlint.

## API Endpoints

### Public

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/results/search?rollNumber=<roll>&examName=<exam>` | Search a student result |

### Admin Auth

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/admin/register` | Register the single admin |
| `POST` | `/api/admin/login` | Login admin and set auth cookie |
| `POST` | `/api/admin/logout` | Logout admin |

### Admin Results

These routes require the admin auth cookie.

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/admin/results` | Create a result |
| `GET` | `/api/admin/results` | Get all results |
| `PUT` | `/api/admin/results/:id` | Update a result |
| `DELETE` | `/api/admin/results/:id` | Delete a result |

## Result Data Format

Example payload for creating or updating a result:

```json
{
  "rollNumber": "21001",
  "studentName": "Amit Kumar",
  "examName": "CT-1",
  "semester": 4,
  "branch": "CSE",
  "subjects": [
    {
      "subjectCode": "CS401",
      "subjectName": "Database Management System",
      "marksObtained": 24,
      "maxMarks": 30
    },
    {
      "subjectCode": "CS402",
      "subjectName": "Operating System",
      "marksObtained": 26,
      "maxMarks": 30
    }
  ]
}
```

The backend automatically calculates `totalMarks` and `outOf` from the subject list.

## App Routes

| Path | Access | Description |
| --- | --- | --- |
| `/` | Public | Student result search page |
| `/admin/register` | Public | Admin registration page |
| `/admin/login` | Public | Admin login page |
| `/admin/dashboard` | Protected | Result management dashboard |

## Notes

- The system allows only one admin account.
- Admin authentication is stored in an HTTP-only cookie.
- Frontend requests use `withCredentials: true`, so the backend CORS configuration must allow the frontend origin.
- A student can have only one result for the same `rollNumber` and `examName` combination.

## Author

Built for a College CT Result Management System.
