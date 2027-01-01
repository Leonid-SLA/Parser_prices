from pydantic import BaseModel, Field
from datetime import datetime
from decimal import Decimal

class ProductSchema(BaseModel):
    name: str = Field(max_length=255)
    sku: str = Field(max_length=64)
    articul: str = Field(max_length=64)
    category: str = Field(max_length=64)
    marketplace: str = Field(default='ozon', max_length=32)
    image: str = Field(max_length=512)

class ProductResponse(ProductSchema):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}

# This is schemas for packets saving
class PriceInputItem(BaseModel):
    product_id: int = 0  # After we change real id 
    value: Decimal = Field(gt=0, max_digits=10, decimal_places=2)

class ProductWithPriceBatchItem(BaseModel):
    Product: ProductSchema
    Price: PriceInputItem
