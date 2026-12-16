# EduSphere — Learn Without Limits

A modern, responsive educational resource platform built with **React + Vite**, **Tailwind CSS**, **React Router**, **Lucide React**, **Framer Motion**, and **Recharts**.

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start the development server**
   ```bash
   npm run dev
   ```
   Open the local URL printed by Vite (default: `http://localhost:5173`).

3. **Build for production**
   ```bash
   npm run build
   npm run preview
   ```

## Backend & AI Integration

All API calls are isolated under `src/services/`:
- `src/services/apiClient.js` — HTTP transport using `VITE_API_BASE_URL`
- `src/services/authService.js` — Login, Registration, Email OTP Verification, Session, Password Reset, Profile Updates
- `src/services/aiService.js` — AI Study Assistant integration (`VITE_AI_API_ENDPOINT` or `${VITE_API_BASE_URL}/api/ai/chat`)
- `src/services/resourceService.js`, `plannerService.js`, `adminService.js`

Copy `.env.example` to `.env` and configure your backend endpoints:
```env
VITE_API_BASE_URL=https://your-api.example.com
VITE_AI_API_ENDPOINT=https://your-api.example.com/api/ai/chat
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

When `VITE_API_BASE_URL` is unset, EduSphere runs in **Demo Preview Mode** so you can explore both Student and Administrator flows immediately without a running backend.
