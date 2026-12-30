from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.product import Product
from app.models.price import Price


async def get_goods(session: AsyncSession):
    statement = select(Product).options(selectinload(Product.prices))
    result = await session.execute(statement)
    return result.scalars().all()



from app.parsers.get_data_goods import parse_prices_by_skus

async def update_all_goods_prices(session: AsyncSession) -> dict[str, int]:
    result = await session.execute(
        select(Product).options(selectinload(Product.prices))
    )
    products = result.scalars().all()

    if not products:
        return {"updated": 0, "total": 0}

    skus = [str(p.sku).strip() for p in products if p.sku and str(p.sku).strip()]
    fresh_prices = await parse_prices_by_skus(skus)

    updated_count = 0
    for product in products:
        sku = str(product.sku).strip()
        if sku in fresh_prices:
            new_val = fresh_prices[sku]
            # Добавляем новую запись в историю цен
            session.add(
                Price(
                    product_id=product.id,
                    value=new_val
                )
            )
            updated_count += 1

    await session.commit()
    return {
        "updated": updated_count,
        "total": len(products)
    }