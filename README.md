# Campus Bites

Campus Bites is a restaurant review web application for Ontario Tech University students. Students can share affordable meals near campus, including restaurant names, dishes, prices, ratings, and comments.

## Technologies

- Node.js and Express
- Express Generator
- EJS templates
- Angular and TypeScript
- HTML and CSS
- MongoDB Atlas and Mongoose
- Express sessions with MongoDB session storage
- bcryptjs for password hashing
- Git and GitHub
- Render for backend hosting
- Netlify for frontend hosting

## Main Features

- Homepage with the Campus Bites logo
- Responsive Angular frontend
- Student registration, login, and logout
- Persistent login sessions
- Dynamic navigation based on login status
- Restaurant review submission
- Required-field, price, and rating validation
- MongoDB database storage
- Display reviews with newest first
- Edit and delete reviews when logged in
- CSRF protection for requests that modify data
- Empty-state message when no reviews exist
- Express API connecting Angular to MongoDB
- Separate frontend and backend cloud deployments

## Running Locally

### Requirements

- Node.js 24 and npm
- MongoDB Atlas connection string
- Session secret containing at least 32 characters

### Backend (Express)

1. Clone the GitHub repository.
2. Open the project folder in Terminal.
3. Run `npm ci`.
4. Create a `.env` file in the project root.
5. Add the following environment variables:

   ```env
   MONGODB_URI=your_mongodb_atlas_connection_string
   SESSION_SECRET=your_long_random_session_secret
   ```

6. Run `npm start`.
7. Open http://localhost:3000.

### Frontend (Angular)

1. Keep the Express backend running.
2. Open a second Terminal window.
3. Run `cd frontend`.
4. Run `npm ci`.
5. Start Angular using:

   ```bash
   npm start -- --host 127.0.0.1 --port 4200 --proxy-config proxy.conf.json
   ```

6. Open http://127.0.0.1:4200.

The Angular development proxy forwards API and authentication
requests to the Express backend running on port 3000.

Do not commit `.env` files or share database credentials.

## Deployment

Campus Bites uses two separate cloud deployments with
MongoDB Atlas as the database.

### Angular Frontend — Netlify

https://infr3120-fall26-project.netlify.app

### Express Backend — Render

https://campus-bites-infr3120.onrender.com

### Backend Health Endpoint

https://campus-bites-infr3120.onrender.com/api/health

### Deployment Configuration

- Release branch: `final-release-authentication`
- Backend runtime: Node.js 24
- Backend start command: `npm start`
- Backend configuration: `render.yaml`
- Frontend build command: `npm ci && npm run build`
- Frontend configuration: `netlify.toml`
- Netlify redirects: `frontend/public/_redirects`
- Frontend output: `frontend/dist/campus-bites-client/browser`

Netlify forwards API, registration, login, and logout requests
to the Express backend hosted on Render.

The Render environment uses `NODE_ENV`, `NODE_VERSION`,
`MONGODB_URI`, and `SESSION_SECRET`.

Secret values are stored privately in Render and are not
committed to GitHub.

## Team Contributions

Ammar: Homepage, logo, styling, and layout.

Waseedullah: Review form and input validation.

Hamza: MongoDB model, persistence, review retrieval, ordering, empty-state handling, form-storage integration, testing, and cloud deployment.

## Code Sources and Acknowledgments

Course Materials:
- INFR3120U Web and Scripting Programming lecture examples
  and tutorials covering Express, EJS, MongoDB, and CRUD
  operations.

Development Assistance:
- OpenAI ChatGPT was used to assist with debugging,
  reviewing code, and Git integration
