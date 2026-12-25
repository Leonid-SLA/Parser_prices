from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from app.api.router import api_router

import uvicorn
import asyncio

from app.db.engine import create_tables

app = FastAPI(title="Price Parser API", version="1.0.0")
app.include_router(api_router, prefix="/api")

app.mount("/static", StaticFiles(directory="app/frontend"), name="static")

@app.get("/")
async def root():
    return FileResponse("app/frontend/index.html")

async def main():
    await create_tables()



if __name__ == '__main__':
    asyncio.run(main())
    uvicorn.run(app='main:app', reload=True, host="0.0.0.0", port=8000)
