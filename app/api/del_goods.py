from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.crud.del_goods import del_goods_by_category

router = APIRouter()


@router.delete("/", status_code=status.HTTP_200_OK)
async def delete_goods(category: str, db: AsyncSession = Depends(get_db)):
    deleted_count = await del_goods_by_category(db, category)
    if deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Products in category '{category}' not found"
        )
    return {"detail": f"Deleted {deleted_count} products"}
