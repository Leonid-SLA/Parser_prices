from fastapi import APIRouter
from app.api import products, prices, goods, parser, del_goods

api_router = APIRouter()
api_router.include_router(products.router, prefix="/products", tags=["products"])
api_router.include_router(prices.router, prefix="/prices", tags=["prices"])
api_router.include_router(goods.router, prefix="/goods", tags=["goods"])
api_router.include_router(parser.router, prefix="/parser", tags=["parser"])
api_router.include_router(del_goods.router, prefix="/goods", tags=["goods"])