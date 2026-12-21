from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.crud.product import create_product, get_product_by_sku, get_product_by_articul, get_products
from app.crud.price import create_price
from app.schemas.product import ProductSchema, ProductResponse, ProductWithPriceBatchItem
from app.schemas.price import PriceSchema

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

@router.post("/batch-save")
async def save_products_batch(
    items: list[ProductWithPriceBatchItem],
    db: AsyncSession = Depends(get_db)
):
    saved_count = 0
    try:
        for entry in items:
            # Проверяем, есть ли уже товар с таким артикулом в БД
            existing_product = await get_product_by_articul(db, entry.Product.articul)
            
            if existing_product:
                product = existing_product
            else:
                product = await create_product(db, entry.Product)

            # Сохраняем цену с привязкой к ID товара
            price_data = PriceSchema(
                product_id=product.id,
                value=entry.Price.value
            )
            await create_price(db, price_data)
            saved_count += 1

        return {"status": "ok", "saved": saved_count}
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Ошибка сохранения в БД: {str(e)}")
