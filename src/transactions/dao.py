from decimal import Decimal
from datetime import datetime

from pydantic import UUID7
from sqlalchemy import Select, select
from sqlalchemy.ext.asyncio import AsyncSession

from src.receipts.model import ReceiptsOrm
from src.transactions.enums import TransactionType
from src.transactions.model import TransactionsOrm


class TransactionsDao:
    def __init__(self, db: AsyncSession):
        self.db = db

    def build_query(self) -> Select:
        return select(TransactionsOrm)

    def build_query_by_owner(self, owner_id: UUID7) -> Select:
        return select(ReceiptsOrm).where(ReceiptsOrm.owner_id == owner_id)

    async def get_by_id(self, transaction_id: UUID7) -> TransactionsOrm:
        stmt = select(TransactionsOrm).where(TransactionsOrm.id == transaction_id)

        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def create(
        self,
        owner_id: UUID7,
        receipt_id: UUID7 | None,
        occurred_at: datetime,
        total: Decimal,
        type: TransactionType,
        note: str | None = None,
    ) -> TransactionsOrm:
        result = TransactionsOrm(
            owner_id=owner_id,
            receipt_id=receipt_id,
            occurred_at=occurred_at,
            total=total,
            type=type,
            note=note,
        )

        self.db.add(result)
        await self.db.flush()
        return result
