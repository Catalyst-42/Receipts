from decimal import Decimal
from datetime import datetime

from pydantic import UUID7
from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from src.receipts.model import ReceiptsOrm
from src.transactions.enums import TransactionType
from src.transactions.model import TransactionsOrm
from src.transactions.schemas import TransactionsStats


class TransactionsDao:
    def __init__(self, db: AsyncSession):
        self.db = db

    def build_query(self) -> Select:
        return select(TransactionsOrm)

    def build_query_by_owner(self, owner_id: UUID7) -> Select:
        return select(ReceiptsOrm).where(ReceiptsOrm.owner_id == owner_id)

    async def get_stats(self, base: Select | None = None) -> TransactionsStats:
        if base is None:
            base = select(TransactionsOrm)

        subq = base.with_only_columns(
            TransactionsOrm.id,
            TransactionsOrm.total,
        ).subquery()

        stmt = select(
            func.count(subq.c.id),
            func.coalesce(func.sum(subq.c.total), 0),
            func.coalesce(func.avg(subq.c.total), 0),
        )

        result = await self.db.execute(stmt)
        count, total, average = result.one()
        return TransactionsStats(count=count, total=total, average=average)

    async def get_by_id(self, transaction_id: UUID7) -> TransactionsOrm | None:
        stmt = select(TransactionsOrm).where(TransactionsOrm.id == transaction_id)

        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_owner_id_and_receipt_id(
        self, owner_id: UUID7, receipt_id: UUID7
    ) -> TransactionsDao | None:
        stmt = select(TransactionsOrm).where(
            TransactionsOrm.owner_id == owner_id,
            TransactionsOrm.receipt_id == receipt_id,
        )

        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def create(
        self,
        owner_id: UUID7,
        occurred_at: datetime,
        total: Decimal,
        type: TransactionType,
        note: str | None = None,
    ) -> TransactionsOrm:
        result = TransactionsOrm(
            owner_id=owner_id,
            occurred_at=occurred_at,
            total=total,
            type=type,
            note=note,
        )

        self.db.add(result)
        await self.db.flush()
        return result

    async def delete(self, transaction: TransactionsOrm) -> TransactionsOrm:
        await self.db.delete(transaction)
        await self.db.flush()
        return transaction
