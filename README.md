# TAWFIR — Water Intelligence

Plateforme IA-IoT de détection prédictive des fuites d'eau, conçue pour les six établissements de l'Université Hassan II à Aïn Chock.

## Architecture

`Simulateur/ESP32 → MQTT → InfluxDB + FastAPI → SSE → Next.js`

Le navigateur n'accède jamais directement à MQTT ou InfluxDB. Les alertes combinent une règle métier nocturne (01:00–05:00 UTC, débit supérieur à 0,5 L/min) et un modèle Isolation Forest par site.

## Test complet

1. Copier `.env.example` vers `.env`, puis lancer `docker compose up -d`.
2. Installer les dépendances du pont : `pip install -r 02_infrastructure/requirements.txt`, puis `python 02_infrastructure/mqtt_to_influx.py`.
3. Installer les dépendances backend : `pip install -r 03_backend/requirements.txt`, entraîner les modèles avec `python 03_backend/train_ai.py`, puis lancer `python 03_backend/main.py`.
4. Installer les dépendances du simulateur : `pip install -r 01_simulator/requirements.txt`, puis lancer `python 01_simulator/simulator.py --leak-site ENS`.
5. Dans un autre terminal : `cd 04_frontend`, `npm install`, puis `npm run dev`.
6. Ouvrir `http://localhost:3000`. La carte ENS passe au rouge lorsqu'une fuite est détectée, une alerte est ajoutée au flux et le graphique affiche le débit reçu.

> Pour déclencher exactement la règle « Fuite Nocturne », exécuter le simulateur entre 01:00 et 05:00 UTC. En dehors de ce créneau, une fuite est évaluée par le modèle d'IA.

## Modules

- `01_simulator` — jumeau numérique MQTT, remplaçable par les ESP32 sans changement dans les couches supérieures.
- `02_infrastructure` — Mosquitto, InfluxDB et pont de persistance.
- `03_backend` — FastAPI, moteur de détection hybride et SSE.
- `04_frontend` — interface Next.js 15 à thème Dark Professional.
