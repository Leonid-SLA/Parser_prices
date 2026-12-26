from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.product import Product
from app.models.price import Price  # поправьте путь импорта на ваш


async def del_goods_by_category(session: AsyncSession, category: str) -> int:
    product_ids_stmt = select(Product.id).where(Product.category == category)

    delete_prices_stmt = delete(Price).where(Price.product_id.in_(product_ids_stmt))
    await session.execute(delete_prices_stmt)

    delete_products_stmt = delete(Product).where(Product.category == category)
    result = await session.execute(delete_products_stmt)

    await session.commit()
    return result.rowcount
