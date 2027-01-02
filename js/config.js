// дрес API. окально — uvicorn на :8000, в проде — наш VPS.
window.API_URL =
  ["localhost", "127.0.0.1", ""].includes(location.hostname)
    ? "http://localhost:8000"
    : "http://82.148.236.159";
window.API_URL = window.API_URL.replace(/\/+$/, "");   // лишний «/» на конце ломает запросы

// ход читателей — Supabase Auth. дрес проекта и публичный (anon / publishable) ключ:
window.SUPABASE_URL = "https://bcjjywmffxznreovltau.supabase.co";
window.SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJjamp5d21mZnh6bnJlb3ZsdGF1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgzNTUxNDMsImV4cCI6MjExMzkzMTE0M30.TSc-Dqp7tWqNO_mi_DhIMCe8UIqeW2Uz7J751ifZyD4";
