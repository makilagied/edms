# Setup Instructions

## Prerequisites

- Python 3.8+ installed
- Node.js 18+ and npm installed
- MinIO running (default: localhost:9000)

## Step-by-Step Setup

### 1. Backend Setup

```bash
# Install Python dependencies
pip install -r requirements.txt

# Start the backend server
python run.py
```

The backend will start on `http://localhost:8000`

### 2. Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install Node.js dependencies
npm install

# Start the development server
npm run dev
```

The frontend will start on `http://localhost:3000`

### 3. Access the Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Documentation: http://localhost:8000/docs

## Environment Variables

### Backend (.env)

```env
MINIO_ENDPOINT=localhost:9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
MINIO_SECURE=false
MINIO_BUCKET_NAME=documents
DATABASE_URL=sqlite:///./edms.db
HOST=0.0.0.0
PORT=8000
FRONTEND_URL=http://localhost:3000
```

### Frontend (.env.local)

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Development Tips

1. **Run both servers**: Open two terminal windows - one for backend, one for frontend
2. **Hot reload**: Both servers support hot reloading during development
3. **API testing**: Use http://localhost:8000/docs for interactive API testing
4. **Database**: SQLite database (`edms.db`) is created automatically on first run

## Troubleshooting

### CORS Errors
- Make sure `FRONTEND_URL` in backend `.env` matches your frontend URL
- Default frontend URL is `http://localhost:3000`

### Port Already in Use
- Backend: Change `PORT` in `.env` or `app/config.py`
- Frontend: Use `npm run dev -- -p 3001` to use a different port

### MinIO Connection Issues
- Ensure MinIO is running: `http://localhost:9000`
- Check MinIO credentials in `.env` file
- The bucket will be created automatically if it doesn't exist

