from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.db import get_db
from src.transactions.service import TransactionsService


def get_transactions_service(db: AsyncSession = Depends(get_db)):
    return TransactionsService(db)
