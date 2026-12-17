from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.crud.price import create_price, get_prices_by_product
from app.crud.product import get_product_by_id
from app.schemas.price import PriceSchema, PriceResponse

router = APIRouter()

@router.post("/", response_model=PriceResponse, status_code=status.HTTP_201_CREATED)
async def add_price(payload: PriceSchema, db: AsyncSession = Depends(get_db)):
    product = await get_product_by_id(db, payload.product_id)
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product with id={payload.product_id} not found"
        )
    return await create_price(db, payload)

@router.get("/{product_id}", response_model=list[PriceResponse])
async def read_prices(product_id: int, db: AsyncSession = Depends(get_db)):
    return await get_prices_by_product(db, product_id)
