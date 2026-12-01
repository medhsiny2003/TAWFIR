# TAWFIR — Supervision intelligente de l’eau

Architecture hybride : le PC local exécute MQTT, InfluxDB, l’IA et FastAPI. Le dashboard Next.js est déployé sur Vercel et dialogue avec l’API locale au travers d’un tunnel HTTPS Ngrok.

## Démarrage local

1. Copier `.env.example` en `.env`, puis démarrer Mosquitto et InfluxDB : `docker compose up -d`.
2. Installer et démarrer le pont : `pip install -r 02_infrastructure/requirements.txt` puis `python 02_infrastructure/mqtt_to_influx.py`.
3. Installer les dépendances, entraîner les modèles, puis démarrer FastAPI :

   ```bash
   pip install -r 03_backend/requirements.txt
   python 03_backend/train_ai.py
   cd 03_backend
   uvicorn main:app --host 0.0.0.0 --port 8000
   ```

4. Dans un nouveau terminal, exposer l’API locale : `ngrok http 8000`.
5. Copier l’URL HTTPS Ngrok, par exemple `https://abc123.ngrok-free.app`.

## Vercel

Dans les variables d’environnement du projet Vercel, créer :

```text
NEXT_PUBLIC_API_URL=https://abc123.ngrok-free.app
```

Redéployer le frontend. Il utilise cette variable pour tous les appels `fetch` et SSE (`EventSource`). Pour le développement local, créer `04_frontend/.env.local` avec la même variable, puis lancer `npm install && npm run dev` depuis `04_frontend`.

## Supervision

- Le bouton **Test instantané 24 h** de chaque établissement interroge InfluxDB, repasse les mesures dans les règles nocturnes et Isolation Forest, puis affiche le résultat.
- `GET /api/test-historical/{site_id}` retourne les anomalies détectées pour les 24 dernières heures.
- Le flux `GET /api/stream` en SSE se désabonne correctement lorsqu’un navigateur se déconnecte.
- Le dashboard ne contacte jamais MQTT ni InfluxDB directement.
