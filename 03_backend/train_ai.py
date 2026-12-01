"""Train one deterministic Isolation Forest per site on seven normal days."""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest

ROOT = Path(__file__).resolve().parents[1]
PROFILES = ROOT / "01_simulator" / "profiles.json"
MODELS = Path(__file__).with_name("models")


def normal_flow(profile: dict[str, object], timestamp: pd.Timestamp, rng: np.random.Generator) -> float:
    flow = float(profile["base_flow_lpm"])
    if timestamp.dayofweek < 5:
        for peak in profile["peaks"]:  # type: ignore[index]
            if peak["start"] <= timestamp.hour < peak["end"]:  # type: ignore[index]
                flow += float(peak["flow_lpm"])  # type: ignore[index]
    return max(0.0, flow + rng.normal(0, 0.5))


def main() -> None:
    profiles: dict[str, dict[str, object]] = json.loads(PROFILES.read_text(encoding="utf-8"))
    timestamps = pd.date_range(end=pd.Timestamp.now(tz="UTC"), periods=7 * 24 * 6, freq="10min")
    MODELS.mkdir(exist_ok=True)
    rng = np.random.default_rng(42)
    for site_id, profile in profiles.items():
        frame = pd.DataFrame({"flow_lpm": [normal_flow(profile, timestamp, rng) for timestamp in timestamps]})
        model = IsolationForest(n_estimators=100, contamination=0.05, random_state=42)
        model.fit(frame[["flow_lpm"]])
        joblib.dump(model, MODELS / f"{site_id}.joblib")
        print(f"Trained {site_id}: {len(frame)} normal observations")


if __name__ == "__main__":
    main()
