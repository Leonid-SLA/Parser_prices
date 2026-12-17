from fastapi import APIRouter, Query, HTTPException
from app.parsers.get_data_goods import parse_ozon

router = APIRouter()

@router.get("/search")
async def search_products(q: str = Query(..., min_length=1)):
    try:
        items = await parse_ozon(q)
        return {"query": q, "items": items}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
