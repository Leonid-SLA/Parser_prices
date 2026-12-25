from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.product import Product
from app.schemas.product import ProductSchema

async def create_product(db: AsyncSession, data: ProductSchema) -> Product:
    product = Product(
        name=data.name,
        sku=data.sku,
        category=data.category,
        articul=data.articul
    )
    db.add(product)
    await db.commit()
    await db.refresh(product)
    return product

async def get_product_by_sku(db: AsyncSession, sku: str) -> Product | None:
    result = await db.execute(select(Product).where(Product.sku == sku))
    return result.scalar_one_or_none()

async def get_product_by_id(db: AsyncSession, product_id: int) -> Product | None:
    result = await db.execute(select(Product).where(Product.id == product_id))
    return result.scalar_one_or_none()

async def get_products(db: AsyncSession, skip: int = 0, limit: int = 100) -> list[Product]:
    result = await db.execute(select(Product).offset(skip).limit(limit))
    return list(result.scalars().all())

async def get_product_by_articul(db: AsyncSession, articul: str) -> Product | None:
    result = await db.execute(select(Product).where(Product.articul == articul))
    return result.scalar_one_or_none()
