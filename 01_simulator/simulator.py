"""Publish realistic, hardware-contract-compatible water telemetry to MQTT."""

from __future__ import annotations

import argparse
import json
import logging
import signal
import time
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import numpy as np
import paho.mqtt.client as mqtt

DEFAULT_BROKER_HOST = "localhost"
DEFAULT_BROKER_PORT = 1883
DEFAULT_INTERVAL_SECONDS = 10
LEAK_FLOW_LPM = 1.5


class WaterSimulator:
    """Generate school-specific flow profiles and publish the shared MQTT contract."""

    def __init__(self, profiles: dict[str, Any], client: mqtt.Client, leak_site: str | None):
        self.profiles = profiles
        self.client = client
        self.leak_site = leak_site
        self.running = True

    def flow_for(self, site_id: str, now: datetime) -> float:
        profile = self.profiles[site_id]
        flow = profile["base_flow_lpm"]
        if now.weekday() < 5:
            for peak in profile["peaks"]:
                if peak["start"] <= now.hour < peak["end"]:
                    flow += peak["flow_lpm"]
        flow += np.random.normal(0, 0.5)
        if site_id == self.leak_site:
            flow += LEAK_FLOW_LPM
        return round(max(0.0, flow), 2)

    def publish_once(self, interval_seconds: int) -> None:
        now = datetime.now(UTC)
        for site_id in self.profiles:
            flow_lpm = self.flow_for(site_id, now)
            payload = {
                "site_id": site_id,
                "timestamp": now.isoformat().replace("+00:00", "Z"),
                "flow_lpm": flow_lpm,
                "volume_liters": round(flow_lpm * interval_seconds / 60, 3),
                "status": "leak_simulated" if site_id == self.leak_site else "normal",
            }
            result = self.client.publish(f"tawfir/sites/{site_id}/data", json.dumps(payload), qos=1)
            if result.rc != mqtt.MQTT_ERR_SUCCESS:
                logging.error("Publication failed for %s: rc=%s", site_id, result.rc)
            else:
                logging.info("Published %s", payload)


def load_profiles(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as file:
        return json.load(file)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--broker-host", default=DEFAULT_BROKER_HOST)
    parser.add_argument("--broker-port", type=int, default=DEFAULT_BROKER_PORT)
    parser.add_argument("--interval", type=int, default=DEFAULT_INTERVAL_SECONDS)
    parser.add_argument("--leak-site", help="Inject a constant 1.5 L/min leak into this site.")
    parser.add_argument("--profiles", type=Path, default=Path(__file__).with_name("profiles.json"))
    args = parser.parse_args()

    profiles = load_profiles(args.profiles)
    if args.leak_site and args.leak_site not in profiles:
        parser.error(f"Unknown site: {args.leak_site}. Choose from: {', '.join(profiles)}")
    if args.interval <= 0:
        parser.error("--interval must be positive")

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="tawfir-simulator")
    client.connect(args.broker_host, args.broker_port, keepalive=60)
    client.loop_start()
    simulator = WaterSimulator(profiles, client, args.leak_site)
    signal.signal(signal.SIGINT, lambda *_: setattr(simulator, "running", False))
    signal.signal(signal.SIGTERM, lambda *_: setattr(simulator, "running", False))
    logging.info("Simulator connected. Leak site: %s", args.leak_site or "none")
    try:
        while simulator.running:
            simulator.publish_once(args.interval)
            time.sleep(args.interval)
    finally:
        client.loop_stop()
        client.disconnect()


if __name__ == "__main__":
    main()
