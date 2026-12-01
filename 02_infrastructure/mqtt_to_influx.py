"""MQTT-to-InfluxDB bridge for the hardware-compatible TAWFIR telemetry contract."""

from __future__ import annotations

import json
import logging
import os
from datetime import datetime
from typing import Any

import paho.mqtt.client as mqtt
from dotenv import load_dotenv
from influxdb_client_3 import InfluxDBClient3, Point

load_dotenv()
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

MQTT_HOST = os.getenv("MQTT_HOST", "localhost")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))
INFLUX_HOST = os.getenv("INFLUXDB_HOST", "http://localhost:8086")
INFLUX_TOKEN = os.getenv("INFLUXDB_TOKEN", "tawfir-dev-token")
INFLUX_DATABASE = os.getenv("INFLUXDB_BUCKET", "tawfir_metrics")

db = InfluxDBClient3(host=INFLUX_HOST, token=INFLUX_TOKEN, database=INFLUX_DATABASE)


def parse_measurement(payload: bytes) -> dict[str, Any]:
    data = json.loads(payload.decode("utf-8"))
    required = {"site_id", "timestamp", "flow_lpm", "volume_liters", "status"}
    missing = required.difference(data)
    if missing:
        raise ValueError(f"Telemetry missing required fields: {sorted(missing)}")
    return data


def on_connect(client: mqtt.Client, _userdata: Any, _flags: Any, reason_code: Any, _properties: Any) -> None:
    if reason_code.is_failure:
        logging.error("MQTT connection failed: %s", reason_code)
        return
    client.subscribe("tawfir/sites/+/data", qos=1)
    logging.info("Subscribed to tawfir/sites/+/data")


def on_message(_client: mqtt.Client, _userdata: Any, message: mqtt.MQTTMessage) -> None:
    try:
        data = parse_measurement(message.payload)
        point = (
            Point("water_flow")
            .tag("site_id", data["site_id"])
            .tag("status", data["status"])
            .field("flow_lpm", float(data["flow_lpm"]))
            .field("volume_liters", float(data["volume_liters"]))
            .time(datetime.fromisoformat(data["timestamp"].replace("Z", "+00:00")))
        )
        db.write(record=point)
        logging.info("Stored measurement for %s", data["site_id"])
    except (ValueError, KeyError, TypeError, json.JSONDecodeError) as error:
        logging.warning("Discarded invalid telemetry: %s", error)
    except Exception:
        logging.exception("InfluxDB write failed")


def main() -> None:
    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="tawfir-influx-bridge")
    client.on_connect = on_connect
    client.on_message = on_message
    client.connect(MQTT_HOST, MQTT_PORT, keepalive=60)
    logging.info("Bridge connected to MQTT at %s:%s", MQTT_HOST, MQTT_PORT)
    client.loop_forever()


if __name__ == "__main__":
    main()
