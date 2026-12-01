# Simulateur multi-sites TAWFIR

Ce module produit les mesures qui seront ultérieurement envoyées par les ESP32, sans modifier le contrat d'interface.

## Contrat MQTT

Chaque mesure est publiée avec QoS 1 sur `tawfir/sites/{site_id}/data` :

```json
{"site_id":"ENS","timestamp":"2026-12-01T10:15:00Z","flow_lpm":12.5,"volume_liters":2.083,"status":"normal"}
```

Les identifiants de sites sont `ENS`, `EST_CASA`, `ENSEM`, `EHTP`, `FS_AIN_CHOCK` et `FSJES_AIN_CHOCK`.

## Lancer

```bash
python -m venv .venv
.venv\\Scripts\\activate
pip install -r requirements.txt
python simulator.py --broker-host localhost --interval 10
```

Injecter une fuite réaliste (+1,5 L/min constante, y compris la nuit) :

```bash
python simulator.py --leak-site ENS
```

Les profils sont définis dans `profiles.json`; leurs pics journaliers sont complétés par un bruit gaussien contrôlé. L'infrastructure MQTT est fournie au livrable suivant.
