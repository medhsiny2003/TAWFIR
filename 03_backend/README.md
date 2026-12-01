# Backend et IA TAWFIR

Entraîner les modèles avant de démarrer l'API :

```bash
pip install -r 03_backend/requirements.txt
python 03_backend/train_ai.py
python 03_backend/main.py
```

L'API expose `GET /api/sites`, `GET /api/alerts` et un flux SSE `GET /api/stream`. Une règle nocturne (01:00–05:00 UTC, débit > 0,5 L/min) précède le modèle Isolation Forest.
