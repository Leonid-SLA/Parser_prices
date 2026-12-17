from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.crud.product import create_product, get_product_by_sku, get_products
from app.schemas.product import ProductSchema, ProductResponse

router = APIRouter()

@router.post("/", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
async def add_product(payload: ProductSchema, db: AsyncSession = Depends(get_db)):
    existing = await get_product_by_sku(db, payload.sku)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Product with SKU '{payload.sku}' already exists"
        )
    return await create_product(db, payload)

@router.get("/", response_model=list[ProductResponse])
async def list_products(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db)):
    return await get_products(db, skip=skip, limit=limit)