# EduSphere Backend API

Complete Node.js + Express + MongoDB RESTful backend for **EduSphere — Learn Without Limits**.

## Setup Instructions

1. **Install dependencies**
   ```bash
   cd backend
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in your values:
   - `MONGODB_URI`: MongoDB connection string (e.g. `mongodb://127.0.0.1:27017/edusphere` or MongoDB Atlas URI)
   - `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`: Strong random strings
   - `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD`: SMTP credentials for Nodemailer OTP emails
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Cloudinary storage for PDF/DOC/DOCX uploads
   - `GEMINI_API_KEY`: Optional Gemini API key for `/api/chatbot/ask`

3. **Provision an Administrator account**
   ```bash
   ADMIN_EMAIL=admin@edusphere.edu ADMIN_PASSWORD=AdminStrongPassword123 npm run create-admin
   ```

4. **Seed sample subjects, student account, resources, and quiz**
   ```bash
   npm run seed
   ```

5. **Run the backend server**
   ```bash
   npm run dev
   ```
   The API listens on `http://localhost:5000` by default.

6. **Connect the Vite frontend**
   In the project root, create `.env` from `.env.example`:
   ```env
   VITE_API_BASE_URL=http://localhost:5000
   ```
   Then start the Vite frontend from the project root (`npm run dev`).

## Running Automated Tests
```bash
cd backend
npm test
```
See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for full endpoint specifications.
