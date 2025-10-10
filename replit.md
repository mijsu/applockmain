# Parental Control Child App

A React-based parental control application that provides a safe, controlled browsing environment for children with built-in time limits, usage tracking, and optional Firebase cloud sync.

## Overview

This app focuses on the child-side interface where kids can access pre-approved apps (like YouTube or games) within a controlled iframe environment. It features:

- **Time-based app access control** with visual progress indicators
- **Real-time usage tracking** that syncs every minute to Firebase and backend
- **Fake lock overlay** when time limits are exceeded
- **Local storage fallback** when Firebase is not configured
- **Dark mode support** for comfortable viewing

## Tech Stack

- **Frontend**: React with TypeScript, Wouter for routing
- **Styling**: Tailwind CSS with Shadcn UI components
- **State Management**: TanStack Query for server state
- **Backend**: Express.js with in-memory storage
- **Database (Optional)**: Firebase Firestore for cloud sync
- **Mobile**: Can be packaged with Capacitor for Android

## Key Features

### 1. App Dashboard
- Displays app cards with icons and time limits
- Visual progress bars showing remaining time
- Color-coded time warnings (green → amber → red)
- Responsive grid layout for all screen sizes

### 2. Usage Tracking
- Real-time minute-by-minute tracking
- Syncs to localStorage, Firebase, and backend API
- Persists across page reloads
- Daily usage logs per app

### 3. Time Limit Enforcement
- Configurable time limits per app
- Warning indicators at 15 minutes remaining
- Fake lock overlay when time runs out
- Prevents app access when locked

### 4. Firebase Integration (Optional)
The app works with or without Firebase configuration:
- **Without Firebase**: Uses localStorage for persistence
- **With Firebase**: Syncs usage logs to Firestore for cloud backup and monitoring

## Project Structure

```
/client
  /src
    /components
      AppCard.tsx           # Individual app card with time tracking
      AppIframe.tsx         # Iframe container with real-time sync
      DashboardHeader.tsx   # Header with child info and theme toggle
      LockOverlay.tsx       # Fullscreen lock when time limit reached
      EmptyState.tsx        # Empty states for various scenarios
    /pages
      Dashboard.tsx         # Main dashboard page
    /lib
      firebase.ts           # Firebase config and helper functions
      queryClient.ts        # TanStack Query setup
      
/server
  routes.ts               # API routes for apps and usage logs
  storage.ts              # In-memory storage with sample data

/shared
  schema.ts               # Data models and validation schemas
```

## API Endpoints

### Apps
- `GET /api/apps` - Get all available apps
- `GET /api/apps/:id` - Get specific app by ID

### Usage Logs
- `POST /api/usage` - Save usage log (body: { appId, date, minutesUsed })
- `GET /api/usage/:appId/:date` - Get usage log for app and date

## Firebase Configuration (Optional)

To enable Firebase Firestore sync, set these environment variables:

```
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-auth-domain
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-storage-bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
```

Without these variables, the app will work normally using only localStorage.

## Data Model

### Apps
```typescript
{
  id: string;
  name: string;
  icon: string;      // emoji or URL
  url: string;       // URL to load in iframe
  timeLimit: number; // minutes allowed per day
}
```

### Usage Logs
```typescript
{
  id: string;
  appId: string;
  date: string;         // YYYY-MM-DD format
  minutesUsed: number;
}
```

## How It Works

1. **Dashboard Load**: Fetches apps from backend API and loads today's usage from Firebase/localStorage
2. **App Access**: Child clicks "Open App" button to launch app in iframe
3. **Time Tracking**: 
   - Timer increments every minute
   - Saves to localStorage immediately
   - Syncs to Firebase and backend API in real-time
4. **Time Limit**: When limit reached, shows lock overlay and closes app
5. **Data Persistence**: Usage data persists across reloads via localStorage with cloud backup

## Sample Apps (Development)

The app comes pre-configured with these sample apps:
- **YouTube** (📺) - 60 minutes daily
- **Fun Games** (🎮) - 45 minutes daily  
- **Drawing** (🎨) - 30 minutes daily
- **Music** (🎵) - 90 minutes daily

## Running the Application

The app runs on port 5000 with both frontend and backend:

```bash
npm run dev
```

The Vite dev server serves the React frontend while Express handles the API routes.

## Building for Android (Future)

To package as an Android APK using Capacitor:

1. Build the React app: `npm run build`
2. Install Capacitor: `npm install @capacitor/core @capacitor/cli`
3. Initialize Capacitor: `npx cap init`
4. Add Android: `npx cap add android`
5. Copy build: `npx cap copy`
6. Open in Android Studio: `npx cap open android`

## Notes & Limitations

- **Fake Lock Only**: This is a UI-level lock within the React app, not a system-level restriction
- **Child Can Exit**: The child can close the browser or navigate away from the app
- **Timer Behavior**: Timer only runs when the app iframe is open
- **Firebase Optional**: App works fully without Firebase using localStorage
- **Development Focus**: Currently configured for development with sample data

## Future Enhancements

Potential features for production use:
- Parent dashboard for remote monitoring
- Real-time remote lock commands via Firebase
- Passcode unlock for emergency access
- Screen time reports and analytics
- Push notifications for time warnings
- Multi-child support with separate profiles
- App approval/blocking system

## Recent Changes

- ✅ Implemented data schema for apps and usage logs
- ✅ Added Firebase Firestore integration with fallback to localStorage
- ✅ Created storage layer with in-memory implementation
- ✅ Built API routes for apps and usage tracking
- ✅ Updated Dashboard to fetch apps from backend
- ✅ Added real-time usage sync every minute to Firebase and backend
- ✅ Fixed time tracking continuity across page reloads
- ✅ Added error handling with toast notifications

## User Preferences

- Clean, child-friendly interface with Material Design foundation
- Color-coded time warnings for easy understanding
- Dark mode support for evening use
- Large touch targets for accessibility
