"""SmartBiz AI forecasting service.

Phase 6 skeleton: only a health endpoint. Demand forecasting is added in
Phase 17, after a dataset has been collected, checked and documented
(see the development guide, sections 10.1-10.2 and 18).
"""

from fastapi import FastAPI

app = FastAPI(title="SmartBiz AI Service", version="0.1.0")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "model": "not-trained"}
