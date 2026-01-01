# EDMS Frontend

Next.js/React frontend for the Document Management System.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables (optional):
Create a `.env.local` file:
```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

3. Run the development server:
```bash
npm run dev
```

## Project Structure

- `app/` - Next.js app directory (pages)
- `components/` - React components
- `lib/` - Utility functions and API client
- `styles/` - Global styles
- `types/` - TypeScript type definitions

## Running

The frontend will start on `http://localhost:3000` by default.

Make sure the backend is running on `http://localhost:8000`.

