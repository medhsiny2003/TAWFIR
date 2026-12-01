# Infrastructure TAWFIR

Le compose racine démarre Mosquitto sur le port `1883` et InfluxDB sur le port `8086`. Le pont `mqtt_to_influx.py` conserve chaque message de `tawfir/sites/+/data` dans la mesure `water_flow`, avec `site_id` comme tag.

```bash
pip install -r 02_infrastructure/requirements.txt
python 02_infrastructure/mqtt_to_influx.py
```
