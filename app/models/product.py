from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.engine import get_session
from sqlalchemy import func, String

from app.db.base import Base
from datetime import datetime

class Product(Base):
    __tablename__ = "products"

    id: Mapped[int] = mapped_column(
        primary_key=True
    )

    name: Mapped[str] = mapped_column(
        String(255)
    )

    sku: Mapped[str] = mapped_column(
        String(64),
        unique=True
    )

    marketplace: Mapped[str] = mapped_column(
        String(32),
        default='ozon'
    )

    created_at: Mapped[datetime] = mapped_column(
        server_default=func.now()
    )

    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(),
        onupdate=func.now()
    )

    prices: Mapped[list["Price"]] = relationship(back_populates="product")
    