from decimal import Decimal
from datetime import datetime

from fastapi import HTTPException, status
from fastapi_pagination import Page
from fastapi_pagination.ext.sqlalchemy import apaginate
from pydantic import UUID7
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.transactional import transactional
from src.transactions.dao import TransactionsDao
from src.transactions.enums import TransactionType
from src.transactions.filters import TransactionsFilters
from src.transactions.schemas import Transaction, TransactionsStats
from src.users.schemas import User


class TransactionsService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.transactions_dao = TransactionsDao(db)

    async def get(self, filters: TransactionsFilters) -> Page[Transaction]:
        stmt = self.transactions_dao.build_query()
        stmt = filters.filter(stmt)
        stmt = filters.sort(stmt)

        return await apaginate(self.db, stmt)

    async def get_by_id(self, transaction_id: UUID7) -> Transaction:
        result = await self.transactions_dao.get_by_id(transaction_id)
        if not result:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Transaction with id {transaction_id} was not found",
            )

        return Transaction.model_validate(result)

    async def get_stats(self) -> TransactionsStats:
        return await self.transactions_dao.get_stats()

    @transactional
    async def create(
        self,
        owner_id: UUID7,
        occurred_at: datetime,
        total: Decimal,
        type: TransactionType,
        note: str | None,
    ) -> Transaction:
        result = await self.transactions_dao.create(
            owner_id=owner_id,
            occurred_at=occurred_at,
            total=total,
            type=type,
            note=note,
        )

        return Transaction.model_validate(result)

    @transactional
    async def delete(self, user: User, transaction_id: UUID7) -> Transaction:
        result = await self.transactions_dao.get_by_id(transaction_id)

        if not result:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Transaction with id {transaction_id} was not found",
            )

        if result.owner_id != user.id and not user.is_admin:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You have not rights to delete this record",
            )

        result = await self.transactions_dao.delete(result)
        return Transaction.model_validate(result)
