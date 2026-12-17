from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.price import Price
from app.schemas.price import PriceSchema

async def create_price(db: AsyncSession, data: PriceSchema) -> Price:
    price = Price(
        product_id=data.product_id,
        value=data.value
    )
    db.add(price)
    await db.commit()
    await db.refresh(price)
    return price

async def get_prices_by_product(db: AsyncSession, product_id: int) -> list[Price]:
    result = await db.execute(
        select(Price)
        .where(Price.product_id == product_id)
        .order_by(Price.recorded_at.desc())
    )
    return list(result.scalars().all())
