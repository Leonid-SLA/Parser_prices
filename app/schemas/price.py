from decimal import Decimal
from datetime import datetime
from pydantic import BaseModel, Field

class PriceSchema(BaseModel):
    product_id: int
    value: Decimal = Field(gt=0, max_digits=10, decimal_places=2)

class PriceResponse(PriceSchema):
    id: int
    recorded_at: datetime

    model_config = {"from_attributes": True}