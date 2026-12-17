from pydantic import BaseModel, Field
from datetime import datetime

class ProductSchema(BaseModel):
    name: str = Field(..., max_length=255)
    sku: str = Field(..., max_length=64)
    marketplace: str = Field(default='ozon', max_length=32)

class ProductResponse(ProductSchema):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}