# Dashboard TAWFIR

```bash
npm install
npm run dev
```

Définir `NEXT_PUBLIC_API_URL` (par défaut : `http://localhost:8000`) pour l'API FastAPI. Le dashboard utilise uniquement `EventSource` sur `/api/stream`; aucune connexion WebSocket ou MQTT n'est initiée par le navigateur.
