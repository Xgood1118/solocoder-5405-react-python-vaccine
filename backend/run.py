import uvicorn
from app.main import app
from app.config import PORT, HOST
from scripts.init_sample_data import init_sample_data

if __name__ == "__main__":
    init_sample_data()
    uvicorn.run(app, host=HOST, port=PORT, reload=False)
