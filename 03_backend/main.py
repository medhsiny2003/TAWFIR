"""TAWFIR API: MQTT ingestion, hybrid leak detection and Server-Sent Events."""

from __future__ import annotations

import asyncio
import csv
import io
import json
import logging
import os
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from collections import deque
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from pathlib import Path
from typing import Any, AsyncIterator

import joblib
import numpy as np
import paho.mqtt.client as mqtt
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

load_dotenv()
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
SITES = ("ENS", "EST_CASA", "ENSEM", "EHTP", "FS_AIN_CHOCK", "FSJES_AIN_CHOCK")
MODELS_DIR = Path(__file__).with_name("models")
PROFILES_PATH = Path(__file__).resolve().parents[1] / "01_simulator" / "profiles.json"
MQTT_HOST = os.getenv("MQTT_HOST", "localhost")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))
INFLUX_HOST = os.getenv("INFLUXDB_HOST", "http://localhost:8086")
INFLUX_TOKEN = os.getenv("INFLUXDB_TOKEN", "tawfir-dev-token")
INFLUX_ORG = os.getenv("INFLUXDB_ORG", "tawfir")
INFLUX_BUCKET = os.getenv("INFLUXDB_BUCKET", "tawfir_metrics")
SITE_METADATA: dict[str, dict[str, Any]] = json.loads(PROFILES_PATH.read_text(encoding="utf-8"))


class TelemetryService:
    def __init__(self) -> None:
        self.models: dict[str, Any] = {}
        self.sites: dict[str, dict[str, Any]] = {site: {"site_id": site, "status": "unknown", "flow_lpm": 0.0} for site in SITES}
        self.alerts: deque[dict[str, Any]] = deque(maxlen=200)
        self.subscribers: set[asyncio.Queue[dict[str, Any]]] = set()
        self.loop: asyncio.AbstractEventLoop | None = None
        self.client: mqtt.Client | None = None
        self.recent_measurements: dict[str, deque[dict[str, Any]]] = {site: deque(maxlen=10_000) for site in SITES}

    def load_models(self) -> None:
        self.models = {path.stem: joblib.load(path) for path in MODELS_DIR.glob("*.joblib")}
        logging.info("Loaded %s AI model(s)", len(self.models))

    def start(self) -> None:
        self.loop = asyncio.get_running_loop()
        self.load_models()
        self.client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="tawfir-api")
        self.client.on_connect = self._on_connect
        self.client.on_message = self._on_message
        self.client.connect_async(MQTT_HOST, MQTT_PORT, keepalive=60)
        self.client.loop_start()

    def stop(self) -> None:
        if self.client:
            self.client.loop_stop()
            self.client.disconnect()

    def _on_connect(self, client: mqtt.Client, _userdata: Any, _flags: Any, reason_code: Any, _properties: Any) -> None:
        if not reason_code.is_failure:
            client.subscribe("tawfir/sites/+/data", qos=1)
            logging.info("API subscribed to telemetry")

    def _on_message(self, _client: mqtt.Client, _userdata: Any, message: mqtt.MQTTMessage) -> None:
        try:
            data = json.loads(message.payload.decode("utf-8"))
            if self.loop:
                self.loop.call_soon_threadsafe(self.process, data)
        except (json.JSONDecodeError, UnicodeDecodeError):
            logging.warning("Ignored malformed MQTT message")

    def process(self, measurement: dict[str, Any]) -> None:
        site_id = str(measurement.get("site_id", ""))
        if site_id not in self.sites:
            logging.warning("Ignored unknown site %s", site_id)
            return
        try:
            flow = float(measurement["flow_lpm"])
            observed_at = datetime.fromisoformat(str(measurement["timestamp"]).replace("Z", "+00:00"))
        except (KeyError, TypeError, ValueError):
            logging.warning("Ignored invalid telemetry for %s", site_id)
            return
        alert_type: str | None = None
        score: float | None = None
        if 1 <= observed_at.astimezone(UTC).hour < 5 and flow > 0.5:
            alert_type = "Fuite Nocturne"
        elif model := self.models.get(site_id):
            prediction = int(model.predict(np.array([[flow]]))[0])
            score = float(-model.score_samples(np.array([[flow]]))[0])
            if prediction == -1:
                alert_type = "Anomalie IA"
        state = {**measurement, "flow_lpm": flow, "status": "alert" if alert_type else "normal", "anomaly_score": score}
        self.sites[site_id] = state
        self.recent_measurements[site_id].append({**measurement, "flow_lpm": flow})
        self.broadcast({"type": "telemetry", "data": state})
        if alert_type:
            alert = {"id": f"{site_id}-{observed_at.timestamp()}", "site_id": site_id, "type": alert_type, "flow_lpm": flow, "timestamp": observed_at.isoformat().replace("+00:00", "Z"), "score": score}
            self.alerts.appendleft(alert)
            self.broadcast({"type": "alert", "data": alert})

    def broadcast(self, event: dict[str, Any]) -> None:
        for queue in tuple(self.subscribers):
            if queue.full():
                continue
            queue.put_nowait(event)

    def analyse(self, site_id: str, measurement: dict[str, Any]) -> dict[str, Any] | None:
        """Apply the same hybrid rules used for real-time telemetry."""
        try:
            flow = float(measurement["flow_lpm"])
            observed_at = datetime.fromisoformat(str(measurement["timestamp"]).replace("Z", "+00:00"))
        except (KeyError, TypeError, ValueError):
            return None
        if 1 <= observed_at.astimezone(UTC).hour < 5 and flow > 0.5:
            reason, score = "Fuite Nocturne", None
        elif model := self.models.get(site_id):
            row = np.array([[flow]])
            score = float(-model.score_samples(row)[0])
            if int(model.predict(row)[0]) != -1:
                return None
            reason = "Anomalie IA"
        else:
            return None
        return {"site_id": site_id, "type": reason, "flow_lpm": flow, "timestamp": observed_at.isoformat().replace("+00:00", "Z"), "score": score}


service = TelemetryService()


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    service.start()
    yield
    service.stop()


app = FastAPI(title="TAWFIR API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["GET"], allow_headers=["*"])


@app.get("/api/sites")
def get_sites() -> list[dict[str, Any]]:
    return list(service.sites.values())


@app.get("/api/alerts")
def get_alerts() -> list[dict[str, Any]]:
    return list(service.alerts)


def historical_measurements(site_id: str) -> list[dict[str, Any]]:
    """Read 24-hour telemetry from InfluxDB, falling back to local process memory."""
    query = f'''from(bucket: "{INFLUX_BUCKET}") |> range(start: -24h) |> filter(fn: (r) => r._measurement == "water_flow" and r.site_id == "{site_id}" and r._field == "flow_lpm") |> keep(columns: ["_time", "_value"])'''
    try:
        endpoint = f"{INFLUX_HOST}/api/v2/query?{urlencode({'org': INFLUX_ORG})}"
        request = Request(endpoint, data=query.encode("utf-8"), method="POST", headers={"Authorization": f"Token {INFLUX_TOKEN}", "Content-Type": "application/vnd.flux", "Accept": "text/csv"})
        with urlopen(request, timeout=8) as response:
            rows = [row for row in csv.DictReader(line for line in io.TextIOWrapper(response, encoding="utf-8") if not line.startswith("#"))]
        return [{"site_id": site_id, "timestamp": row["_time"], "flow_lpm": float(row["_value"])} for row in rows]
    except Exception as error:
        logging.warning("InfluxDB historical query unavailable: %s", error)
        cutoff = datetime.now(UTC).timestamp() - 86_400
        return [row for row in service.recent_measurements[site_id] if datetime.fromisoformat(str(row["timestamp"]).replace("Z", "+00:00")).timestamp() >= cutoff]


@app.get("/api/test-historical/{site_id}")
def test_historical(site_id: str) -> dict[str, Any]:
    if site_id not in SITES:
        raise HTTPException(status_code=404, detail="Unknown site")
    observations = historical_measurements(site_id)
    anomalies = [result for row in observations if (result := service.analyse(site_id, row))]
    return {"site_id": site_id, "period_hours": 24, "samples_analysed": len(observations), "anomalies": anomalies, "status": "anomaly_detected" if anomalies else "clear"}


def sustainability_score(site_id: str) -> dict[str, Any]:
    """Score a site on efficiency (40), leak handling (40) and loss rate (20)."""
    metadata = SITE_METADATA[site_id]
    samples = historical_measurements(site_id)
    avg_flow = float(np.mean([float(row["flow_lpm"]) for row in samples])) if samples else float(service.sites[site_id]["flow_lpm"])
    estimated_liters_day = avg_flow * 1_440
    expected_liters_day = float(metadata["expected_liters_day"])
    consumption_ratio = estimated_liters_day / expected_liters_day if expected_liters_day else 1.0
    efficiency = round(max(0, min(40, 40 * (1.15 - consumption_ratio) / 0.4)), 1)
    open_alerts = sum(1 for alert in service.alerts if alert["site_id"] == site_id)
    leak_management = round(max(0, 40 - open_alerts * 5), 1)
    leak_samples = [row for row in samples if service.analyse(site_id, row)]
    loss_rate = len(leak_samples) / len(samples) if samples else 0.0
    loss_control = round(max(0, 20 * (1 - min(loss_rate, 1))), 1)
    total = round(efficiency + leak_management + loss_control, 1)
    return {"site_id": site_id, "name": metadata["name"], "students": metadata["students"], "area_m2": metadata["area_m2"], "expected_liters_day": expected_liters_day, "estimated_liters_day": round(estimated_liters_day, 1), "consumption_ratio": round(consumption_ratio, 3), "open_alerts": open_alerts, "loss_rate": round(loss_rate * 100, 2), "score": total, "breakdown": {"efficiency": efficiency, "leak_management": leak_management, "loss_control": loss_control}}


@app.get("/api/leaderboard")
def leaderboard() -> list[dict[str, Any]]:
    rows = sorted((sustainability_score(site_id) for site_id in SITES), key=lambda row: row["score"], reverse=True)
    return [{**row, "rank": index + 1} for index, row in enumerate(rows)]


@app.get("/api/sites/{site_id}/overview")
def site_overview(site_id: str) -> dict[str, Any]:
    if site_id not in SITES:
        raise HTTPException(status_code=404, detail="Unknown site")
    return {"telemetry": service.sites[site_id], "governance": sustainability_score(site_id)}


@app.get("/api/stream")
async def stream(request: Request) -> StreamingResponse:
    queue: asyncio.Queue[dict[str, Any]] = asyncio.Queue(maxsize=100)
    service.subscribers.add(queue)

    async def events() -> AsyncIterator[str]:
        try:
            yield f"data: {json.dumps({'type': 'snapshot', 'data': list(service.sites.values())})}\\n\\n"
            while True:
                if await request.is_disconnected():
                    break
                try:
                    event = await asyncio.wait_for(queue.get(), timeout=20)
                    yield f"data: {json.dumps(event)}\\n\\n"
                except TimeoutError:
                    yield ": keepalive\\n\\n"
        finally:
            service.subscribers.discard(queue)

    return StreamingResponse(events(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
