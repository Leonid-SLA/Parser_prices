from collections.abc import AsyncGenerator
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from app.db.base import Base
import asyncio

from app.config import settings


engine = create_async_engine(
    str(settings.db_url),
    echo=True
)

SessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)

async def get_session() -> AsyncGenerator[AsyncSession, None]:
    async with SessionLocal() as session:
        yield session

async def create_tables():
    from app.models.product import Product
    from app.models.price import Price
    
    async with engine.begin() as conn: 
        await conn.run_sync(Base.metadata.create_all)