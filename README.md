# Event Ticket Booking System

A full-stack Event Ticket Booking System built using **React, TypeScript, Node.js, Express, Prisma ORM, and SQLite**.

The application allows users to browse upcoming events, search and filter events, book tickets, and manage their bookings. It also provides administrative functionality for creating and managing events and seat availability.

## Features

### User Authentication
- User registration and login.
- JWT-based authentication.
- Role-based access control for users and administrators.
- Persistent authentication across page refreshes.

### Event Management
- View upcoming events.
- Search events by name, venue, and category.
- Filter events by date range and price range.
- View event details, including venue, category, date, ticket price, and available seats.
- Admins can create, update, and delete events.
- Admins can add seats to existing events.
- Unique event codes are enforced.

### Ticket Booking
- Authenticated users can book tickets for upcoming events.
- Users can select the number of tickets.
- Total booking price is calculated automatically.
- Available seats are updated after successful bookings.
- Booking records retain the ticket price at the time of booking.
- Users can view their booking history.
- Users can cancel their own bookings before the event starts.
- Cancelled tickets are returned to the event's available seat count.

### Validation and Business Rules
- Ticket quantity must be a positive whole number.
- Booking is rejected when requested tickets exceed available seats.
- Past or already-started events cannot be booked.
- Users cannot cancel another user's booking.
- A booking cannot be cancelled more than once.
- Cancelled bookings cannot be cancelled again.
- Event deletion is protected when existing bookings prevent it.

## Technology Stack

### Backend
- Node.js
- TypeScript
- Express.js
- Prisma ORM
- SQLite
- JSON Web Tokens (JWT)
- bcryptjs
- Zod

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios
- Lucide React

### Testing
- Vitest
- Supertest

### Development Tools
- Git and GitHub
- Visual Studio Code
- GitHub Copilot
- ChatGPT

## Project Structure

```text
event-ticket-booking/
│
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── scripts/
│   ├── src/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   ├── prisma7.config.ts
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   └── utils/
│   └── package.json
│
├── screenshots/
├── prompts/
├── README.md
└── .gitignore
```

## Getting Started

### Prerequisites

Make sure the following are installed:

- Node.js (v22 or compatible)
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Amritanshuyadw/event-ticket-booking.git
cd event-ticket-booking
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory and configure the following environment variables:

```env
PORT=3000
DATABASE_URL="file:./dev.db"
JWT_SECRET=your_secret_key
```

Replace `your_secret_key` with a strong, randomly generated secret.

**Important:** Never commit `.env` files or expose actual credentials in the repository.

Generate the Prisma client and apply database migrations:

```bash
npx prisma generate
npx prisma migrate dev
```

Start the backend development server:

```bash
npm run dev
```

The backend will run at:

```text
http://localhost:3000
```

The health endpoint can be used to verify that the backend is running:

```text
http://localhost:3000/api/health
```

### 3. Frontend Setup

Open another terminal from the project root and navigate to the frontend directory:

```bash
cd frontend
npm install
```

Create a `.env` file inside the `frontend` directory:

```env
VITE_API_BASE_URL=http://localhost:3000
```

Start the frontend development server:

```bash
npm run dev
```

Vite will display the local frontend URL in the terminal, typically:

```text
http://localhost:5173
```

Open this URL in your browser to use the application.

## API Documentation

All API endpoints are prefixed with `/api`.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Log in a user |

### Events

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/events` | Public | Get upcoming events |
| GET | `/events/search` | Public | Search and filter events |
| POST | `/events` | Admin | Create an event |
| PUT | `/events/:id` | Admin | Update an event |
| DELETE | `/events/:id` | Admin | Delete an event |
| POST | `/events/:id/add-seats` | Admin | Add seats to an event |
| POST | `/events/:id/book` | Authenticated | Book event tickets |

### Bookings

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/bookings/me` | Authenticated | Get the logged-in user's bookings |
| POST | `/bookings/:id/cancel` | Booking owner | Cancel a booking |

### Example Request Bodies

**Register a user**

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Book tickets**

```json
{
  "tickets": 2
}
```

**Add seats to an event (Admin)**

```json
{
  "additionalSeats": 50
}
```

Protected endpoints require a valid JWT access token.

## Running Tests

Navigate to the backend directory:

```bash
cd backend
npm test
```

The backend test suite uses Vitest and Supertest to verify API behaviour, authentication, authorization, and business rules.

### Test Results

The completed backend automated test suite contains:

- **9 test files**
- **51 passing tests**

Additional integration testing covered:

- User registration and login.
- JWT authentication and authorization.
- Event listing and searching.
- Event creation, editing, deletion, and seat management.
- Ticket booking and cancellation.
- Insufficient seat availability.
- Invalid ticket quantities.
- Booking past events.
- Booking ownership and cancellation restrictions.
- Frontend and backend communication.

The frontend production build was also verified successfully using:

```bash
cd frontend
npm run build
```

**Note:** The integration tests were performed using an isolated test database to avoid modifying the development database.

## Screenshots

Screenshots of the application are included below.

## Screenshots

### 1. Events Homepage

Browse upcoming events, view ticket prices, check seat availability, and search for events.

![Events Homepage](screenshots/homepage.png)

### 2. Events Page

Logged-in users can browse upcoming events and navigate to their bookings.

![Events Page](screenshots/events.png)

### 3. User Authentication

Login page:

![Login Page](screenshots/login.png)

Registration page:

![Registration Page](screenshots/register.png)

### 4. Event Details and Ticket Booking

View event information, select the number of tickets, and confirm bookings.

![Event Details](screenshots/event-details.png)

### 5. My Bookings

View booking history, ticket details, booking status, and available cancellation options.

![My Bookings](screenshots/my-bookings.png)

### 6. Admin Dashboard

Administrators can create, update, delete events, and manage available seats.

![Admin Dashboard](screenshots/admin-dashboard.png)

## My AI Usage

I designed the architecture, data model and business rules for this project myself, and used AI tools as assistants for learning unfamiliar technologies, polishing the UI design, and cross-checking my testing. I wrote and reviewed the core logic, and every AI suggestion was read, tested and modified before it went into the codebase.

### Tools Used

**ChatGPT**

- **Learning new tools in my stack.** I already had experience with Node.js, Express, REST APIs, React and SQL/MongoDB from my internship and projects. The technologies new to me were TypeScript, Prisma ORM with SQLite, Zod, and Vitest/Supertest. I used ChatGPT to understand how they differ from what I already knew (for example, Prisma's schema-first modelling and migrations compared to the CDS and PyMongo approaches I had used) and to learn their idioms.
- **Design discussion.** After drafting the design myself, I used it as a sounding board for tradeoffs: how to keep seat counts consistent when booking and cancelling (transactions, preventing overselling), how to structure services and middleware, and how to apply the validation and authorization rules from the spec.
- **Debugging.** I used it to interpret TypeScript compiler errors and Prisma error messages, then fixed the issues in my own code.
- **Test planning.** I used it to brainstorm edge cases for the business rules (invalid ticket counts, past events, double cancellation, cancelling another user's booking, duplicate event codes), then wrote the tests and implementation myself.
- **Frontend help.** I used it for occasional frontend questions, such as TypeScript typing in React components and structuring Axios calls. I also used it to help prepare the prompts for the integration-testing pass described below.

**GitHub Copilot**

- **Frontend design.** I used Copilot for the visual design layer: Tailwind styling, responsive layouts, and polish on the event cards and forms. I reviewed and adjusted its suggestions to fit the UX I wanted.
- **Integration testing.** I used Copilot in agent mode to run through end-to-end flows across frontend and backend (register, login, book, cancel, admin actions) and flag problems, which I then investigated and fixed myself.

### Reflection

Coming into this project I was comfortable with backend development, REST APIs and React. What AI changed was how quickly I could pick up TypeScript, Prisma, Zod and Vitest and apply them properly, not the work of designing and building the system. Having ChatGPT explain unfamiliar APIs and error messages cut the time I would have spent in documentation, and Copilot let me spend more of my time on behaviour and user flows rather than repetitive styling.

AI output was not treated as correct by default. Generated suggestions can miss edge cases or fit the spec only loosely, so I checked them against the business rules in the brief, ran the automated test suite after each change, and manually verified the main user flows. Where AI-generated code was wrong or unclear, I rewrote or discarded it. Because I had to understand each piece well enough to review it, I can explain and defend the design and implementation decisions in this repository.

Overall, AI worked best for me as a learning aid and a design-polish accelerator, while architecture, business logic, and the final quality bar stayed my responsibility.

## Future Improvements

- Deploy the application to a cloud platform.
- Add automated frontend testing.
- Improve responsive design and accessibility.
- Introduce pagination for event listings.
- Add email notifications for bookings and cancellations.

## Repository

GitHub: https://github.com/Amritanshuyadw/event-ticket-booking

---

**Built as a full-stack development TDD Kata project.**