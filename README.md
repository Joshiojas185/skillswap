# SkillSwap Community App

A full-stack skill exchange platform built with React, TypeScript, Node.js, and MySQL.

## Features

- **Google OAuth 2.0 Authentication** - Secure login with Google accounts
- **Skill Exchange Posts** - Create and browse skill exchange opportunities
- **Match System** - Propose and manage skill exchange matches
- **Real-time Messaging** - Chat with matched users
- **Reputation System** - Rate and review completed exchanges
- **Notifications** - Stay updated on matches and messages
- **Dashboard** - Overview of your activity and statistics

## Tech Stack

### Frontend
- React 18 with TypeScript
- Vite for build tooling
- Tailwind CSS for styling
- Lucide React for icons
- Google OAuth 2.0 integration

### Backend
- Node.js with Express
- MySQL database with mysql2
- JWT authentication
- Google Auth Library
- CORS enabled

## Setup Instructions

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the backend directory with the following variables:
   ```env
   PORT=5000
   DB_HOST=localhost
   DB_USER=your_mysql_username
   DB_PASSWORD=your_mysql_password
   DB_NAME=skillswap5
   GOOGLE_CLIENT_ID=your_google_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   JWT_SECRET=your_super_secret_jwt_key_change_in_production
   ```

4. Set up your MySQL database with the required tables (see database schema below)

5. Start the backend server:
   ```bash
   npm run dev
   ```

### Frontend Setup

1. Navigate to the project directory:
   ```bash
   cd project
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the project directory:
   ```env
   VITE_GOOGLE_CLIENT_ID=your_google_client_id_here
   VITE_API_BASE_URL=http://localhost:5000/api
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

### Google OAuth Setup

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google+ API
4. Go to "Credentials" and create OAuth 2.0 Client IDs
5. Add authorized redirect URIs:
   - For development: `http://localhost:3000` (or your frontend port)
   - For production: your production domain
6. Copy the Client ID and Client Secret to your environment files

## Database Schema

The application uses the following MySQL tables:

- **User** - User profiles and authentication
- **Posts** - Skill exchange posts
- **Matches** - Match proposals and status
- **Messages** - Chat messages between matched users
- **Feedback** - Ratings and reviews
- **Notifications** - User notifications

## API Endpoints

### Authentication
- `POST /api/auth/google` - Google OAuth authentication

### User Profile
- `GET /api/user/profile` - Get current user profile
- `PUT /api/user/profile` - Update user profile
- `GET /api/user/:id` - Get public user profile

### Posts
- `POST /api/posts` - Create a new post
- `GET /api/posts/my` - Get user's posts
- `GET /api/posts` - Search posts
- `GET /api/posts/:id` - Get specific post
- `PUT /api/posts/:id/status` - Update post status

### Matches
- `POST /api/posts/:id/propose` - Propose a match
- `PUT /api/matches/:id/respond` - Accept/reject proposal
- `GET /api/matches` - Get user's matches
- `PUT /api/matches/:id/status` - Update match status

### Messages
- `GET /api/matches/:id/messages` - Get match messages
- `POST /api/matches/:id/messages` - Send message

### Feedback
- `POST /api/matches/:id/feedback` - Submit feedback

### Notifications
- `GET /api/notifications` - Get notifications
- `PUT /api/notifications/:id/read` - Mark notification as read
- `PUT /api/notifications/read-all` - Mark all notifications as read

### Dashboard
- `GET /api/dashboard` - Get dashboard statistics

## Development

### Running in Development Mode

1. Start the backend server:
   ```bash
   cd backend
   npm run dev
   ```

2. Start the frontend development server:
   ```bash
   cd project
   npm run dev
   ```

3. Open your browser to `http://localhost:5173` (or the port shown in terminal)

### Building for Production

1. Build the frontend:
   ```bash
   cd project
   npm run build
   ```

2. The built files will be in the `dist` directory

## Environment Variables

### Backend (.env)
- `PORT` - Server port (default: 5000)
- `DB_HOST` - MySQL host
- `DB_USER` - MySQL username
- `DB_PASSWORD` - MySQL password
- `DB_NAME` - Database name
- `GOOGLE_CLIENT_ID` - Google OAuth client ID
- `GOOGLE_CLIENT_SECRET` - Google OAuth client secret
- `JWT_SECRET` - JWT signing secret

### Frontend (.env)
- `VITE_GOOGLE_CLIENT_ID` - Google OAuth client ID
- `VITE_API_BASE_URL` - Backend API URL

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.
