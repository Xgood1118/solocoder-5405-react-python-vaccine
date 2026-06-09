from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import PORT, HOST
from .routers import child, vaccine, schedule, record, stock, stats
from .routers.vaccine import init_vaccines

app = FastAPI(title="社区疫苗接种管理平台", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(child.router)
app.include_router(vaccine.router)
app.include_router(schedule.router)
app.include_router(record.router)
app.include_router(stock.router)
app.include_router(stats.router)


@app.on_event("startup")
def startup_event():
    init_vaccines()


@app.get("/")
def root():
    return {
        "name": "社区疫苗接种管理平台",
        "version": "1.0.0",
        "status": "running",
    }


@app.get("/api/health")
def health_check():
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host=HOST, port=PORT)
