from decimal import Decimal
from pydantic import BaseModel, ConfigDict


class GoodOut(BaseModel):
    id: int
    name: str
    marketplace: str
    value: Decimal

    model_config = ConfigDict(from_attributes=True)
