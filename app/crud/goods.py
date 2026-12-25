from collections.abc import Sequence
from sqlalchemy import Row, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.price import Price
from app.models.product import Product


async def get_goods(session: AsyncSession) -> Sequence[Row]:
    statement = (
        select(Product.id, Product.name, Product.sku,
               Product.category, Product.articul, Product.prices)
        )
    result = await session.execute(statement)
    return result.all()
