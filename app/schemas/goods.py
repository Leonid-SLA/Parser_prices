from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict


class PriceOut(BaseModel):
    id: int
    value: Decimal
    recorded_at: datetime

    model_config = ConfigDict(from_attributes=True)


class GoodOut(BaseModel):
    id: int
    name: str
    sku: str
    category: str
    articul: str
    prices: list[PriceOut] = []

    model_config = ConfigDict(from_attributes=True)
