from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.crud.goods import get_goods, update_all_goods_prices
from app.schemas.goods import GoodOut

router = APIRouter()


@router.get("/", response_model=list[GoodOut], status_code=status.HTTP_200_OK)
async def read_goods(db: AsyncSession = Depends(get_db)):
    return await get_goods(db)


@router.post("/update-prices", status_code=status.HTTP_200_OK)
async def refresh_goods_prices(db: AsyncSession = Depends(get_db)):
    return await update_all_goods_prices(db)
