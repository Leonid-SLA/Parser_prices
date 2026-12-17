from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from app.api.router import api_router

import uvicorn

app = FastAPI(title="Price Parser API", version="1.0.0")
app.include_router(api_router, prefix="/api")

# Подключаем статику (CSS и JS) из папки app/frontend
app.mount("/static", StaticFiles(directory="app/frontend"), name="static")

@app.get("/")
async def root():
    return FileResponse("app/frontend/index.html")

if __name__ == '__main__':
    uvicorn.run(app='main:app', reload=True)
