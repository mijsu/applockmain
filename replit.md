
# Parental Control Child App

A React-based parental control application that provides a safe, controlled browsing environment for children with built-in time limits, usage tracking, and Firebase integration.

## Overview

This app focuses on the child-side interface where kids can access pre-approved apps (like YouTube or games) within a controlled iframe environment. It features:

- **Device pairing system** with pairing codes
- **Time-based app access control** with visual progress indicators
- **Real-time usage tracking** that syncs to localStorage and Firebase
- **Fake lock overlay** when time limits are exceeded
- **Remote lock capability** via Firebase Firestore
- **Dark mode support** for comfortable viewing

## Tech Stack

- **Frontend**: React with TypeScript, Wouter for routing
- **Styling**: Tailwind CSS with Shadcn UI components
- **State Management**: TanStack Query for server state
- **Backend**: Express.js with in-memory storage
- **Database**: Firebase Firestore for cloud sync (optional)
- **Mobile**: Can be packaged with Capacitor for Android

## Key Features

### 1. Device Pairing
- Children enter their name and a 6-digit pairing code from parent
- Each device gets a unique child ID
- Pairing info stored in Firestore (if available) and localStorage
- Guest mode available for testing without pairing

### 2. App Dashboard
- Displays app cards with icons and time limits
- Visual progress bars showing remaining time
- Color-coded time warnings (green → amber → red)
- Responsive grid layout for all screen sizes

### 3. Usage Tracking
- Real-time minute-by-minute tracking
- Syncs to localStorage, Firebase, and backend API
- Persists across page reloads
- Daily usage logs per app

### 4. Time Limit Enforcement
- Configurable time limits per app
- Warning indicators at 15 minutes remaining
- Fake lock overlay when time runs out
- Prevents app access when locked

### 5. Remote Lock Feature
- Parents can lock device remotely via Firestore
- Listens for lock/unlock commands in real-time
- Fullscreen lock overlay with parent message

### 6. Firebase Integration
The app works with or without Firebase:
- **Without Firebase**: Uses localStorage for persistence
- **With Firebase**: Syncs data to Firestore for cloud backup and remote control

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
      Login.tsx             # Device pairing page
    /hooks
      useRemoteLock.ts      # Hook for listening to remote lock commands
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

## Firebase Configuration

Firebase is configured with these credentials (already set up):

```javascript
apiKey: "AIzaSyDzXldTPEWBAwW7gbiyA-_34uXwirs2Ifw"
authDomain: "test123-3a081.firebaseapp.com"
projectId: "test123-3a081"
storageBucket: "test123-3a081.firebasestorage.app"
messagingSenderId: "530748822212"
appId: "1:530748822212:web:2e43b68ffbdc96b8a1ef91"
```

### Firestore Collections

The app uses these Firestore collections:

1. **/children/{childUid}** - Child profile data
   ```typescript
   {
     uid: string;
     name: string;
     pairingCode: string;
     pairedAt: string;
     isActive: boolean;
   }
   ```

2. **/usageLogs/{logId}** - Usage tracking logs
   ```typescript
   {
     id: string;
     appId: string;
     date: string;
     minutesUsed: number;
     updatedAt: string;
   }
   ```

3. **/commands/{childUid}** - Remote lock commands
   ```typescript
   {
     action: "lock" | "unlock";
     isActive: boolean;
     timestamp: string;
   }
   ```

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

1. **Device Pairing**: 
   - Child opens app and is redirected to login page
   - Enters name and pairing code from parent
   - Gets unique child ID and data is stored in Firestore and localStorage

2. **Dashboard Load**: 
   - Fetches apps from backend API
   - Loads today's usage from Firebase/localStorage
   - Sets up remote lock listener

3. **App Access**: 
   - Child clicks "Open App" button to launch app in iframe
   - Timer starts and tracks usage

4. **Time Tracking**: 
   - Timer increments every minute
   - Saves to localStorage immediately
   - Syncs to Firebase and backend API in real-time

5. **Time Limit**: 
   - When limit reached, shows lock overlay and closes app
   - Remote lock can be triggered by parent via Firestore

6. **Data Persistence**: 
   - Usage data persists across reloads via localStorage with cloud backup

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

## Building for Android

To package as an Android APK using Capacitor:

1. Build the React app: `npm run build`
2. Install Capacitor: `npm install @capacitor/core @capacitor/cli`
3. Initialize Capacitor: `npx cap init`
4. Add Android: `npx cap add android`
5. Copy build: `npx cap copy`
6. Open in Android Studio: `npx cap open android`

## Implementation Status

✅ **Completed Features:**
- Device pairing with pairing codes
- Firebase Firestore integration (with localStorage fallback)
- Real-time usage tracking and syncing
- Time limit enforcement with lock overlay
- Remote lock functionality
- App dashboard with visual time indicators
- Authentication-free mode (works without Firebase Auth)
- Dark mode support
- Responsive design

## Notes & Limitations

- **Fake Lock Only**: This is a UI-level lock within the React app, not a system-level restriction
- **Child Can Exit**: The child can close the browser or navigate away from the app
- **Timer Behavior**: Timer only runs when the app iframe is open
- **Firebase Optional**: App works fully without Firebase using localStorage
- **Development Focus**: Currently configured for development with sample data
- **No Authentication**: Uses anonymous IDs instead of Firebase Authentication

## Future Enhancements

Potential features for production use:
- Parent dashboard for remote monitoring
- Multiple pairing code management
- Screen time reports and analytics
- Push notifications for time warnings
- Multi-child support with separate profiles
- App approval/blocking system
- System-level locks (requires native Android development)
