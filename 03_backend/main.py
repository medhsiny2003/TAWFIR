"""TAWFIR API: MQTT ingestion, hybrid leak detection and Server-Sent Events."""

from __future__ import annotations

import asyncio
import json
import logging
import os
from collections import deque
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from pathlib import Path
from typing import Any, AsyncIterator

import joblib
import numpy as np
import paho.mqtt.client as mqtt
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

load_dotenv()
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
SITES = ("ENS", "EST_CASA", "ENSEM", "EHTP", "FS_AIN_CHOCK", "FSJES_AIN_CHOCK")
MODELS_DIR = Path(__file__).with_name("models")
MQTT_HOST = os.getenv("MQTT_HOST", "localhost")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))


class TelemetryService:
    def __init__(self) -> None:
        self.models: dict[str, Any] = {}
        self.sites: dict[str, dict[str, Any]] = {site: {"site_id": site, "status": "unknown", "flow_lpm": 0.0} for site in SITES}
        self.alerts: deque[dict[str, Any]] = deque(maxlen=200)
        self.subscribers: set[asyncio.Queue[dict[str, Any]]] = set()
        self.loop: asyncio.AbstractEventLoop | None = None
        self.client: mqtt.Client | None = None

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


service = TelemetryService()


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    service.start()
    yield
    service.stop()


app = FastAPI(title="TAWFIR API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3000").split(","), allow_methods=["GET"], allow_headers=["*"])


@app.get("/api/sites")
def get_sites() -> list[dict[str, Any]]:
    return list(service.sites.values())


@app.get("/api/alerts")
def get_alerts() -> list[dict[str, Any]]:
    return list(service.alerts)


@app.get("/api/stream")
async def stream() -> StreamingResponse:
    queue: asyncio.Queue[dict[str, Any]] = asyncio.Queue(maxsize=100)
    service.subscribers.add(queue)

    async def events() -> AsyncIterator[str]:
        try:
            yield f"data: {json.dumps({'type': 'snapshot', 'data': list(service.sites.values())})}\\n\\n"
            while True:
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
