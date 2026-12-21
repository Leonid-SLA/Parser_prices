from decimal import Decimal
from datetime import datetime

from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import func, ForeignKey, Numeric, DateTime

from app.db.base import Base

class Price(Base):
    __tablename__ = "prices"

    id: Mapped[int] = mapped_column(
        primary_key=True
    )

    product_id: Mapped[int] = mapped_column(
        ForeignKey(("products.id"))
    )

    value: Mapped[Decimal] = mapped_column(
        Numeric(10, 2)
    )

    recorded_at: Mapped[datetime] = mapped_column(
        server_default=func.now()
    )
    product: Mapped["Product"] = relationship(back_populates="prices")
