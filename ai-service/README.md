# SmartBiz AI – forecasting service (Python)

Skeleton only. Demand forecasting is built in **Phase 17**, after the dataset is collected and documented.
The Node.js backend will be the only client of this service; it is not exposed to browsers.

```bash
cd ai-service
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
pytest
uvicorn app.main:app --reload --port 8000
```

`data/` is for approved development datasets only. Never commit private business records.
