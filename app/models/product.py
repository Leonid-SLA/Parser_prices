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

    category: Mapped[str] = mapped_column(
        String(64),
        nullable=False
    )

    articul: Mapped[str] = mapped_column(
        String(64),
        unique=True
    )
    
    image: Mapped[str | None] = mapped_column(
        String(512),
          nullable=True)

    prices: Mapped[list["Price"]] = relationship(back_populates="product")
    